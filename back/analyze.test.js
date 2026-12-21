import { test } from 'node:test';
import assert from 'node:assert/strict';
import { todayKST, addDays, normalize, buildPrompt } from './analyze.js';

test('todayKST: UTC 15:00 이후는 한국 다음 날', () => {
  assert.equal(todayKST(new Date('2026-12-21T14:59:00Z')), '2026-12-21');
  assert.equal(todayKST(new Date('2026-12-21T15:00:00Z')), '2026-12-22');
  assert.equal(todayKST(new Date('2026-12-31T16:00:00Z')), '2027-01-01');
});

test('addDays: 월·연 경계', () => {
  assert.equal(addDays('2026-12-30', 3), '2027-01-02');
  assert.equal(addDays('2028-02-28', 1), '2028-02-29');
});

const T = '2026-12-21';
const item = (title, due_date, minutes) => ({ title, due_date, minutes });

test('normalize: 날짜를 오늘~기한으로, 분을 1~240으로, 날짜순 정렬 후 position', () => {
  const r = normalize({
    usable: true, reason: '', summary: ' 요약 ', deadline_date: '2026-12-25',
    items: [
      item('바닥 옷 줍기', '2026-12-23', 0),
      item('어제 날짜', '2026-12-20', 10),
      item('기한 뒤', '2027-01-10', 999),
      item('잘못된 날짜', '2026-02-30', 7.6),
      item('   ', T, 5),
    ],
  }, T);
  assert.equal(r.usable, true);
  assert.equal(r.summary, '요약');
  assert.deepEqual(r.items, [
    { title: '어제 날짜', due_date: T, minutes: 10, position: 0 },
    { title: '잘못된 날짜', due_date: T, minutes: 8, position: 1 },
    { title: '바닥 옷 줍기', due_date: '2026-12-23', minutes: 1, position: 2 },
    { title: '기한 뒤', due_date: '2026-12-25', minutes: 240, position: 3 },
  ]);
});

test('normalize: 기한은 최대 30일, 과거 기한은 오늘', () => {
  const far = normalize({ usable: true, reason: '', summary: '', deadline_date: '2027-06-01', items: [item('a', '2027-05-01', 5)] }, T);
  assert.equal(far.items[0].due_date, addDays(T, 30));
  const past = normalize({ usable: true, reason: '', summary: '', deadline_date: '2026-01-01', items: [item('a', '2026-12-24', 5)] }, T);
  assert.equal(past.items[0].due_date, T);
});

test('normalize: 항목 최대 40개, 제목 200자', () => {
  const r = normalize({ usable: true, reason: '', summary: '', deadline_date: T, items: Array.from({ length: 50 }, () => item('가'.repeat(300), T, 5)) }, T);
  assert.equal(r.items.length, 40);
  assert.equal(r.items[0].title.length, 200);
  assert.equal(r.items[39].position, 39);
});

test('normalize: usable=false 또는 항목 0개면 사용 불가', () => {
  assert.deepEqual(normalize({ usable: false, reason: '방 사진이 아니에요', summary: 'x', deadline_date: T, items: [item('a', T, 5)] }, T),
    { usable: false, reason: '방 사진이 아니에요', summary: '', items: [] });
  assert.equal(normalize({ usable: true, reason: '', summary: '', deadline_date: T, items: [] }, T).usable, false);
});

test('buildPrompt: 한국 날짜·요일·시각과 기한 원문, 안전 규칙', () => {
  const p = buildPrompt({ deadline: '금요일까지', spaceType: 'room', now: new Date('2026-12-21T07:30:00Z') });
  assert.match(p, /2026-12-21 \(월요일\) 16:30/);
  assert.match(p, /"금요일까지"/);
  assert.match(p, /락스/);
  assert.match(p, /어디\(가구·구역\) \+ 무엇/);
  assert.match(p, /가구마다 따로/);
});
