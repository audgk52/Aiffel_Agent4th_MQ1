import test from 'node:test';
import assert from 'node:assert/strict';
import { todayKST, dayLabel } from './dates.js';

test('한국 날짜는 UTC 15시에 바뀐다', () => {
  assert.equal(todayKST(new Date('2026-12-31T14:59:59Z')), '2026-12-31');
  assert.equal(todayKST(new Date('2026-12-31T15:00:00Z')), '2027-01-01');
});

test('오늘·내일·어제와 요일 표시 (해가 바뀌어도)', () => {
  assert.equal(dayLabel('2026-12-31', '2026-12-31'), '오늘 · 12월 31일 (목)');
  assert.equal(dayLabel('2027-01-01', '2026-12-31'), '내일 · 1월 1일 (금)');
  assert.equal(dayLabel('2026-12-30', '2026-12-31'), '어제 · 12월 30일 (수)');
  assert.equal(dayLabel('2027-01-02', '2026-12-31'), '1월 2일 (토)');
});
