import test from 'node:test';
import assert from 'node:assert/strict';
import { COMPARISON_GROUPS, models, modelsById, modelsInGroup } from '../src/data/models';
import {
  bool, buildNewestReleaseByGroup, chipLabel, eyebrowFor, finishesText, knownDate,
  monthIndex, num, shortName, statusLabel, storageOpts, text, weightText, yesNo,
} from '../src/lib/format';

test('기본 포맷터: null은 미확인, 값은 단위·로케일 표기', () => {
  assert.equal(num(null), '미확인');
  assert.equal(num(undefined), '미확인');
  assert.equal(num(1200, 'GB'), '1,200 GB');
  assert.equal(bool(null), '미확인');
  assert.equal(bool(true), '지원');
  assert.equal(bool(false), '미지원');
  assert.equal(text(undefined), '미확인');
  assert.equal(text('M5'), 'M5');
  assert.equal(yesNo(true), '예');
  assert.equal(yesNo(false), '아니오');
  assert.equal(storageOpts({}), '미확인');
  assert.equal(storageOpts({ storage_options_gb: [512] }), '512 GB');
  assert.equal(finishesText({}), '미확인');
  assert.equal(finishesText({ finishes: ['Silver', 'Space Gray'] }), 'Silver, Space Gray');
  assert.equal(weightText({}), '미확인');
  assert.equal(weightText({ weight_g: 171 }), '171 g');
});

test('shortName/eyebrowFor/knownDate/monthIndex', () => {
  assert.equal(shortName('MacBook Pro 14 M5', 'macbook'), 'Pro 14 M5');
  assert.equal(shortName('iPhone 17 Pro', 'iphone'), '17 Pro');
  assert.equal(shortName('Magic Kirby', 'accessories'), 'Magic Kirby');
  assert.equal(eyebrowFor('01 / IDENTITY', 2), '02 / IDENTITY');
  assert.equal(eyebrowFor('PRICING', 9), '09 / PRICING');
  assert.equal(knownDate('unknown'), '미확인');
  assert.equal(knownDate('2026-03'), '2026-03');
  assert.equal(monthIndex('2026-03'), 2026 * 12 + 2);
});

test('chipLabel은 칩명과 등급 표기를 붙인다', () => {
  const model = modelsById.get('mbp-14-m6')!;
  const label = chipLabel(model);
  assert.ok(label.startsWith(model.chip_name));
  assert.match(label, /^.+ \(.+\)$/);
});

test('statusLabel: 단종일 우선, 출시일 미확인은 단정하지 않음', () => {
  const newest = buildNewestReleaseByGroup(models);
  const discontinued = models.find((m) => m.discontinued_date);
  assert.ok(discontinued);
  assert.equal(statusLabel(discontinued, models, newest), discontinued.discontinued_date);
  const unknownRelease = models.find((m) => m.release_date === 'unknown');
  assert.ok(unknownRelease);
  assert.equal(statusLabel(unknownRelease, models, newest), '단종 여부 미확인');
});

test('buildNewestReleaseByGroup: 그룹별 최신 출시일', () => {
  const newest = buildNewestReleaseByGroup(models);
  for (const group of ['macbook', 'iphone', 'watch'] as const) {
    const expected = models
      .filter((m) => m.comparison_group === group && m.release_date !== 'unknown')
      .reduce((max, m) => (m.release_date > max ? m.release_date : max), '');
    assert.equal(newest.get(group), expected, group);
  }
});

test('modelsInGroup: models.filter와 동일한 순서·요소를 O(1)로 반환한다', () => {
  for (const group of COMPARISON_GROUPS) {
    const expected = models.filter((m) => m.comparison_group === group);
    const actual = modelsInGroup(group);
    assert.deepEqual(actual, expected, group);
  }
});
