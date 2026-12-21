import Anthropic from '@anthropic-ai/sdk';
import { betaZodOutputFormat } from '@anthropic-ai/sdk/helpers/beta/zod';
import { z } from 'zod';

const DAY_MS = 86_400_000;
const KST_MS = 9 * 3_600_000; // 한국은 서머타임이 없어 +9시간 고정
const MAX_DAYS = 30;
const MAX_ITEMS = 40;
const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

const Result = z.object({
  usable: z.boolean(),
  reason: z.string(),
  deadline_date: z.string(),
  summary: z.string(),
  items: z.array(z.object({
    title: z.string(),
    due_date: z.string(),
    minutes: z.number().int(),
  })),
});

// 한국 시간 기준 오늘 'YYYY-MM-DD'
export function todayKST(now = new Date()) {
  return new Date(now.getTime() + KST_MS).toISOString().slice(0, 10);
}

export function addDays(date, n) {
  return new Date(Date.parse(date + 'T00:00:00Z') + n * DAY_MS).toISOString().slice(0, 10);
}

const isDate = (s) => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && !Number.isNaN(Date.parse(s + 'T00:00:00Z')) && addDays(s, 0) === s;
const clampDate = (d, lo, hi) => (!isDate(d) || d < lo ? lo : d > hi ? hi : d);

// AI 결과를 DB 제약과 앱 규칙에 맞게 보정한다.
export function normalize(result, today) {
  const deadline = clampDate(result.deadline_date, today, addDays(today, MAX_DAYS));
  const items = (Array.isArray(result.items) ? result.items : [])
    .map((it) => ({
      title: String(it?.title ?? '').trim().slice(0, 200),
      due_date: clampDate(it?.due_date, today, deadline),
      minutes: Number.isFinite(it?.minutes) ? Math.min(240, Math.max(1, Math.round(it.minutes))) : 10,
    }))
    .filter((it) => it.title)
    .slice(0, MAX_ITEMS)
    .sort((a, b) => (a.due_date < b.due_date ? -1 : a.due_date > b.due_date ? 1 : 0)) // 안정 정렬: 같은 날 안의 AI 순서 유지
    .map((it, position) => ({ ...it, position }));

  if (!result.usable) return { usable: false, reason: result.reason || '사진을 분석할 수 없어요.', summary: '', items: [] };
  if (!items.length) return { usable: false, reason: '사진에서 청소할 곳을 찾지 못했어요.', summary: '', items: [] };
  return { usable: true, reason: '', summary: String(result.summary ?? '').trim(), items };
}

export function buildPrompt({ deadline, spaceType, now }) {
  const k = new Date(now.getTime() + KST_MS);
  const time = k.toISOString().slice(11, 16);
  const today = todayKST(now);
  return `당신은 청소 계획을 세워 주는 도우미입니다. 위 사진들은 사용자의 공간(종류: ${spaceType})입니다.

현재 한국 시간: ${today} (${WEEKDAYS[k.getUTCDay()]}요일) ${time}
사용자가 말한 기한: "${deadline}"

할 일:
1. 사진이 청소할 실내 공간이 아니거나 기한을 해석할 수 없으면 usable=false, reason에 이유를 한국어 한 문장으로 쓰고 items는 비웁니다.
2. 기한을 실제 날짜로 바꿔 deadline_date(YYYY-MM-DD)에 씁니다. 오늘(${today})보다 앞설 수 없고 최대 ${MAX_DAYS}일 뒤까지입니다.
3. 사진에 보이는 어지러운 것(옷 더미, 컵과 병, 택배 상자, 책과 서류, 케이블, 정리 안 된 침구 등)을 찾아 청소 항목으로 나눕니다. 서랍, 옷장 속, 침대 밑처럼 보이지 않는 곳은 추측하지 않습니다.
4. summary에 방 상태를 한 줄로 요약합니다.

항목 규칙:
- 순서: 쓰레기 → 바닥 → 표면 → 먼지·청소기. 위에서 아래로, 큰 것에서 작은 것으로. 배열 순서가 작업 순서입니다.
- 크기: 항목 하나는 대체로 5~15분, 한 항목에는 행동 하나만. minutes는 1~240 정수.
- 이름: 한국어, 동사로 끝나는 짧은 문장 (예: "책상 위 컵과 병 모아 부엌으로 옮기기").
- 항목 수: 1~${MAX_ITEMS}개.

날짜 배분:
- 기한이 오늘 안이면(예: "30분 안에", "오늘 저녁까지") 모든 항목의 due_date는 오늘이고, minutes 합은 지금부터 기한까지 남은 시간 이하입니다.
- 기한이 여러 날이면 오늘부터 기한 날까지 하루 분량(분의 합)이 비슷하도록 나눕니다. 날짜가 넘어가도 위 순서 흐름을 유지합니다.

안전 규칙:
- 세제를 섞으라는 조언은 절대 하지 않습니다 (예: 락스와 산성 세제를 섞으면 유독가스가 생깁니다).
- 위험한 화학 조합이나 다칠 수 있는 방법을 제안하지 않습니다.`;
}

let client;

// images: base64 JPEG 문자열 배열
export async function analyzeRoom({ images, deadline, spaceType = 'room', now = new Date() }) {
  client ??= new Anthropic();
  const res = await client.beta.messages.parse({
    model: process.env.CLAUDE_MODEL ?? 'claude-sonnet-5-5',
    max_tokens: 16000,
    betas: ['server-side-fallback-2026-07-01'],
    fallbacks: 'default',
    output_config: { format: betaZodOutputFormat(Result) },
    messages: [{
      role: 'user',
      content: [
        ...images.map((data) => ({ type: 'image', source: { type: 'base64', media_type: 'image/jpeg', data } })),
        { type: 'text', text: buildPrompt({ deadline, spaceType, now }) },
      ],
    }],
  });

  if (res.stop_reason === 'refusal') throw Object.assign(new Error('AI가 요청을 거절했어요.'), { code: 'refusal' });
  if (!res.parsed_output) throw Object.assign(new Error(`AI 응답을 읽지 못했어요 (${res.stop_reason}).`), { code: 'bad_output' });
  return normalize(res.parsed_output, todayKST(now));
}
