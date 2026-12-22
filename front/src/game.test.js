import test from 'node:test';
import assert from 'node:assert/strict';
import { getLevel, getQuestCategory } from './game.js';

test('레벨은 200·500·1,000점에서 오른다', () => {
  const cases = [[-10, 1, 0], [0, 1, 0], [190, 1, 0.95], [200, 2, 0], [490, 2, 290 / 300], [500, 3, 0], [990, 3, 0.98], [1000, 4, 1], [5000, 4, 1]];
  for (const [points, level, progress] of cases) {
    const lv = getLevel(points);
    assert.equal(lv.level, level, `${points}점`);
    assert.equal(lv.progress, progress, `${points}점`);
  }
  assert.deepEqual([0, 200, 500, 1000].map((p) => getLevel(p).nextPoints), [200, 500, 1000, null]);
});

test('할 일 제목으로 퀘스트 종류를 고른다', () => {
  const cases = {
    '바닥의 쓰레기와 빈 봉지를 모아 버리기': 'trash',
    '책상 위 컵과 물병을 싱크대에 두기': 'kitchen',
    '의자 위에 쌓인 옷을 옷장에 걸기': 'clothes',
    '바닥의 택배 상자를 접어 현관에 두기': 'floor',
    '침대 이불을 펴고 베개 정리하기': 'bedding',
    '책상과 선반 먼지를 마른 걸레로 닦기': 'dust',
    '청소기 돌리기': 'vacuum',
    '책상 위 노트와 책을 책꽂이에 꽂기': 'surface',
    '': 'surface',
  };
  for (const [title, category] of Object.entries(cases)) assert.equal(getQuestCategory(title), category, title);
});
