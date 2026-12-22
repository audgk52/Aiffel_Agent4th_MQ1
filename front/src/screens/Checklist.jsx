import { useEffect, useRef, useState } from 'react';
import { supabase, loadPoints } from '../supabase.js';
import { dayLabel, todayKST } from '../dates.js';
import { getQuestCategory } from '../game.js';
import QuestIcon from '../QuestIcon.jsx';

const COLUMNS = 'id, title, due_date, minutes, position, done';

async function load(id) {
  const [points, list, items] = await Promise.all([
    loadPoints(),
    supabase.from('checklists').select('deadline_text, summary').eq('id', id).single(),
    supabase.from('checklist_items').select(COLUMNS)
      .eq('checklist_id', id).order('due_date').order('position').order('created_at'),
  ]);
  if (list.error) throw list.error;
  if (items.error) throw items.error;
  return { points, list: list.data, items: items.data };
}

// 수정과 추가에 같이 쓰는 폼. 입력 검사는 브라우저 기본 기능, 마지막 방어는 DB 제약 조건
function ItemForm({ item, busy, onSave, onCancel, onDelete }) {
  function submit(e) {
    e.preventDefault();
    const f = new FormData(e.currentTarget);
    onSave({ title: f.get('title').trim(), due_date: f.get('due_date'), minutes: Number(f.get('minutes')) });
  }
  return (
    <form className="edit" onSubmit={submit}>
      <label>
        할 일
        <input name="title" defaultValue={item?.title} required maxLength={200} pattern=".*\S.*" title="할 일을 적어 주세요" autoFocus />
      </label>
      <label>
        날짜
        <input name="due_date" type="date" defaultValue={item?.due_date ?? todayKST()} required min="2020-01-01" max="2099-12-31" />
      </label>
      <label>
        걸리는 시간 (1~240분)
        <input name="minutes" type="number" inputMode="numeric" defaultValue={item?.minutes ?? 10} required min="1" max="240" />
      </label>
      <div className="bar">
        <button className="primary" disabled={busy}>{item ? '저장' : '추가'}</button>
        <button type="button" className="link" disabled={busy} onClick={onCancel}>취소</button>
        {item && <button type="button" className="link danger" disabled={busy} onClick={onDelete}>삭제</button>}
      </div>
    </form>
  );
}

export default function Checklist({ id, onBack }) {
  const [data, setData] = useState(null); // null = 불러오는 중
  const [failed, setFailed] = useState(false);
  const [error, setError] = useState('');
  const [editing, setEditing] = useState(null); // 수정 중인 항목 id, 'new' = 추가 중. 폼이 열려 있으면 다른 폼을 못 열게 해 입력을 지킨다
  const [busy, setBusy] = useState(false); // 수정·추가·삭제 저장 중
  const [toast, setToast] = useState(null); // { text }. 누를 때마다 새 객체라서 1.8초를 다시 센다
  const saving = useRef(new Set()); // 저장 중인 항목 id. 연타로 요청 순서가 뒤바뀌지 않게 막는다

  function refresh() {
    setFailed(false);
    load(id).then(setData, () => setFailed(true));
  }
  useEffect(refresh, [id]);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 1800);
    return () => clearTimeout(timer);
  }, [toast]);

  // 화면과 포인트를 함께 바꾼다
  function show(itemId, done) {
    setData((d) => (d.items.some((it) => it.id === itemId) ? { // 그사이 삭제된 항목이면 포인트를 건드리지 않는다
      ...d,
      points: d.points + (done ? 10 : -10),
      items: d.items.map((it) => (it.id === itemId ? { ...it, done } : it)),
    } : d));
  }

  // 누르면 바로 보여 주고, 저장에 실패하면 되돌린다
  async function toggle(item) {
    if (saving.current.has(item.id)) return;
    saving.current.add(item.id);
    const done = !item.done;
    setError('');
    show(item.id, done);
    setToast({ text: done ? '+10P 획득!' : '체크 해제 (-10P)' });
    const { error } = await supabase.from('checklist_items')
      .update({ done, done_at: done ? new Date().toISOString() : null })
      .eq('id', item.id).select('id').single(); // 0행이 바뀌어도 오류로 받는다
    if (error) {
      show(item.id, !done);
      setToast(null);
      setError('저장하지 못했어요. 연결을 확인하고 다시 눌러 주세요.');
    }
    saving.current.delete(item.id);
  }

  // 저장에 성공한 뒤에만 화면을 바꾼다. 실패하면 폼과 입력을 그대로 둔다
  async function commit(request, change) {
    setError('');
    setBusy(true);
    const { data: row, error } = await request;
    setBusy(false);
    if (error) return setError('저장하지 못했어요. 연결을 확인하고 다시 눌러 주세요.');
    setData((d) => change(d, row));
    setEditing(null);
  }

  const save = (item, fields) => commit(
    supabase.from('checklist_items').update(fields).eq('id', item.id).select('id').single(),
    (d) => ({ ...d, items: d.items.map((it) => (it.id === item.id ? { ...it, ...fields } : it)) }),
  );

  const add = (fields) => commit(
    supabase.from('checklist_items')
      .insert({ ...fields, checklist_id: id, position: Math.max(0, ...data.items.map((it) => it.position)) + 1 })
      .select(COLUMNS).single(),
    (d, row) => ({ ...d, items: [...d.items, row] }),
  );

  function remove(item) {
    if (!window.confirm(`"${item.title}" 항목을 삭제할까요?`)) return;
    commit(
      supabase.from('checklist_items').delete().eq('id', item.id),
      (d) => ({
        ...d,
        points: d.points - (d.items.find((it) => it.id === item.id)?.done ? 10 : 0),
        items: d.items.filter((it) => it.id !== item.id),
      }),
    );
  }

  const all = [...(data?.items ?? [])].sort((a, b) => a.due_date.localeCompare(b.due_date) || a.position - b.position);
  const days = [...new Set(all.map((it) => it.due_date))].map((date) => [date, all.filter((it) => it.due_date === date)]);

  const next = all.find((it) => !it.done);

  return (
    <main className="screen">
      <header className="bar">
        <button className="link" onClick={onBack}>← 홈으로</button>
        {data && <span className="badge gold points" aria-label={`내 포인트 ${data.points}점`} role="img">✦ {data.points.toLocaleString()}점</span>}
      </header>
      {failed && (
        <p className="error" role="alert">
          체크리스트를 불러오지 못했어요. <button className="link" onClick={refresh}>다시 시도</button>
        </p>
      )}
      {!data && !failed && <p className="hint" role="status">불러오는 중…</p>}
      {data && (
        <>
          <div className="card summary">
            <div className="row">
              <h1>기한 · {data.list.deadline_text}</h1>
              <span className="minutes">총 {all.reduce((sum, it) => sum + it.minutes, 0)}분</span>
            </div>
            <p className="hint">{data.list.summary}</p>
          </div>
          {next && (
            <section className="next">
              <div className="row">
                <h2>지금 바로 할 1번째 일 · +10P</h2>
                <span>{next.minutes}분</span>
              </div>
              <p>{next.title}</p>
              <button onClick={() => toggle(next)}>이 항목 완료 체크하기 (+10P)</button>
            </section>
          )}
          {all.length > 0 && !next && (
            <div className="clear" role="status">
              <span className="mascot"><img src="/mascot/clear.jpg" alt="" /></span>
              <div>
                <small lang="en">QUEST COMPLETE!</small>
                <h2>모든 청소 퀘스트 클리어!</h2>
                <p className="hint">방이 반짝반짝해졌어요. 정말 수고했어요!</p>
              </div>
            </div>
          )}
          {days.length === 0 && <p className="hint">청소 항목이 없어요.</p>}
        </>
      )}
      {days.map(([date, items]) => (
        <section key={date}>
          <h2 className="row">
            {dayLabel(date)}
            <span className="hint">총 {items.reduce((sum, it) => sum + it.minutes, 0)}분</span>
          </h2>
          <ul className="items">
            {items.map((it) => (
              <li key={it.id}>
                {editing === it.id ? (
                  <ItemForm item={it} busy={busy} onSave={(fields) => save(it, fields)}
                    onCancel={() => setEditing(null)} onDelete={() => remove(it)} />
                ) : (
                  <>
                    <label className={it.done ? 'done' : ''}>
                      <input type="checkbox" checked={it.done} onChange={() => toggle(it)} />
                      <QuestIcon category={getQuestCategory(it.title)} />
                      <span className="name">{it.title}</span>
                      <span className="minutes">{it.minutes}분</span>
                    </label>
                    <button className="link" disabled={editing !== null} aria-label={`${it.title} 수정`} onClick={() => setEditing(it.id)}>수정</button>
                  </>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
      {data && (editing === 'new'
        ? <ItemForm busy={busy} onSave={add} onCancel={() => setEditing(null)} />
        : <button className="add" disabled={editing !== null} onClick={() => setEditing('new')}>+ 항목 추가</button>)}
      <div className="toast-area" role="status">{toast && <p className="toast gain">{toast.text}</p>}</div>
      {error && <p className="error toast" role="alert">{error}</p>}
    </main>
  );
}
