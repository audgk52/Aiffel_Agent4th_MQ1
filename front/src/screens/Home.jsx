import { useEffect, useState } from 'react';
import { supabase, loadPoints } from '../supabase.js';
import { dayLabel, todayKST } from '../dates.js';
import { getLevel } from '../game.js';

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

function LevelCard({ points }) {
  const { level, title, desc, mascot, nextPoints, progress } = getLevel(points);
  return (
    <section className={nextPoints ? 'hero' : 'hero legend'} aria-label="내 레벨과 포인트">
      <div className="title">
        <span className="mascot"><img src={mascot} alt="" /></span>
        <div>
          <span className="badge gold">Lv.{level} {title}{!nextPoints && ' · MAX'}</span>
          <strong>{points.toLocaleString()}점</strong>
          <p>{desc}</p>
        </div>
      </div>
      <p className="row">
        <span>{nextPoints ? `다음 레벨까지 ${nextPoints - points}점` : '최고 레벨 달성!'}</span>
        {nextPoints
          ? <span>{points} / {nextPoints.toLocaleString()}P</span>
          : <span className="badge gold">1,000P+</span>}
      </p>
      <div className="meter" aria-hidden="true"><div style={{ width: `${progress * 100}%` }} /></div>
    </section>
  );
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
        <div className="title">
          <h1>클린-업!</h1>
          {data && <span className="badge">Lv.{getLevel(data.points).level}</span>}
        </div>
        <button className="link" onClick={() => supabase.auth.signOut()}>로그아웃</button>
      </header>
      {data && <LevelCard points={data.points} />}
      <button className="primary" onClick={onNew}>+ 새 청소 퀘스트 만들기</button>
      <div className="row">
        <h2>내 체크리스트</h2>
        {data && <span className="hint">총 {data.lists.length}개</span>}
      </div>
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
          const percent = items.length ? Math.floor((done / items.length) * 100) : 0;
          return (
            <li key={id}>
              <button className="card" onClick={() => onOpen(id)}>
                <span className="row">
                  <strong>{deadline_text}</strong>
                  <span className={percent === 100 ? 'badge green' : 'badge'}>{percent === 100 ? '클리어!' : `${percent}%`}</span>
                </span>
                <span className="hint">{dayLabel(todayKST(new Date(created_at)))}에 만듦 · {items.length}개 중 {done}개 완료</span>
                <div className="meter" aria-hidden="true"><div className={percent === 100 ? 'full' : ''} style={{ width: `${percent}%` }} /></div>
              </button>
            </li>
          );
        })}
      </ul>
    </main>
  );
}
