import test from 'node:test';
import assert from 'node:assert/strict';
import { COMPARISON_GROUPS, models, modelsById, modelsInGroup } from '../src/data/models';
import { isMacDevice, type Device, type MacDevice } from '../src/schemas/device-types';
import {
  bool, buildNewestReleaseByGroup, buildNewestReleaseBySlot, chipLabel, eyebrowFor, finishesText, knownDate,
  monthIndex, num, shortName, statusLabel, statusSlotKey, storageOpts, text, weightText, yesNo,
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

test('statusLabel: 슬롯 인덱스 조회가 전 모델에서 전체 스캔과 정확히 일치한다', () => {
  const newestByGroup = buildNewestReleaseByGroup(models);
  const newestBySlot = buildNewestReleaseBySlot(models);
  assert.ok(models.length >= 196);
  for (const model of models) {
    const unindexed = statusLabel(model, models, newestByGroup);
    const indexed = statusLabel(model, models, newestByGroup, newestBySlot);
    assert.equal(indexed, unindexed, model.id);
  }
});

test('buildNewestReleaseBySlot: Mac screen_size_inch 구분(데스크톱 null 포함)과 unknown 출시일 제외', () => {
  const macbooks = models.filter((m): m is MacDevice => isMacDevice(m) && m.comparison_group === 'macbook' && m.screen_size_inch != null);
  const macA = macbooks.find((m) =>
    macbooks.some((o) => o.sub_lineup === m.sub_lineup && o.chip_tier === m.chip_tier && o.screen_size_inch !== m.screen_size_inch),
  );
  const macB = macA
    ? macbooks.find((o) => o.sub_lineup === macA.sub_lineup && o.chip_tier === macA.chip_tier && o.screen_size_inch !== macA.screen_size_inch)
    : undefined;
  const desktopMac = models.find((m) => isMacDevice(m) && m.screen_size_inch === null);
  assert.ok(macA && isMacDevice(macA));
  assert.ok(macB && isMacDevice(macB));
  assert.ok(desktopMac && isMacDevice(desktopMac));

  assert.notEqual(statusSlotKey(macA), statusSlotKey(macB));
  assert.ok(statusSlotKey(desktopMac).endsWith('\0null'));

  // 같은 라인업·칩 등급이라도 Mac 화면 크기가 다르면 다른 슬롯으로 취급된다.
  const olderA: Device = { ...macA, id: 'synthetic-mbp-a-old', release_date: '2025-01', discontinued_date: null };
  const newerB: Device = { ...macB, id: 'synthetic-mbp-b-new', release_date: '2026-06', discontinued_date: null };
  const unknownDesktop: Device = { ...desktopMac, id: 'synthetic-desktop-unknown', release_date: 'unknown', discontinued_date: null };
  const subset = [olderA, newerB, unknownDesktop];
  const groupMap = buildNewestReleaseByGroup(subset);
  const slotMap = buildNewestReleaseBySlot(subset);

  assert.equal(slotMap.get(statusSlotKey(olderA)), '2025-01');
  assert.equal(slotMap.get(statusSlotKey(newerB)), '2026-06');
  assert.equal(slotMap.has(statusSlotKey(unknownDesktop)), false);
  assert.equal(statusLabel(olderA, subset, groupMap, slotMap), '현행');
  assert.equal(statusLabel(olderA, subset, groupMap, slotMap), statusLabel(olderA, subset, groupMap));
  assert.equal(statusLabel(unknownDesktop, subset, groupMap, slotMap), '단종 여부 미확인');

  // 전체 카탈로그의 슬롯 맵에도 'unknown' 값이 들어가지 않는다.
  const fullSlotMap = buildNewestReleaseBySlot(models);
  for (const [key, date] of fullSlotMap.entries()) {
    assert.notEqual(date, 'unknown', key);
  }
});
