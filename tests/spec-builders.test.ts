import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { models, modelsById } from '../src/data/models';
import { isCatalogDevice, isMacDevice, type Device } from '../src/schemas/device-types';
import { buildCompareSpecs, defaultNewestReleaseByGroup } from '../src/lib/spec-builders';
import { buildNewestReleaseByGroup, statusLabel } from '../src/lib/format';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const tsxBin = path.join(rootDir, 'node_modules/tsx/dist/cli.mjs');

const newest = buildNewestReleaseByGroup(models);
const build = (aId: string, bId: string) =>
  buildCompareSpecs(modelsById.get(aId)!, modelsById.get(bId)!, newest);

test('Mac 빌더: 스펙 그룹·실측 그룹·공유 지표·핵심 행 구성', () => {
  const built = build('mbp-14-m6', 'mbp-14-m5');
  assert.deepEqual(built.specGroups.map((g) => g.title), [
    '기본 식별', '칩셋 & 아키텍처', '통합 메모리', '스토리지 & 낸드', '디스플레이', '포트 & 확장성',
  ]);
  assert.deepEqual(built.metricGroups.map((g) => `${g.title}(${g.rows.length})`), [
    '발열 · 지속 성능 · SSD(11)', '배터리 & 전원(3)',
  ]);
  assert.deepEqual(built.shareRows.map((r) => r.label), ['CPU 코어', 'GPU 코어', '메모리 대역폭', '최대 RAM', '기본 SSD']);
  assert.deepEqual(built.keyRows.map((r) => r.label), [
    '출시가', '칩', 'CPU', 'GPU', '메모리 대역폭', 'RAM', 'SSD', '디스플레이', '배터리', '무게', '마감', '최대 외장 디스플레이', 'Thunderbolt', '지속 성능 유지율',
  ]);
  const cpu = built.specGroups.flatMap((g) => g.rows).find((r) => r.label === 'CPU 구성');
  assert.equal(cpu?.a, '2 super + 4 performance + 6 efficiency · 12코어');
  assert.equal(cpu?.b, '4 super + 6 efficiency · 10코어');
  const ram = built.keyRows.find((r) => r.label === 'RAM');
  assert.equal(ram?.a, '16 GB / 최대 32 GB');
  assert.deepEqual(built.specGroups[0].rows.slice(0, 7).map((r) => r.label), [
    '모델 식별자', '폼팩터', '칩', '컷칩(빈닝)', '출시', '단종', '직전 모델',
  ]);
});

test('iPhone 빌더: 디스플레이·카메라·메모리 그룹과 핵심 행', () => {
  const built = build('iphone-18-pro', 'iphone-17-pro');
  assert.deepEqual(built.specGroups.map((g) => g.title), ['기본 식별', '디스플레이 & 카메라', '메모리 & 연결']);
  assert.deepEqual(built.metricGroups.map((g) => `${g.title}(${g.rows.length})`), ['벤치마크 & 배터리(7)']);
  assert.deepEqual(built.shareRows.map((r) => r.label), ['RAM', '주사율', '망원 줌']);
  assert.deepEqual(built.keyRows.map((r) => r.label), [
    '출시가', '칩', 'RAM', '저장공간', '주사율', '무게', '방수', '마감', '망원 카메라', 'USB-C 속도', '모뎀', '배터리 용량', '실측 배터리 시간',
  ]);
});

test('iPad 빌더: 패널·성능 그룹과 핵심 행', () => {
  const built = build('ipad-mini-a20-pro', 'ipad-mini-a17-pro');
  assert.deepEqual(built.specGroups.map((g) => g.title), ['기본 식별', '디스플레이', '성능 & 확장']);
  assert.deepEqual(built.metricGroups.map((g) => `${g.title}(${g.rows.length})`), ['벤치마크(5)']);
  assert.deepEqual(built.shareRows.map((r) => r.label), ['RAM', '주사율', 'SDR 밝기']);
  assert.deepEqual(built.keyRows.map((r) => r.label), [
    '출시가', '칩', 'RAM', '저장공간', '무게', '마감', '패널', '주사율', 'SDR 최대 밝기', 'CPU 컷칩(용량별)', '커넥터', '생체 인증', 'Apple Pencil',
  ]);
});

test('Watch 빌더: SiP·케이스 핵심 행', () => {
  const built = build('watch-ultra-3', 'watch-series-10');
  assert.deepEqual(built.specGroups.map((g) => g.title), ['기본 식별', '디스플레이 & 케이스']);
  assert.deepEqual(built.shareRows.map((r) => r.label), ['최대 밝기', '주사율']);
  assert.deepEqual(built.keyRows.map((r) => r.label), [
    '출시가', 'SiP', '케이스 소재', '케이스 크기', 'LTPO 주사율', '최대 밝기', '고속 충전', '센서 삭감', '실측 배터리 시간',
  ]);
  const sip = built.keyRows.find((r) => r.label === 'SiP');
  const a = modelsById.get('watch-ultra-3')!;
  if ('sip_chip' in a) assert.equal(sip?.a, a.sip_chip);
});

test('Catalog 빌더: 핵심 행 없이 핵심 사양 14행, 공유 지표는 있는 값만', () => {
  const built = build('airpods-5', 'airpods-4-anc');
  assert.deepEqual(built.specGroups.map((g) => `${g.title}(${g.rows.length})`), ['기본 식별(7)', '핵심 사양(14)']);
  assert.deepEqual(built.metricGroups.map((g) => `${g.title}(${g.rows.length})`), ['벤치마크(5)']);
  assert.deepEqual(built.keyRows, []);
  assert.deepEqual(built.shareRows.map((r) => r.label), ['배터리/청취', '무게']);
});

test('대응 패밀리가 없는 조합은 빈 묶음을 반환한다', () => {
  const built = build('mbp-14-m6', 'iphone-17-pro');
  assert.deepEqual(built, { specGroups: [], metricGroups: [], shareRows: [], keyRows: [] });
});

test('사전 계산된 단종 상태 캐시가 미캐시 계산과 전 모델 일치한다', () => {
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
  // 커스텀 newestReleaseByGroup 맵으로 미래 날짜를 전달하면 현행 판정이 달라진다.
  const farFuture = new Map(defaultNewestReleaseByGroup);
  farFuture.set('macbook', '2099-01');
  const withCustomMap = buildCompareSpecs(a, b, farFuture);
  const customStatusRow = withCustomMap.specGroups[0].rows.find((r) => r.label === '단종');
  assert.equal(customStatusRow?.a, statusLabel(a, models, farFuture));
  assert.equal(customStatusRow?.b, statusLabel(b, models, farFuture));

  // 기존 id를 재사용한 합성 기기에 discontinued_date를 덮어써도 캐시에 오염되지 않는다.
  const syntheticA = { ...a, discontinued_date: '2026-12' };
  const withSynthetic = buildCompareSpecs(syntheticA, b, defaultNewestReleaseByGroup);
  const syntheticStatusRow = withSynthetic.specGroups[0].rows.find((r) => r.label === '단종');
  assert.equal(syntheticStatusRow?.a, '2026-12');
  assert.equal(syntheticStatusRow?.b, statusLabel(b, models, defaultNewestReleaseByGroup));

  // 기존 id를 재사용한 합성 기기가 더 이른 release_date를 가져도 other.id === model.id 제외 규칙이 유지된다.
  const syntheticEarlierSameId: Device = { ...a, release_date: '2025-06', discontinued_date: null };
  const withSyntheticEarlier = buildCompareSpecs(syntheticEarlierSameId, b, defaultNewestReleaseByGroup);
  const syntheticEarlierRow = withSyntheticEarlier.specGroups[0].rows.find((r) => r.label === '단종');
  assert.equal(syntheticEarlierRow?.a, statusLabel(syntheticEarlierSameId, models, defaultNewestReleaseByGroup));
  // 합성 기기 조회 이후에도 원본 카탈로그 기기 캐시는 오염되지 않는다.
  const realAfterSynthetic = buildCompareSpecs(a, b, defaultNewestReleaseByGroup);
  const realStatusRow = realAfterSynthetic.specGroups[0].rows.find((r) => r.label === '단종');
  assert.equal(realStatusRow?.a, statusLabel(a, models, defaultNewestReleaseByGroup));
});

test('지연 단종 상태 캐시가 전 모델(196개)에서 미캐시 statusLabel과 일치한다', () => {
  const findPartner = (device: Device): Device | undefined => {
    if (isMacDevice(device)) return models.find((m) => m !== device && isMacDevice(m));
    if (isCatalogDevice(device)) return models.find((m) => m !== device && isCatalogDevice(m));
    return models.find((m) => m !== device && m.comparison_group === device.comparison_group);
  };
  assert.ok(models.length >= 196);
  for (const model of models) {
    const partner = findPartner(model);
    assert.ok(partner, `partner not found for ${model.id}`);
    const built = buildCompareSpecs(model, partner, defaultNewestReleaseByGroup);
    const statusRow = built.specGroups[0].rows.find((r) => r.label === '단종');
    assert.equal(statusRow?.a, statusLabel(model, models, newest), model.id);
  }
});

test('회귀: spec-builders 모듈 임포트 시 전 모델 statusLabel을 사전 계산하지 않는다', () => {
  const probeScript = `
    (async () => {
      const { models, modelsById } = await import('./src/data/models.ts');
      await import('./src/lib/format.ts');
      const origSome = Array.prototype.some;
      const origMap = Array.prototype.map;
      let modelSomeCalls = 0;
      let modelMapCalls = 0;
      Array.prototype.some = function(...args) {
        if (this === models) modelSomeCalls++;
        return origSome.apply(this, args);
      };
      Array.prototype.map = function(...args) {
        if (this === models) modelMapCalls++;
        return origMap.apply(this, args);
      };
      const { buildCompareSpecs, defaultNewestReleaseByGroup } = await import('./src/lib/spec-builders.ts');
      const afterImport = { modelSomeCalls, modelMapCalls };
      const a = modelsById.get('mbp-14-m6');
      const b = modelsById.get('mbp-14-m5');
      buildCompareSpecs(a, b, defaultNewestReleaseByGroup);
      const afterFirstPair = { modelSomeCalls, modelMapCalls };
      console.log(JSON.stringify({ afterImport, afterFirstPair }));
    })();
  `;
  const output = execFileSync(process.execPath, [tsxBin, '-e', probeScript], {
    cwd: rootDir,
    encoding: 'utf8',
  }).trim();
  const { afterImport, afterFirstPair } = JSON.parse(output);
  assert.equal(afterImport.modelSomeCalls, 0, 'module import must not eagerly scan models via Array.prototype.some');
  assert.equal(afterImport.modelMapCalls, 0, 'module import must not eagerly map over all models to precompute statusLabel');
  assert.equal(afterFirstPair.modelSomeCalls, 0, 'catalog pair lookup must use the O(1) slot index instead of models.some');
});
