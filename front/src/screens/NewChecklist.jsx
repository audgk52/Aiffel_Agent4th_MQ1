import { useRef, useState } from 'react';
import { supabase } from '../supabase.js';
import { shrink } from '../shrink.js';

const MAX_PHOTOS = 5;
const QUICK = ['30분', '1시간', '오늘', '이번 주'];

function message(status, body) {
  switch (status) {
    case 400:
    case 413: return '사진과 기한을 다시 확인해 주세요.';
    case 422: return body.reason || '이 사진과 기한으로는 체크리스트를 만들 수 없어요.';
    case 429: return '오늘 만들 수 있는 5회를 다 썼어요. 내일 다시 만들어 주세요.';
    case 502: return 'AI 분석에 실패했어요. 잠시 뒤 다시 해 주세요.';
    default: return '문제가 생겼어요. 잠시 뒤 다시 해 주세요.';
  }
}

export default function NewChecklist({ onBack, onCreated, onExpired }) {
  const [photos, setPhotos] = useState([]); // 축소한 JPEG data URL
  const [deadline, setDeadline] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(''); // '' | 'photos' | 'analyze'
  const sending = useRef(false); // busy는 다음 렌더에야 바뀌므로, 연타는 이 값으로 바로 막는다

  async function addPhotos(e) {
    const files = [...e.target.files];
    e.target.value = ''; // 같은 파일을 다시 골라도 change가 일어나게
    if (!files.length) return;
    if (photos.length + files.length > MAX_PHOTOS) {
      return setError(`사진은 ${MAX_PHOTOS}장까지 넣을 수 있어요. 다시 골라 주세요.`);
    }
    setBusy('photos');
    setError('');
    const added = [];
    let failed = 0;
    // 큰 사진 여러 장을 한꺼번에 풀면 휴대폰 메모리가 모자랄 수 있어 한 장씩 처리
    for (const file of files) {
      try {
        added.push(await shrink(file));
      } catch {
        failed += 1;
      }
    }
    setPhotos([...photos, ...added]);
    if (failed) setError(`사진으로 열 수 없는 파일 ${failed}개를 뺐어요. 사진 파일만 넣어 주세요.`);
    setBusy('');
  }

  function changeDeadline(value) {
    setDeadline(value);
    setError('');
  }

  async function submit(e) {
    e.preventDefault();
    if (busy || sending.current) return;
    if (!photos.length) return setError('방 사진을 1장 이상 넣어 주세요.');
    if (!deadline.trim()) return setError('언제까지 청소할지 적어 주세요.');
    sending.current = true;
    setBusy('analyze');
    setError('');
    try {
      const { data, error: sessionError } = await supabase.auth.getSession();
      if (sessionError) throw sessionError;
      if (!data.session) return onExpired();
      const res = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${data.session.access_token}` },
        body: JSON.stringify({ images: photos.map((p) => p.split(',')[1]), deadline: deadline.trim() }),
      });
      if (res.status === 401) return onExpired();
      const body = await res.json().catch(() => ({}));
      if (res.ok && body.checklist_id) return onCreated(body.checklist_id);
      setError(message(res.status, body));
    } catch {
      setError('연결을 확인해 주세요. 인터넷이 되면 다시 눌러 주세요.');
    }
    sending.current = false;
    setBusy('');
  }

  return (
    <main className="screen">
      <header className="bar">
        <h1>새 체크리스트</h1>
        <button className="link" type="button" onClick={onBack} disabled={!!busy}>취소</button>
      </header>
      <form onSubmit={submit} noValidate>
        <p className="tip">방 모서리에서 대각선 방향으로, 불을 켜고 3~5장 찍어 주세요. 사진은 분석에만 쓰고 저장하지 않아요.</p>
        {busy === 'analyze' ? (
          <div className="card scan" role="status">
            <span className="mascot"><img src="/mascot/scan.jpg" alt="" /></span>
            <p className="scanning" lang="en">ROOM SCANNING...</p>
            <strong>방을 살펴보고 청소 퀘스트를 짜고 있어요</strong>
            <p className="hint">보통 10초 안팎이면 끝나요.</p>
            <div className="meter" aria-hidden="true"><div /></div>
          </div>
        ) : (
          <>
            {photos.length > 0 && (
              <ul className="thumbs">
                {photos.map((src, i) => (
                  <li key={i}>
                    <img src={src} alt={`방 사진 ${i + 1}`} />
                    <button
                      type="button"
                      aria-label={`방 사진 ${i + 1} 빼기`}
                      disabled={!!busy}
                      onClick={() => { setPhotos(photos.filter((_, j) => j !== i)); setError(''); }}
                    >
                      ×
                    </button>
                  </li>
                ))}
              </ul>
            )}
            {photos.length < MAX_PHOTOS && (
              <label className="pick">
                {busy === 'photos' ? '사진을 준비하고 있어요…' : `+ 사진 고르기 (${photos.length}/${MAX_PHOTOS})`}
                <input type="file" accept="image/*" multiple disabled={!!busy} onChange={addPhotos} />
              </label>
            )}
            <label>
              언제까지 청소할까요?
              <input
                type="text"
                maxLength={100}
                placeholder="예: 금요일까지"
                value={deadline}
                onChange={(e) => changeDeadline(e.target.value)}
              />
            </label>
            <div className="chips">
              {QUICK.map((q) => (
                <button key={q} type="button" aria-pressed={deadline === `${q} 안에`} onClick={() => changeDeadline(`${q} 안에`)}>{q}</button>
              ))}
            </div>
          </>
        )}
        {error && <p className="error" role="alert">{error}</p>}
        <button className="primary" type="submit" disabled={!!busy}>
          {busy === 'analyze' ? '만드는 중…' : '체크리스트 만들기'}
        </button>
      </form>
    </main>
  );
}
