import { CHECKED_AT } from './constants';
import type { CatalogSpec, Device, SummaryItem } from '../schemas/device-types';

const UNMEASURED_REASON = 'Apple 공식 기술 사양 또는 1차 실측 출처에서 값이 확인되지 않았습니다.';
const pending = (unit: string) => ({ status: 'unmeasured' as const, value: null, unit, reason: UNMEASURED_REASON });

const bench = () => ({
  geekbench6_single: pending('points'),
  geekbench6_multi: pending('points'),
  geekbench6_metal: pending('points'),
  cinebench_2024_single: pending('points'),
  cinebench_2024_multi_10min: pending('points'),
});

export const catalogSource = (label: string, url: string) => ({ label, url, checked_at: CHECKED_AT });

export const catalogPrice = (
  basePrice: number,
  sourceUrl: string,
  priceType: 'launch_msrp' | 'current_msrp' = 'launch_msrp',
) => ({
  region: 'US' as const,
  currency: 'USD' as const,
  price_type: priceType,
  as_of_date: CHECKED_AT,
  base_price: basePrice,
  source_url: sourceUrl,
});

function facts(rows: [string, string][]): SummaryItem[] {
  // 확인한 사실만 남긴다. 5개 미만이면 데이터 검증에서 실패하게 하고, 패딩으로 채우지 않는다.
  return rows.map(([label, value]) => ({ label, value })).filter((i) => i.label.trim() && i.value.trim()).slice(0, 8);
}

export function catalogSpec(
  categoryLabel: string,
  rows: [string, string][],
  fields: Partial<CatalogSpec> = {},
): CatalogSpec {
  return {
    category_label: categoryLabel,
    chip: null,
    connectivity: null,
    audio: null,
    display: null,
    resolution: null,
    brightness_nits: null,
    refresh_hz: null,
    battery_hours: null,
    weight_g: null,
    memory_bandwidth_gbps: null,
    ports: null,
    water_resistance: null,
    compatibility: null,
    ...fields,
    facts: facts(rows),
  };
}

export type CatalogGroup = Extract<
  Device['comparison_group'],
  'airpods' | 'display' | 'tv' | 'home' | 'vision' | 'airtag' | 'accessories' | 'silicon'
>;

/** 그룹별 Device 타입과 그 서브라인업 리터럴. 호출부가 잘못된 서브라인업을 넘기면 컴파일 오류가 된다. */
export type CatalogDeviceFor<G extends CatalogGroup> = Extract<Device, { comparison_group: G }>;
export type CatalogSubFor<G extends CatalogGroup> = CatalogDeviceFor<G>['sub_lineup'];

export function catalogDevice<G extends CatalogGroup>(
  id: string,
  name: string,
  comparisonGroup: G,
  subLineup: CatalogSubFor<G>,
  chipName: string,
  chipGeneration: string,
  releaseDate: string,
  sourceUrl: string,
  specValue: CatalogSpec,
  options: {
    predecessorId?: string | null;
    chipTier?: Device['chip_tier'];
    prices?: Device['pricing']['prices'];
    sources?: Device['sources'];
    discontinuedDate?: string | null;
  } = {},
): CatalogDeviceFor<G> {
  return {
    id,
    name,
    comparison_group: comparisonGroup,
    sub_lineup: subLineup,
    chip_name: chipName,
    chip_generation: chipGeneration,
    chip_tier: options.chipTier ?? 'base',
    model_identifier: name,
    is_binned: false,
    release_date: releaseDate,
    discontinued_date: options.discontinuedDate ?? null,
    predecessor_id: options.predecessorId ?? null,
    sources: options.sources ?? [catalogSource(`${name} - Apple Technical Specifications`, sourceUrl)],
    benchmarks: bench(),
    pricing: { prices: options.prices ?? [] },
    red_flags: [],
    marketing_debunks: [],
    ...specValue,
  } as CatalogDeviceFor<G>; // 분산 유니언 생성은 빌드·CI 시 scripts/validate-data.ts의 DeviceSchema.safeParse로 최종 검증된다.
}
