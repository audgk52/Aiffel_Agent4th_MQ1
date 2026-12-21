import express from 'express';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';
import { analyzeRoom, todayKST, addDays } from './analyze.js';

const { SUPABASE_URL, SUPABASE_ANON_KEY, PORT = 3000 } = process.env;
if (!SUPABASE_URL || !SUPABASE_ANON_KEY) throw new Error('SUPABASE_URL, SUPABASE_ANON_KEY 필요');

const dist = fileURLToPath(new URL('../front/dist', import.meta.url));
const app = express();
app.disable('x-powered-by');

app.use((req, res, next) => {
  res.set({
    'X-Content-Type-Options': 'nosniff',
    'Referrer-Policy': 'strict-origin-when-cross-origin',
    'X-Frame-Options': 'DENY',
  });
  next();
});

app.get('/config.js', (req, res) => {
  const config = { supabaseUrl: SUPABASE_URL, supabaseAnonKey: SUPABASE_ANON_KEY };
  res.type('application/javascript').set('Cache-Control', 'no-store')
    .send(`window.APP_CONFIG = ${JSON.stringify(config)};`);
});

// 사용자 JWT 확인 후, 그 JWT를 담은 클라이언트를 req.db에 둔다 (RLS 적용).
async function auth(req, res, next) {
  const token = req.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  if (!token) return res.status(401).json({ error: 'unauthorized' });
  const db = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
    global: { headers: { Authorization: `Bearer ${token}` } },
    auth: { persistSession: false, autoRefreshToken: false },
  });
  const { data, error } = await db.auth.getUser(token);
  if (error || !data?.user) return res.status(401).json({ error: 'unauthorized' });
  req.user = data.user;
  req.db = db;
  next();
}

const MAX_IMAGE = 2 * 1024 * 1024;
const BASE64 = /^[A-Za-z0-9+/]+={0,2}$/;
const DAILY_LIMIT = 5;

function validate(body) {
  const { images, deadline, space_type = 'room' } = body ?? {};
  if (!Array.isArray(images) || images.length < 1 || images.length > 5) return false;
  if (!images.every((s) => typeof s === 'string' && s.length <= MAX_IMAGE && BASE64.test(s))) return false;
  if (typeof deadline !== 'string' || deadline.trim().length < 1 || deadline.trim().length > 100) return false;
  return space_type === 'room';
}

// MOCK_AI=1: Claude를 부르지 않고 analyzeRoom과 같은 모양의 고정 결과
function mockResult() {
  const t = todayKST();
  const items = [
    [0, '바닥의 쓰레기와 빈 봉지를 모아 버리기', 10],
    [0, '의자 위에 쌓인 옷을 옷장에 걸기', 15],
    [1, '책상 위 노트와 서류를 한쪽에 모아 쌓기', 10],
    [1, '침대 이불을 펴고 베개 정리하기', 5],
    [2, '책상과 선반 먼지를 마른 걸레로 닦기', 10],
    [2, '방 바닥 전체 청소기 돌리기', 15],
  ].map(([d, title, minutes], position) => ({ title, due_date: addDays(t, d), minutes, position }));
  return { usable: true, reason: '', summary: '(가짜 AI) 바닥과 책상 위 물건 정리가 필요해요.', items };
}

app.post('/api/analyze', auth, express.json({ limit: '10mb' }), async (req, res) => {
  if (!validate(req.body)) return res.status(400).json({ error: 'bad_request' });
  const { images, deadline } = req.body;

  // ponytail: 동시 요청이면 5회를 살짝 넘을 수 있음 → 문제되면 DB 함수로 원자적으로 센다
  const { count, error: countErr } = await req.db.from('checklists')
    .select('id', { count: 'exact', head: true })
    .gte('created_at', `${todayKST()}T00:00:00+09:00`);
  if (countErr) throw countErr;
  if (count >= DAILY_LIMIT) return res.status(429).json({ error: 'daily_limit' });

  let result;
  try {
    result = process.env.MOCK_AI === '1' ? mockResult() : await analyzeRoom({ images, deadline: deadline.trim() });
  } catch (err) {
    console.error(`POST /api/analyze → 502: ${err.code ?? ''} ${err.message}`);
    return res.status(502).json({ error: 'ai_failed' });
  }
  if (!result.usable) return res.status(422).json({ error: 'unusable', reason: result.reason });

  const { data: list, error: listErr } = await req.db.from('checklists')
    .insert({ deadline_text: deadline.trim(), summary: result.summary }).select('id').single();
  if (listErr) throw listErr;
  // ponytail: 항목 저장이 실패하면 빈 체크리스트가 남고 횟수 1회가 쓰인다 (checklists 삭제 정책 없음) → 문제되면 DB 함수로 한 트랜잭션에
  const { error: itemsErr } = await req.db.from('checklist_items')
    .insert(result.items.map((it) => ({ ...it, checklist_id: list.id })));
  if (itemsErr) throw itemsErr;
  res.json({ checklist_id: list.id });
});

app.use('/api', (req, res) => res.status(404).json({ error: 'not_found' }));

if (existsSync(dist)) {
  app.use(express.static(dist));
  app.get('/{*splat}', (req, res) => res.sendFile('index.html', { root: dist }));
}

// 내부 정보는 서버 로그에만. 본문·토큰은 남기지 않는다.
app.use((err, req, res, next) => {
  const status = err.status || err.statusCode || 500;
  console.error(`${req.method} ${req.path} → ${status}: ${err.message}`);
  res.status(status).json({ error: status === 413 ? 'too_large' : status < 500 ? 'bad_request' : 'server_error' });
});

app.listen(PORT, () => console.log(`http://localhost:${PORT}`));
