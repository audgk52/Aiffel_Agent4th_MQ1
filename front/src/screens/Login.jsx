import { useState } from 'react';
import { supabase } from '../supabase.js';

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const RULE = '8자 이상, 영문 대문자·소문자·숫자·기호를 모두 넣어 주세요.';

// Supabase Auth 오류 코드 → 한국어. 로그인 실패는 이메일/비밀번호 중 무엇이 틀렸는지 알려주지 않는다.
function message(error) {
  switch (error.code) {
    case 'invalid_credentials': return '이메일 또는 비밀번호가 맞지 않아요.';
    case 'weak_password': return `비밀번호 규칙에 맞지 않아요. ${RULE}`;
    case 'user_already_exists':
    case 'email_exists': return '이미 가입한 이메일이에요. 로그인해 주세요.';
    case 'email_address_invalid':
    case 'validation_failed': return '이메일 형식을 확인해 주세요.';
    case 'over_request_rate_limit':
    case 'over_email_send_rate_limit': return '요청이 너무 많아요. 잠시 뒤 다시 해 주세요.';
    default: return '문제가 생겼어요. 잠시 뒤 다시 해 주세요.';
  }
}

export default function Login({ notice }) {
  const [mode, setMode] = useState('login'); // 'login' | 'signup'
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const signup = mode === 'signup';

  async function submit(e) {
    e.preventDefault();
    if (busy) return;
    const addr = email.trim();
    if (!EMAIL.test(addr)) return setError('이메일 형식을 확인해 주세요.');
    if (!password) return setError('비밀번호를 입력해 주세요.');
    setBusy(true);
    setError('');
    const creds = { email: addr, password };
    const { error } = signup
      ? await supabase.auth.signUp(creds)
      : await supabase.auth.signInWithPassword(creds);
    setBusy(false);
    if (error) setError(message(error));
  }

  function toggle() {
    setMode(signup ? 'login' : 'signup');
    setError('');
  }

  return (
    <main className="screen login">
      <header className="intro">
        <span className="mascot"><img src="/mascot/lv1.jpg" alt="" /></span>
        <h1>클린-업!</h1>
        <p className="hint">방 사진과 기한만 넣으면 AI가 청소 퀘스트와 순서를 짜 드려요.</p>
      </header>
      {notice && <p className="error" role="alert">{notice}</p>}
      <form className="card" onSubmit={submit} noValidate>
        <label>
          이메일
          <input type="email" autoComplete="email" value={email} onChange={(e) => setEmail(e.target.value)} />
        </label>
        <label>
          비밀번호
          <input
            type="password"
            autoComplete={signup ? 'new-password' : 'current-password'}
            value={password}
            onChange={(e) => setPassword(e.target.value)}
          />
        </label>
        {signup && <p className="hint">{RULE}</p>}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" type="submit" disabled={busy}>
          {busy ? '잠시만요…' : signup ? '가입하기' : '로그인'}
        </button>
      </form>
      <button className="link" type="button" onClick={toggle}>
        {signup ? '이미 계정이 있어요 → 로그인' : '처음이에요 → 가입하기'}
      </button>
    </main>
  );
}
