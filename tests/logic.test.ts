import test from 'node:test';
import assert from 'node:assert/strict';
import {
  advantageRatio, buildShareMetrics, formatMoney, formatStorage, hasCpuArchitectureChange,
  makePriceRow, pickPrice, priceCompareIssue, sortByDifference, winnerOf,
  type ShareRow,
} from '../src/lib/compare';
import { buildVerdict, buildWorkloadNotes, type WorkloadFacts } from '../src/lib/verdict';
import { COMPARISON_GROUPS, defaultPairForGroup, defaultPairForModel, matchPredecessor, modelsById, modelsInGroup } from '../src/data/models';
import { CHECKED_AT } from '../src/data/constants';
import type { Device } from '../src/schemas/device';

const row = (label: string, a: number | null, b: number | null, polarity: 'higher' | 'lower' | 'neutral' = 'higher', format?: 'price'): ShareRow =>
  ({ label, a, b, unit: format === 'price' ? 'KRW' : 'GB', polarity, format });

test('winnerOf: higher/lower/tie/null/neutral', () => {
  assert.equal(winnerOf(20, 10, 'higher'), 'a');
  assert.equal(winnerOf(10, 20, 'higher'), 'b');
  assert.equal(winnerOf(10, 20, 'lower'), 'a');
  assert.equal(winnerOf(10, 10, 'lower'), 'tie');
  assert.equal(winnerOf(null, 10, 'higher'), null);
  assert.equal(winnerOf(10, 20, 'neutral'), null);
});

test('advantageRatio: 비교 불가인 쪽은 0, 우위 쪽은 1', () => {
  assert.equal(advantageRatio(10, 20, 'higher'), 0.5);
  assert.equal(advantageRatio(20, 10, 'higher'), 1);
  assert.equal(advantageRatio(100, 200, 'lower'), 1);
  assert.equal(advantageRatio(200, 100, 'lower'), 0.5);
  assert.equal(advantageRatio(10, null, 'higher'), 0);
  assert.equal(advantageRatio(null, 10, 'higher'), 0);
});

test('formatStorage / formatMoney', () => {
  assert.equal(formatStorage(512), '512 GB');
  assert.equal(formatStorage(2000), '2 TB');
  assert.equal(formatStorage(1500), '1.5 TB');
  assert.equal(formatMoney(1234, 'USD'), 'US$1,234');
  assert.equal(formatMoney(1234, 'KRW'), '₩1,234');
});

const fakeDevice = (
  prices: { region: 'KR' | 'US'; currency: 'KRW' | 'USD'; price_type: 'launch_msrp' | 'current_msrp' | 'edu_msrp' }[],
): Device => ({
  pricing: {
    prices: prices.map((price) => ({
      ...price,
      as_of_date: CHECKED_AT,
      base_price: 1000,
      source_url: 'https://example.com',
    })),
  },
}) as unknown as Device;

test('pickPrice: USD만 사용하며 USD 현재가를 최우선으로 한다', () => {
  const device = fakeDevice([
    { region: 'US', currency: 'USD', price_type: 'launch_msrp' },
    { region: 'KR', currency: 'KRW', price_type: 'current_msrp' },
    { region: 'US', currency: 'USD', price_type: 'edu_msrp' },
    { region: 'US', currency: 'USD', price_type: 'current_msrp' },
  ]);
  assert.equal(pickPrice(device)?.price_type, 'current_msrp');
  assert.equal(pickPrice(device)?.currency, 'USD');
  // USD 엔트리가 아예 없으면 KRW 가격으로 대체하지 않는다.
  assert.equal(pickPrice(fakeDevice([{ region: 'KR', currency: 'KRW', price_type: 'current_msrp' }])), undefined);
});

test('makePriceRow: 지역·가격 종류가 다르면 비교하지 않는다', () => {
  const current = fakeDevice([{ region: 'US', currency: 'USD', price_type: 'current_msrp' }]);
  const launch = fakeDevice([{ region: 'US', currency: 'USD', price_type: 'launch_msrp' }]);
  const same = fakeDevice([{ region: 'US', currency: 'USD', price_type: 'current_msrp' }]);
  assert.equal(makePriceRow(current, launch), null);
  assert.match(priceCompareIssue(current, launch) ?? '', /가격 기준이 서로 달라/);
  assert.ok(makePriceRow(current, same));
  assert.equal(priceCompareIssue(current, same), null);
});

test('score는 단위에 좌우되지 않고 sortByDifference가 큰 차이부터 정렬한다', () => {
  const metrics = buildShareMetrics([
    row('작은 수치', 10, 20),
    row('큰 수치', 1000, 2000),
    row('동일', 10, 10),
  ]);
  assert.equal(metrics[0].score, metrics[1].score);
  assert.ok(metrics[0].score > metrics[2].score);
  assert.deepEqual(sortByDifference(metrics).map((m) => m.label), ['작은 수치', '큰 수치', '동일']);
});

test('buildVerdict: 우위 개수와 가격 문장을 만든다', () => {
  const metrics = buildShareMetrics([
    row('CPU', 12, 10),
    row('RAM', 16, 32),
    row('가격', 1000, 1200, 'lower', 'price'),
  ]);
  const verdict = buildVerdict('A', 'B', metrics);
  assert.match(verdict.headline, /A 우위 2개 · B 우위 1개/);
  assert.equal(verdict.points.length, 3);
  assert.match(verdict.points.find((p) => p.includes('가격')) ?? '', /A 쪽이 ₩200 저렴/);
});

const facts = (name: string, bandwidth: number | null, maxRam: number | null): WorkloadFacts => ({
  name, maxRam, bandwidth, maxDisplays: null, wifi: 'Wi-Fi 6', baseSsd: 512,
});

test('buildWorkloadNotes: 대역폭 승자가 RAM도 클 때만 RAM을 언급한다', () => {
  const withRam = buildWorkloadNotes(facts('A', 300, 64), facts('B', 200, 32));
  assert.match(withRam[0], /최대 RAM 64 GB/);
  const withoutRam = buildWorkloadNotes(facts('A', 300, 32), facts('B', 200, 64));
  assert.doesNotMatch(withoutRam[0], /최대 RAM/);
  const wifi = buildWorkloadNotes({ ...facts('A', 100, 16), wifi: 'Wi-Fi 7' }, facts('B', 100, 16));
  assert.deepEqual(wifi, ['Wi-Fi 7: A']);
});

test('hasCpuArchitectureChange: 코어 명칭 체계 변화만 감지', () => {
  assert.equal(hasCpuArchitectureChange('4 performance + 6 efficiency', '4 super + 6 efficiency'), true);
  assert.equal(hasCpuArchitectureChange('8 performance + 4 efficiency', '10 performance + 4 efficiency'), false);
});

test('defaultPairForGroup: 전 그룹에서 유효한 서로 다른 2종을 고르고 기본쌍 불변식을 만족한다', () => {
  for (const group of COMPARISON_GROUPS) {
    const pair = defaultPairForGroup(group);
    const groupModels = modelsInGroup(group);
    if (!pair) {
      assert.equal(groupModels.some((m) => defaultPairForModel(m) !== undefined), false, `${group}: 쌍 가능 모델 존재`);
      continue;
    }
    assert.ok(modelsById.has(pair[0].id) && modelsById.has(pair[1].id), `${group} id 존재`);
    assert.notEqual(pair[0].id, pair[1].id, `${group} 서로 다른 모델`);
    assert.equal(pair[0].comparison_group, group, `${group} 기준 기기 그룹 일치`);
    // 기본쌍의 기준 모델은 그룹 내 동일 출시일 조건에서 가장 최신(또는 동률)이어야 한다.
    const pairableDates = groupModels
      .filter((m) => defaultPairForModel(m) !== undefined)
      .map((m) => m.release_date)
      .sort()
      .reverse();
    assert.equal(pair[0].release_date, pairableDates[0], `${group} 최신 출시일`);
  }
});

test('기본쌍: 같은 슬롯의 다음 세대와 비교하고, 슬롯이 없으면 임의 쌍을 만들지 않는다', () => {
  // 최초 세대 모델은 같은 슬롯의 다음 세대와 비교한다(이전에는 그룹 첫 모델과 임의로 비교됐다).
  assert.equal(defaultPairForModel(modelsById.get('iphone-12')!)?.[1].id, 'iphone-13');
  assert.equal(defaultPairForModel(modelsById.get('watch-series-7')!)?.[1].id, 'watch-series-8');
  // 세대가 건너뛰어 같은 슬롯 후속이 없어도 명시 체인의 후속 모델과 비교한다.
  assert.equal(defaultPairForModel(modelsById.get('iphone-se-2')!)?.[1].id, 'iphone-se-3');
  // 반대편 슬롯이 dataset에 없는 모델은 기본쌍이 없다(홈 링크·사이트맵에서 제외된다).
  assert.equal(defaultPairForModel(modelsById.get('mb-neo-a18-pro')!), undefined);
  assert.equal(defaultPairForModel(modelsById.get('magic-trackpad')!), undefined);
  // 직전 세대 탐색은 칩 계열이 달라지면 숫자가 맞아도 매칭하지 않는다(A18 → M17 없음).
  assert.equal(matchPredecessor(modelsById.get('mb-neo-a18-pro')!), undefined);
});

test('단일 모델 그룹(Mac Pro)은 같은 칩의 다른 그룹 모델과 기본쌍을 만든다', () => {
  assert.equal(defaultPairForModel(modelsById.get('mac-pro-m2-ultra')!)?.[1].id, 'mac-studio-m2-ultra');
  assert.equal(defaultPairForGroup('mac-pro')?.[0].id, 'mac-pro-m2-ultra');
});
