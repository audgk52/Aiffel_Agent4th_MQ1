// 포인트 → 레벨 (구간 200 / 500 / 1,000점)
export function getLevel(points) {
  if (points >= 1000) return { level: 4, title: '클린 레전드', desc: '1,000P 달성! 전설의 반짝임', mascot: '/mascot/lv3.jpg', nextPoints: null, progress: 1 };
  if (points >= 500) return { level: 3, title: '마스터 봇', desc: '황금 빗자루의 청소 달인', mascot: '/mascot/lv3.jpg', nextPoints: 1000, progress: (points - 500) / 500 };
  if (points >= 200) return { level: 2, title: '스파크 봇', desc: '파란 망토를 두른 정리 영웅', mascot: '/mascot/lv2.jpg', nextPoints: 500, progress: (points - 200) / 300 };
  return { level: 1, title: '새싹 봇', desc: '첫 방 청소를 시작하는 루키', mascot: '/mascot/lv1.jpg', nextPoints: 200, progress: Math.max(0, points) / 200 };
}

// back/analyze.js의 청소 순서와 같은 차례. 앞에서부터 먼저 맞는 것을 쓴다
const QUESTS = [
  ['trash', /쓰레기|비닐|봉지|포장|분리수거|버리/],
  ['kitchen', /컵|물병|병|그릇|싱크대|부엌|주방/],
  ['clothes', /옷|빨래|빨랫감|양말|외투|재킷|옷걸이|개기|걸기/],
  ['floor', /바닥|상자|택배|가방|쇼핑백/],
  ['bedding', /침대|이불|베개|침구/],
  ['dust', /먼지|걸레|닦|물티슈/],
  ['vacuum', /청소기|밀대|쓸기/],
];

export function getQuestCategory(title) {
  return QUESTS.find(([, words]) => words.test(title))?.[0] ?? 'surface';
}
