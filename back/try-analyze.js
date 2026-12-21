// 실제 Claude 1회 호출 (비용 발생). 사용법:
//   node --env-file=.env try-analyze.js "금요일까지" room1.jpg room2.jpg room3.jpg
// 사진은 JPEG만 (앱에서는 프론트가 JPEG로 줄여서 보낸다).
import { readFileSync } from 'node:fs';
import { analyzeRoom } from './analyze.js';

const [deadline, ...files] = process.argv.slice(2);
if (!deadline || !files.length) {
  console.error('사용법: node --env-file=.env try-analyze.js "<기한>" <사진.jpg> [...최대 5장]');
  process.exit(1);
}

const images = files.map((f) => readFileSync(f).toString('base64'));
const r = await analyzeRoom({ images, deadline });

console.log(JSON.stringify({ usable: r.usable, reason: r.reason, summary: r.summary }, null, 2));
const byDay = Object.groupBy(r.items, (it) => it.due_date);
for (const [day, items] of Object.entries(byDay)) {
  console.log(`\n${day} — 합계 ${items.reduce((s, it) => s + it.minutes, 0)}분`);
  for (const it of items) console.log(`  ${String(it.position).padStart(2)}. ${it.title} (${it.minutes}분)`);
}
