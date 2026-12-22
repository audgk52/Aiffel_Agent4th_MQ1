// 날짜는 DB의 date와 같은 'YYYY-MM-DD' 문자열로 다룬다.
const fmt = new Intl.DateTimeFormat('ko-KR', { month: 'long', day: 'numeric', weekday: 'short', timeZone: 'UTC' });

// 휴대폰 시간대와 상관없이 한국 날짜 (sv-SE 형식이 YYYY-MM-DD)
export const todayKST = (now = new Date()) => now.toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' });

export function dayLabel(date, today = todayKST()) {
  const day = new Date(date); // 날짜만 있는 문자열은 UTC 자정으로 읽힌다
  const diff = (day - new Date(today)) / 86400000;
  const near = { '-1': '어제', 0: '오늘', 1: '내일' }[diff];
  return near ? `${near} · ${fmt.format(day)}` : fmt.format(day);
}
