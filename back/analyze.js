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
  plan: z.string(), // 항목보다 먼저 쓰게 해서 시간을 미리 계산하게 한다. 화면에 보이거나 저장하지 않는다.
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
4. items를 쓰기 전에 plan에 계획을 3~5문장으로 짧게 적습니다: 기한까지 남은 시간, 효과가 큰 일과 각각 평소 걸리는 시간(사진에 보이는 양을 보고 추정), 남은 시간 안에 할 일과 뺄 일(기한이 여러 날이면 날짜별로 나눌 일). items는 이 계획대로 씁니다.
5. summary에 방 상태를 한 줄로 요약합니다.

항목 순서 (배열 순서가 작업 순서입니다):
1. 쓰레기: 포장재, 비닐, 빈 병, 종이 쓰레기를 모아 버리기
2. 다른 방으로 갈 물건: 컵·그릇은 부엌으로, 빨랫감은 세탁기 쪽으로 옮기기
3. 옷: 빨랫감과 입을 옷 나누기 → 개거나 옷걸이에 걸기
4. 바닥: 가방·상자·물건을 치워 바닥이 드러나게 하기
5. 표면: 책상, 협탁, 서랍장, 선반 등 가구마다 따로, 남은 물건을 제자리에 두고 정리하기
6. 침구: 이불 펴기, 베개 정리하기
7. 먼지 닦기: 위에서 아래로, 가구마다 따로
8. 청소기 또는 바닥 닦기: 맨 마지막
- 같은 단계 안에서는 큰 것에서 작은 것으로.

빠짐없이 (남은 시간 안에 모두 끝낼 수 없으면 아래 "짧은 기한"을 따릅니다):
- 먼저 사진마다 보이는 가구와 구역을 하나씩 모두 확인하고, 물건이 많이 쌓인 곳일수록 항목을 더 잘게 나눕니다. 한 사진에 책상, 트롤리, 서랍장이 함께 보이면 셋 다 항목이 있어야 합니다.
- 사진에 보이는 가구 표면과 구역(책상, 협탁, 서랍장, 침대, 바닥 등)마다 정리 항목을 만듭니다. 한 가구에서 쓰레기나 옷만 치우고 끝내지 말고, 남은 물건을 제자리에 두는 "정리" 항목도 넣습니다.
- 여러 가구를 한 항목에 묶지 않습니다 ("책상과 서랍장 정리" 대신 "책상 위 정리", "서랍장 위 정리").

짧은 기한 (남은 시간 안에 모든 항목을 끝낼 수 없을 때):
- 항목 수만 줄입니다. 항목마다 minutes와 이름의 구체성은 기한이 넉넉할 때와 똑같이 씁니다.
- minutes는 보통 사람이 서두르지 않고 실제로 걸리는 시간입니다. 기한에 맞추려고 줄이지 않습니다.
- 끝냈을 때 방의 어지러움이 가장 크게 줄어드는 일(큰 더미, 물건이 많이 쌓인 가구)부터 고릅니다. 컵 하나 옮기기처럼 자잘한 일은 뺍니다.
- 효과가 가장 큰 일부터 하나씩 넣고, 다음 항목을 넣으면 남은 시간을 넘을 때 멈춥니다. 항목을 합치거나 시간을 줄여서 더 넣지 않습니다. 시간이 조금 남거나 치우지 못하는 가구가 있어도 됩니다.
- 고른 항목은 위의 작업 순서대로 배열합니다.

항목 규칙:
- 크기: 항목 하나는 대체로 5~15분, 한 항목에는 행동 하나만. minutes는 1~240 정수.
- 이름: 사용자가 생각하지 않고 바로 몸을 움직일 수 있을 만큼 구체적으로 씁니다. 한국어로, "어디(가구·구역) + 무엇(사진에 보이는 물건) + 어떻게(구체적인 행동)" 순서로 쓰고 동사로 끝냅니다.
  - 좋은 예: "책상 위 책과 노트를 책꽂이에 꽂기", "책상 위 컵과 병을 모아 부엌 싱크대에 두기", "의자 위 옷 더미에서 빨랫감만 골라 빨래 바구니에 넣기"
  - 나쁜 예: "책상 정리하기", "옷 정리하기", "물건 제자리에 두기" (어디, 무엇, 어떻게 중 하나라도 빠지면 안 됩니다)
- 정리의 끝: 물건을 버리거나, 원래 자리나 수납할 곳에 넣는 데까지 씁니다. 제자리에서 모으거나 쌓아 두기만 하는 것은 정리가 아닙니다.
  - 나쁜 예: "책상 위 노트와 서류를 한쪽에 모아 쌓기"
  - 좋은 예: "책상 위 서류에서 버릴 것을 골라내고 남은 서류는 파일에 꽂기"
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
    output_config: { effort: 'medium', format: betaZodOutputFormat(Result) }, // 비교 결과: docs/handoff/U12.md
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
