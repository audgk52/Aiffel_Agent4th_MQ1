import { useEffect, useState } from 'react';
import { supabase, loadPoints } from '../supabase.js';
import { dayLabel, todayKST } from '../dates.js';

async function load() {
  const [points, lists] = await Promise.all([
    loadPoints(),
    supabase.from('checklists')
      .select('id, deadline_text, created_at, checklist_items(done)')
      .order('created_at', { ascending: false }),
  ]);
  if (lists.error) throw lists.error;
  return { points, lists: lists.data };
}

export default function Home({ onNew, onOpen }) {
  const [data, setData] = useState(null); // null = 불러오는 중
  const [failed, setFailed] = useState(false);

  function refresh() {
    setFailed(false);
    load().then(setData, () => setFailed(true));
  }
  useEffect(refresh, []);

  return (
    <main className="screen">
      <header className="bar">
        <h1>청소 도우미</h1>
        <button className="link" onClick={() => supabase.auth.signOut()}>로그아웃</button>
      </header>
      {data && <p className="points">내 포인트 <strong>{data.points}점</strong></p>}
      <button className="primary" onClick={onNew}>새 체크리스트</button>
      <h2>내 체크리스트</h2>
      {failed && (
        <p className="error" role="alert">
          체크리스트를 불러오지 못했어요. <button className="link" onClick={refresh}>다시 시도</button>
        </p>
      )}
      {!data && !failed && <p className="hint" role="status">불러오는 중…</p>}
      {data?.lists.length === 0 && <p className="hint">아직 없어요. 방 사진으로 첫 체크리스트를 만들어 보세요.</p>}
      <ul className="cards">
        {data?.lists.map(({ id, deadline_text, created_at, checklist_items: items }) => {
          const done = items.filter((it) => it.done).length;
          return (
            <li key={id}>
              <button onClick={() => onOpen(id)}>
                <strong>{deadline_text}</strong>
                <span className="hint">{dayLabel(todayKST(new Date(created_at)))}에 만듦 · {items.length}개 중 {done}개 완료</span>
                <progress aria-hidden="true" value={done} max={items.length || 1} />
              </button>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
