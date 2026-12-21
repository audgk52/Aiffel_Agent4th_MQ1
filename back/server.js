import express from 'express';
import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { createClient } from '@supabase/supabase-js';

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

app.post('/api/analyze', auth, express.json({ limit: '10mb' }), (req, res) => {
  res.status(501).json({ error: 'not_implemented' });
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
