import { COMPARE_MODEL_INDEX, getModelGroup } from '../data/compare-routing-index';
import type { Device, Measurement } from '../schemas/device-types';
import { buildCompareSpecs, defaultNewestReleaseByGroup, type CompareSpecs } from './spec-builders';
import { MAX_COMPARE_ITEMS } from './compare-limits';

export type MultiParseError = 'empty' | 'too_few' | 'too_many' | 'invalid_id' | 'mixed_group';

export interface ParsedMultiIds {
  ids: string[];
  error?: MultiParseError;
}

/**
 * `/compare/multi?ids=...`의 ids를 검증한다.
 * - 중복 제거(첫 등장 순서 유지)
 * - 3~4대만 허용(2대는 기존 1:1 URL, 5대 이상은 차단)
 * - 존재하지 않는 모델 id 포함 시 invalid_id
 * - 서로 다른 비교 그룹이 섞이면 mixed_group
 */
export function parseMultiCompareIds(raw: string | null | undefined): ParsedMultiIds {
  if (!raw || raw.trim() === '') return { ids: [], error: 'empty' };

  const deduped: string[] = [];
  for (const part of raw.split(',')) {
    const id = part.trim();
    if (!id) return { ids: deduped, error: 'invalid_id' };
    if (!deduped.includes(id)) deduped.push(id);
  }

  if (deduped.length < 3) return { ids: deduped, error: 'too_few' };
  if (deduped.length > MAX_COMPARE_ITEMS) return { ids: deduped, error: 'too_many' };

  const entries = [];
  for (const id of deduped) {
    const entry = COMPARE_MODEL_INDEX[id];
    if (!entry) return { ids: deduped, error: 'invalid_id' };
    entries.push(entry);
  }

  const groups = new Set(entries.map((entry) => getModelGroup(entry)));
  if (groups.size !== 1) return { ids: deduped, error: 'mixed_group' };

  return { ids: deduped };
}

export type MultiRow = { label: string; values: string[] };
export type MultiSpecGroup = { title: string; eyebrow: string; rows: MultiRow[] };
export type MultiMetricRow = { label: string; metrics: Measurement[] };
export type MultiMetricGroup = { title: string; eyebrow: string; rows: MultiMetricRow[] };

export interface MultiCompareSpecs {
  specGroups: MultiSpecGroup[];
  metricGroups: MultiMetricGroup[];
  keyRows: MultiRow[];
}

const fallbackUnmeasured = (unit: string): Measurement => ({
  status: 'unmeasured',
  value: null,
  unit,
  reason: '다중 비교 데이터 없음',
});

/**
 * 3~4대 다중 비교용 스펙 묶음을 만든다.
 * 기존 `buildCompareSpecs`를 기준 기기(A)와 나머지 기기들의 1:1 쌍으로 호출해
 * 행 라벨·순서를 그대로 재사용하므로, `specOrUnmeasured` / `weightOrUnmeasured` /
 * `finishesOrUnmeasured` 등 누락 스펙의 `미측정 (사유)` 규칙이 다중 비교 표에도
 * 동일하게 적용된다.
 */
export function buildMultiCompareSpecs(devices: Device[]): MultiCompareSpecs {
  if (devices.length < 2) return { specGroups: [], metricGroups: [], keyRows: [] };

  const [base, ...rest] = devices;
  const builds: CompareSpecs[] = rest.map((device) =>
    buildCompareSpecs(base, device, defaultNewestReleaseByGroup),
  );
  const primary = builds[0];

  const specGroups: MultiSpecGroup[] = primary.specGroups.map((group, groupIndex) => ({
    title: group.title,
    eyebrow: group.eyebrow,
    rows: group.rows.map((row) => ({
      label: row.label,
      values: [
        row.a,
        ...builds.map((build) => {
          const matched = build.specGroups[groupIndex]?.rows.find((candidate) => candidate.label === row.label);
          return matched?.b ?? '미측정 (다중 비교 데이터 없음)';
        }),
      ],
    })),
  }));

  const metricGroups: MultiMetricGroup[] = primary.metricGroups.map((group, groupIndex) => ({
    title: group.title,
    eyebrow: group.eyebrow,
    rows: group.rows.map((row) => ({
      label: row.label,
      metrics: [
        row.a,
        ...builds.map((build) => {
          const matched = build.metricGroups[groupIndex]?.rows.find((candidate) => candidate.label === row.label);
          return matched?.b ?? fallbackUnmeasured(row.a.unit);
        }),
      ],
    })),
  }));

  const keyRows: MultiRow[] = primary.keyRows.map((row) => ({
    label: row.label,
    values: [
      row.a,
      ...builds.map((build) => build.keyRows.find((candidate) => candidate.label === row.label)?.b ?? '미확인'),
    ],
  }));

  return { specGroups, metricGroups, keyRows };
}
