const ICONS = {
  trash: ['#FEE2E2', '#DC2626', 'M3 6h18M8 6V4h8v2M6 6l1 14h10l1-14M10 11v5M14 11v5'],
  kitchen: ['#CFFAFE', '#0891B2', 'M6 4h12l-1.5 14a2 2 0 0 1-2 2h-5a2 2 0 0 1-2-2L6 4zM6 9h12'],
  clothes: ['#E0E7FF', '#4338CA', 'M12 4a2 2 0 0 1 2 2c0 1-1 1.5-2 2l8 5a1 1 0 0 1-.5 1.8H4.5A1 1 0 0 1 4 13l8-5'],
  floor: ['#FEF3C7', '#D97706', 'M3 8l9-4 9 4-9 4-9-4zM3 8v8l9 4 9-4V8M12 12v8'],
  bedding: ['#F3E8FF', '#7C3AED', 'M3 10h18v7H3zM5 10V7h5v3M3 17v3M21 17v3'],
  dust: ['#CCFBF1', '#0D9488', 'M12 3l2 5 5 2-5 2-2 5-2-5-5-2 5-2 2-5zM18 15l1 2 2 1-2 1-1 2-1-2-2-1 2-1 1-2z'],
  vacuum: ['#FEF9C3', '#B45309', 'M4 16a4 4 0 1 0 8 0 4 4 0 0 0-8 0zM12 16h3l3-11M15 19h6'],
  surface: ['#DBEAFE', '#2563EB', 'M4 6h16v12H4zM4 11h16M9 11v7'],
};

// 제목을 꾸미는 그림이라 화면 낭독기에는 숨긴다
export default function QuestIcon({ category }) {
  const [background, color, path] = ICONS[category];
  return (
    <span className="quest-icon" style={{ background }} aria-hidden="true">
      <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
        <path d={path} />
      </svg>
    </span>
  );
}
