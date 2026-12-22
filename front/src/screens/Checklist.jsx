// U7a에서 채울 자리
export default function Checklist({ id, onBack }) {
  return (
    <main className="screen">
      <header className="bar">
        <h1>체크리스트</h1>
        <button className="link" onClick={onBack}>홈으로</button>
      </header>
      <p>체크리스트를 만들었어요.</p>
      <p className="hint">{id}</p>
    </main>
  );
}
