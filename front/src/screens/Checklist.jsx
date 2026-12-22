import { useEffect, useRef, useState } from 'react';
import { supabase, loadPoints } from '../supabase.js';
import { dayLabel } from '../dates.js';

async function load(id) {
  const [points, list, items] = await Promise.all([
    loadPoints(),
    supabase.from('checklists').select('deadline_text, summary').eq('id', id).single(),
    supabase.from('checklist_items').select('id, title, due_date, minutes, done')
      .eq('checklist_id', id).order('due_date').order('position'),
  ]);
  if (list.error) throw list.error;
  if (items.error) throw items.error;
  return { points, list: list.data, items: items.data };
}

export default function Checklist({ id, onBack }) {
  const [data, setData] = useState(null); // null = 불러오는 중
  const [failed, setFailed] = useState(false);
  const [error, setError] = useState('');
  const saving = useRef(new Set()); // 저장 중인 항목 id. 연타로 요청 순서가 뒤바뀌지 않게 막는다

  function refresh() {
    setFailed(false);
    load(id).then(setData, () => setFailed(true));
  }
  useEffect(refresh, [id]);

  // 화면과 포인트를 함께 바꾼다
  function show(itemId, done) {
    setData((d) => ({
      ...d,
      points: d.points + (done ? 10 : -10),
      items: d.items.map((it) => (it.id === itemId ? { ...it, done } : it)),
    }));
  }

  // 누르면 바로 보여 주고, 저장에 실패하면 되돌린다
  async function toggle(item) {
    if (saving.current.has(item.id)) return;
    saving.current.add(item.id);
    const done = !item.done;
    setError('');
    show(item.id, done);
    const { error } = await supabase.from('checklist_items')
      .update({ done, done_at: done ? new Date().toISOString() : null })
      .eq('id', item.id).select('id').single(); // 0행이 바뀌어도 오류로 받는다
    if (error) {
      show(item.id, !done);
      setError('저장하지 못했어요. 연결을 확인하고 다시 눌러 주세요.');
    }
    saving.current.delete(item.id);
  }

  const all = data?.items ?? [];
  const days = [...new Set(all.map((it) => it.due_date))].map((date) => [date, all.filter((it) => it.due_date === date)]);

  return (
    <main className="screen">
      <header className="bar">
        <h1>체크리스트</h1>
        <button className="link" onClick={onBack}>홈으로</button>
      </header>
      {failed && (
        <p className="error" role="alert">
          체크리스트를 불러오지 못했어요. <button className="link" onClick={refresh}>다시 시도</button>
        </p>
      )}
      {!data && !failed && <p className="hint" role="status">불러오는 중…</p>}
      {data && (
        <>
          <p className="points">내 포인트 <strong>{data.points}점</strong></p>
          <div>
            <p><strong>기한: {data.list.deadline_text}</strong></p>
            <p className="hint">{data.list.summary}</p>
          </div>
          {days.length === 0 && <p className="hint">청소 항목이 없어요.</p>}
        </>
      )}
      {days.map(([date, items]) => (
        <section key={date}>
          <h2 className="bar">
            {dayLabel(date)}
            <span className="hint">총 {items.reduce((sum, it) => sum + it.minutes, 0)}분</span>
          </h2>
          <ul className="items">
            {items.map((it) => (
              <li key={it.id}>
                <label className={it.done ? 'done' : ''}>
                  <input type="checkbox" checked={it.done} onChange={() => toggle(it)} />
                  <span>{it.title}</span>
                  <span className="hint">{it.minutes}분</span>
                </label>
              </li>
            ))}
          </ul>
        </section>
      ))}
      {error && <p className="error toast" role="alert">{error}</p>}
    </main>
  );
}
