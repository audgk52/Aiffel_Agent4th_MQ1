import { supabase } from '../supabase.js';

export default function Home({ onNew }) {
  return (
    <main className="screen">
      <header className="bar">
        <h1>청소 도우미</h1>
        <button className="link" onClick={() => supabase.auth.signOut()}>로그아웃</button>
      </header>
      <button className="primary" onClick={onNew}>새 체크리스트</button>
    </main>
  );
}
