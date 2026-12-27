/**
 * HonestFruit 데이터 검증.
 *
 * - 모든 레코드가 DeviceSchema(Zod discriminated union)를 통과하는지 확인한다.
 * - id 중복 없음.
 * - predecessor_id 가 존재하고, 같은 comparison_group 을 참조하는지 확인한다.
 * - (Mac) 모델 식별자 검증:
 *   1) 형식 ^(Mac|MacBookAir|MacBookPro|Macmini|iMac|MacStudio)<숫자>,<숫자>$ 유효성
 *   2) primary 식별자 충돌(동일 식별자를 대표값으로 쓰는 모델이 2개 이상) 여부
 *   3) Apple 공식 스냅샷(src/data/apple-model-identifiers.json)과의 불일치·미검증 탐지
 *
 * 실패 시 0이 아닌 종료 코드를 반환한다.
 */
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { models, modelsById, COMPARISON_GROUPS } from '../src/data/models';
import { CHECKED_AT } from '../src/data/constants';
import { hasNewerModelInSlot, monthIndex } from '../src/lib/format';
import { DeviceSchema, isMacDevice } from '../src/schemas/device';

type Snapshot = {
  verified_at: string;
  models: Record<string, { identifiers: string[]; config: string; source_url: string }>;
};

const snapshot = JSON.parse(
  readFileSync(new URL('../src/data/apple-model-identifiers.json', import.meta.url), 'utf8'),
) as Snapshot;

const NEUTRAL_MAC_IDS = new Set(['MacBook Neo']);

const parseGeneration = (value: string) => {
  const match = /^([MAS])(\d+)$/.exec(value);
  return match ? { family: match[1], number: Number(match[2]) } : null;
};

const problems: string[] = [];
const warnings: string[] = [];

if (snapshot.verified_at !== CHECKED_AT) {
  warnings.push(`식별자 스냅샷 기준일(${snapshot.verified_at})이 데이터 기준일(${CHECKED_AT})과 다릅니다. npm run update:identifiers 확인 필요`);
}
interface IdIssue {
  model: string;
  current: string;
  expected: string;
  source: string;
  reason: string;
}
const idIssues: IdIssue[] = [];
const ids = new Set<string>();
const primaryOwner = new Map<string, string>();
let macIdCount = 0;

for (const model of models) {
  // 스키마 검증 + 정적 모델 객체 형태 일치 검증(Zod 기본값 주입·필드 스트립 회귀 방지)
  const parsed = DeviceSchema.safeParse(model);
  if (!parsed.success) {
    problems.push(`${model.id}: 스키마 검증 실패 - ${parsed.error.issues.map((i) => i.message).join(', ')}`);
    continue;
  }
  try {
    assert.deepEqual(parsed.data, model);
  } catch (error) {
    problems.push(`${model.id}: 스키마 파싱 결과가 원본 정적 모델과 다릅니다 (${error instanceof Error ? error.message : String(error)})`);
  }

  if (ids.has(model.id)) problems.push(`${model.id}: 중복 id`);
  ids.add(model.id);

  if (model.predecessor_id) {
    const pred = modelsById.get(model.predecessor_id);
    if (!pred) {
      problems.push(`${model.id}: predecessor_id ${model.predecessor_id} 가 존재하지 않습니다.`);
    } else if (pred.comparison_group !== model.comparison_group) {
      problems.push(`${model.id}: predecessor ${pred.id} 가 다른 comparison_group(${pred.comparison_group})을 참조합니다.`);
    }
  }

  if (model.discontinued_date && model.release_date !== 'unknown' && monthIndex(model.discontinued_date) < monthIndex(model.release_date)) {
    problems.push(`${model.id}: 단종일(${model.discontinued_date})이 출시일(${model.release_date})보다 빠릅니다.`);
  }

  // ── Mac 모델 식별자 검증 ──────────────────────────────────────────────
  if (!isMacDevice(model)) continue;
  macIdCount += 1;

  const mid = model.model_identifier;
  const base = snapshot.models[model.id];
  const entries = model.model_identifiers;

  const primaries = entries.filter((e) => e.primary);
  if (primaries.length !== 1) {
    idIssues.push({ model: model.id, current: mid, expected: '(primary 1개)', source: '-', reason: `primary 식별자가 ${primaries.length}개` });
  } else if (primaries[0].identifier !== mid) {
    idIssues.push({ model: model.id, current: mid, expected: primaries[0].identifier, source: '-', reason: 'primary 항목과 model_identifier(대표값) 불일치' });
  }

  // primary 충돌(동일 식별자를 대표값으로 쓰는 모델이 2개 이상)
  const owner = primaryOwner.get(mid);
  if (owner) {
    idIssues.push({ model: model.id, current: mid, expected: '(고유 primary)', source: '-', reason: `${owner} 와 primary 식별자 충돌` });
  } else {
    primaryOwner.set(mid, model.id);
  }

  // 공식 스냅샷 대조
  if (NEUTRAL_MAC_IDS.has(mid)) continue; // 공식 숫자 식별자 미공개 모델은 스냅샷 대조 제외
  if (!base) {
    idIssues.push({ model: model.id, current: mid, expected: '(스냅샷 없음)', source: '-', reason: '미검증(스냅샷에 모델 없음)' });
    continue;
  }
  if (!base.identifiers.includes(mid)) {
    idIssues.push({ model: model.id, current: mid, expected: `[${base.identifiers.join(', ')}]`, source: base.source_url, reason: '스냅샷 불일치' });
  }
  for (const e of entries) {
    if (!base.identifiers.includes(e.identifier)) {
      idIssues.push({ model: model.id, current: e.identifier, expected: `[${base.identifiers.join(', ')}]`, source: base.source_url, reason: '스냅샷에 없는 식별자' });
    }
  }
}

// Mac 에서 같은 슬롯(그룹·라인업·칩 등급·화면 크기)의 정확히 한 세대 전
// 모델이 있는데 predecessor_id 가 비어 있으면 실패.
// iPad/Watch/iPhone 은 화면·칩 세대가 중간에 건너뛰는 경우가 있어
// 명시적 매핑을 우선하고 이 검사는 Mac 에만 적용한다.
for (const model of models) {
  if (!isMacDevice(model) || model.predecessor_id) continue;
  const generation = parseGeneration(model.chip_generation);
  if (!generation) continue;
  const candidates = models.filter((other) => {
    if (!isMacDevice(other) || other.id === model.id || other.comparison_group !== model.comparison_group) return false;
    if (other.sub_lineup !== model.sub_lineup || other.chip_tier !== model.chip_tier) return false;
    if (other.screen_size_inch !== model.screen_size_inch) return false;
    const otherGeneration = parseGeneration(other.chip_generation);
    return otherGeneration?.family === generation.family && otherGeneration.number < generation.number;
  });
  if (candidates.length === 0) continue;
  const nearest = candidates.sort((x, y) => (parseGeneration(y.chip_generation)?.number ?? 0) - (parseGeneration(x.chip_generation)?.number ?? 0))[0];
  const nearestGeneration = parseGeneration(nearest.chip_generation);
  if (!nearestGeneration || generation.number - nearestGeneration.number !== 1) continue;
  problems.push(`${model.id}: 직전 세대 ${nearest.id} 가 있는데 predecessor_id 가 비어 있습니다.`);
}

// 단종일 경고는 실제로 판별이 애매한 경우만 남긴다. 같은 슬롯(그룹·서브라인업·칩 등급,
// Mac은 화면 크기)의 후속 모델이 있으면 단종일은 몰라도 구형임이 분명하므로 경고하지 않는다.
// 실행일이 아닌 데이터 기준일(CHECKED_AT)을 써서 결과가 시간에 따라 달라지지 않게 한다.
const currentMonth = monthIndex(CHECKED_AT);
for (const model of models) {
  if (model.discontinued_date) continue;
  if (model.release_date === 'unknown') {
    warnings.push(`${model.id}: 출시일·단종일 모두 미확인 — 현행 여부 확인 필요`);
    continue;
  }
  if (currentMonth - monthIndex(model.release_date) > 24 && !hasNewerModelInSlot(model, models)) {
    warnings.push(`${model.id}: 출시 ${model.release_date}, 같은 슬롯 후속 없이 2년 초과 — 단종일 확인 필요`);
  }
}

// 모델별 핵심 요약(summary) 검사: 5~8개, 빈 값 없음.
for (const model of models) {
  const sumItems = (model as { summary?: { label: string; value: string }[] }).summary ?? [];
  if (sumItems.length < 5) problems.push(`${model.id}: summary 5개 미만(${sumItems.length})`);
  if (sumItems.length > 8) problems.push(`${model.id}: summary 8개 초과(${sumItems.length})`);
  for (const it of sumItems) {
    if (!it.label.trim() || !it.value.trim()) problems.push(`${model.id}: summary 빈 항목`);
  }
}

// Mac 요약값은 스펙 필드와 중복 입력되므로 핵심 수치의 드리프트를 탐지한다.
// (메모리 대역폭 GB/s, 배터리 Wh, GPU 코어 — 형식이 정해진 항목만 검사한다.)
for (const model of models) {
  if (!isMacDevice(model)) continue;
  const byLabel = new Map((model.summary ?? []).map((item) => [item.label, item.value.replace(/\s/g, '')]));
  const bandwidth = byLabel.get('메모리 대역폭');
  if (bandwidth && model.memory.memory_bandwidth_gbps != null && !bandwidth.includes(`${model.memory.memory_bandwidth_gbps}GB/s`)) {
    problems.push(`${model.id}: summary 대역폭(${bandwidth})이 스펙(${model.memory.memory_bandwidth_gbps}GB/s)과 다릅니다.`);
  }
  const battery = byLabel.get('배터리');
  if (battery && model.battery.battery_capacity_wh.status === 'measured' && !battery.includes(`${model.battery.battery_capacity_wh.value}Wh`)) {
    problems.push(`${model.id}: summary 배터리(${battery})가 스펙(${model.battery.battery_capacity_wh.value}Wh)과 다릅니다.`);
  }
  const gpu = byLabel.get('GPU');
  if (gpu && !gpu.startsWith(String(model.soc.gpu_cores))) {
    problems.push(`${model.id}: summary GPU(${gpu})가 스펙(${model.soc.gpu_cores}코어)과 다릅니다.`);
  }
}

const summary = COMPARISON_GROUPS.map((group) => {
  const count = models.filter((m) => m.comparison_group === group).length;
  return `  ${group.padEnd(12)} ${count}종`;
}).join('\n');

if (idIssues.length > 0) {
  console.error('✗ 모델 식별자 검증 실패:');
  console.error('  모델'.padEnd(20) + ' | ' + '현재값'.padEnd(12) + ' | ' + '기대값(스냅샷)'.padEnd(26) + ' | 사유');
  for (const i of idIssues) {
    console.error(`  ${i.model.padEnd(18)} | ${i.current.padEnd(10)} | ${i.expected.padEnd(24)} | ${i.reason}${i.source !== '-' ? ` (${i.source})` : ''}`);
  }
}

if (problems.length > 0) {
  console.error('✗ 데이터 검증 실패:');
  for (const p of problems) console.error(`  - ${p}`);
}

if (warnings.length > 0) {
  console.warn(`⚠ 데이터 경고 ${warnings.length}건:`);
  for (const w of warnings) console.warn(`  - ${w}`);
}

if (problems.length > 0 || idIssues.length > 0) {
  process.exit(1);
}

console.log(`✓ 데이터 검증 통과: ${models.length}종 (Mac 식별자 ${macIdCount}건, 스냅샷 ${snapshot.verified_at})`);
console.log(summary);