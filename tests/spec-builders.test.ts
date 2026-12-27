import test from 'node:test';
import assert from 'node:assert/strict';
import { models, modelsById } from '../src/data/models';
import { buildCompareSpecs, defaultNewestReleaseByGroup } from '../src/lib/spec-builders';
import { buildNewestReleaseByGroup, statusLabel } from '../src/lib/format';
import { isMacDevice } from '../src/schemas/device-types';

const newest = buildNewestReleaseByGroup(models);
const build = (aId: string, bId: string) =>
  buildCompareSpecs(modelsById.get(aId)!, modelsById.get(bId)!, newest);

test('패밀리별 빌더는 필수 구조 계약과 핵심 파생 행 무결성을 만족한다', () => {
  const families: { pair: [string, string]; minSpecGroups: number; hasKeyRows: boolean }[] = [
    { pair: ['mbp-14-m6', 'mbp-14-m5'], minSpecGroups: 6, hasKeyRows: true },
    { pair: ['iphone-18-pro', 'iphone-17-pro'], minSpecGroups: 3, hasKeyRows: true },
    { pair: ['ipad-mini-a20-pro', 'ipad-mini-a17-pro'], minSpecGroups: 3, hasKeyRows: true },
    { pair: ['watch-ultra-3', 'watch-series-10'], minSpecGroups: 2, hasKeyRows: true },
    { pair: ['airpods-5', 'airpods-4-anc'], minSpecGroups: 2, hasKeyRows: false },
  ];

  for (const { pair: [aId, bId], minSpecGroups, hasKeyRows } of families) {
    const built = build(aId, bId);
    assert.ok(built.specGroups.length >= minSpecGroups, `${aId}-vs-${bId} specGroups`);
    assert.ok(built.metricGroups.length >= 1, `${aId}-vs-${bId} metricGroups`);
    assert.ok(built.shareRows.length >= 1, `${aId}-vs-${bId} shareRows`);
    assert.equal(built.keyRows.length > 0, hasKeyRows, `${aId}-vs-${bId} keyRows`);
    for (const group of built.specGroups) {
      assert.ok(group.rows.length > 0, `${aId}-vs-${bId} ${group.title}`);
      assert.doesNotMatch(group.eyebrow, /^\d+\s*\/\s*/, 'eyebrow 번호 접두사 제거');
    }
    assert.deepEqual(
      built.specGroups[0].rows.slice(0, 7).map((r) => r.label),
      ['모델 식별자', '폼팩터', '칩', '컷칩(빈닝)', '출시', '단종', '직전 모델'],
    );
  }
});

test('Mac 빌더: 누락된 크기/무게/마감은 미측정(사유)으로 표기하고 방수는 해당 없음으로 유지한다', () => {
  const base = modelsById.get('mbp-14-m6')!;
  const other = modelsById.get('mbp-14-m5')!;
  assert.ok(isMacDevice(base));
  const missingOptional = { ...base, dimensions: undefined, weight_g: undefined, finishes: undefined };
  const built = buildCompareSpecs(missingOptional, other, defaultNewestReleaseByGroup);
  const identity = built.specGroups[0].rows;
  const byLabel = (label: string) => identity.find((r) => r.label === label);

  assert.equal(byLabel('크기')?.a, '미측정 (크기 정보 미수록)');
  assert.equal(byLabel('무게')?.a, '미측정 (무게 정보 미수록)');
  assert.equal(byLabel('마감')?.a, '미측정 (마감 정보 미수록)');
  assert.deepEqual(byLabel('방수'), { label: '방수', a: '해당 없음', b: '해당 없음' });
});

test('대응 패밀리가 없는 조합은 빈 묶음을 반환한다', () => {
  const built = build('mbp-14-m6', 'iphone-17-pro');
  assert.deepEqual(built, { specGroups: [], metricGroups: [], shareRows: [], keyRows: [] });
});

test('사전 계산된 단종 상태 캐시가 대표 비교쌍에서 미캐시 계산과 일치한다', () => {
  const pairs: [string, string][] = [
    ['mbp-14-m6', 'mbp-14-m5'],
    ['iphone-18-pro', 'iphone-17-pro'],
    ['ipad-mini-a20-pro', 'ipad-mini-a17-pro'],
    ['watch-ultra-3', 'watch-series-10'],
    ['airpods-5', 'airpods-4-anc'],
    ['mac-pro-m2-ultra', 'mac-studio-m2-ultra'],
  ];
  for (const [aId, bId] of pairs) {
    const a = modelsById.get(aId)!;
    const b = modelsById.get(bId)!;
    const cached = buildCompareSpecs(a, b, defaultNewestReleaseByGroup);
    const uncached = buildCompareSpecs(a, b, newest);
    assert.deepEqual(cached, uncached, `${aId}-vs-${bId}`);
    const statusRow = cached.specGroups[0].rows.find((r) => r.label === '단종');
    assert.equal(statusRow?.a, statusLabel(a, models, newest), aId);
    assert.equal(statusRow?.b, statusLabel(b, models, newest), bId);
  }
});

test('커스텀 release 맵이나 합성 기기에는 statusLabel 폴백을 사용한다', () => {
  const a = modelsById.get('mbp-14-m6')!;
  const b = modelsById.get('mbp-14-m5')!;
  const farFuture = new Map(defaultNewestReleaseByGroup);
  farFuture.set('macbook', '2099-01');
  const withCustomMap = buildCompareSpecs(a, b, farFuture);
  const customStatusRow = withCustomMap.specGroups[0].rows.find((r) => r.label === '단종');
  assert.equal(customStatusRow?.a, statusLabel(a, models, farFuture));
  assert.equal(customStatusRow?.b, statusLabel(b, models, farFuture));

  const syntheticA = { ...a, discontinued_date: '2026-12' };
  const withSynthetic = buildCompareSpecs(syntheticA, b, defaultNewestReleaseByGroup);
  const syntheticStatusRow = withSynthetic.specGroups[0].rows.find((r) => r.label === '단종');
  assert.equal(syntheticStatusRow?.a, '2026-12');
  assert.equal(syntheticStatusRow?.b, statusLabel(b, models, defaultNewestReleaseByGroup));
});
