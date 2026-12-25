import { formatAsOf, formatMoney, formatStorage, pickPrice, priceTypeLabel } from './compare';
import { isMacDevice, type Device, type MacDevice } from '../schemas/device-types';

export const TIER_LABEL: Record<string, string> = { base: '기본', pro: 'Pro', max: 'Max', ultra: 'Ultra', se: 'SE' };

export const num = (value: number | null | undefined, unit = '') =>
  value == null ? '미확인' : `${value.toLocaleString('ko-KR')}${unit ? ` ${unit}` : ''}`;
export const bool = (value: boolean | null) => value == null ? '미확인' : value ? '지원' : '미지원';
export const text = (value: string | null | undefined) => value ?? '미확인';
export const storageOpts = (m: { storage_options_gb?: number[] }) =>
  m.storage_options_gb ? m.storage_options_gb.map(formatStorage).join(' / ') : '미확인';
export const finishesText = (m: { finishes?: string[] }) => m.finishes ? m.finishes.join(', ') : '미확인';
export const weightText = (m: { weight_g?: number }) => m.weight_g ? `${m.weight_g.toLocaleString('ko-KR')} g` : '미확인';
export const yesNo = (value: boolean) => value ? '예' : '아니오';

const GROUP_PREFIX: Record<string, string> = {
  macbook: 'MacBook ', 'mac-mini': 'Mac mini ', 'mac-studio': 'Mac Studio ',
  imac: 'iMac ', iphone: 'iPhone ', ipad: 'iPad ', watch: 'Apple Watch ', silicon: 'Apple ', vision: 'Apple ',
};
export const shortName = (name: string, group: string) => {
  const prefix = GROUP_PREFIX[group];
  return prefix && name.startsWith(prefix) ? name.slice(prefix.length) : name;
};
export const eyebrowFor = (eyebrow: string, n: number) =>
  `${String(n).padStart(2, '0')} / ${eyebrow.replace(/^\d+\s*\/\s*/, '')}`;

export const monthIndex = (value: string) => {
  const [year, month] = value.split('-').map(Number);
  return year * 12 + (month - 1);
};
const monthIndexOrNull = (value: string | undefined) => value && value !== 'unknown' ? monthIndex(value) : null;
export const knownDate = (value: string) => value === 'unknown' ? '미확인' : value;

/** 그룹별 최신 출시일. statusLabel의 "현행" 판정에 쓴다. */
export function buildNewestReleaseByGroup(models: Device[]): Map<string, string> {
  const newestReleaseByGroup = new Map<string, string>();
  for (const model of models) {
    if (model.release_date === 'unknown') continue;
    const current = newestReleaseByGroup.get(model.comparison_group);
    if (!current || current === 'unknown' || model.release_date > current) newestReleaseByGroup.set(model.comparison_group, model.release_date);
  }
  return newestReleaseByGroup;
}

/** 슬롯 키(그룹·라인업·칩 등급·Mac은 화면 크기). */
export const statusSlotKey = (model: Device): string =>
  isMacDevice(model)
    ? `${model.comparison_group}\0${model.sub_lineup}\0${model.chip_tier}\0${String(model.screen_size_inch)}`
    : `${model.comparison_group}\0${model.sub_lineup}\0${model.chip_tier}`;

/** 슬롯(그룹·라인업·칩 등급·Mac은 화면 크기)별 최신 출시일. statusLabel의 후속 모델 유무 판정에 쓴다. */
export function buildNewestReleaseBySlot(models: Device[]): Map<string, string> {
  const newestReleaseBySlot = new Map<string, string>();
  for (const model of models) {
    if (model.release_date === 'unknown') continue;
    const key = statusSlotKey(model);
    const current = newestReleaseBySlot.get(key);
    if (!current || model.release_date > current) newestReleaseBySlot.set(key, model.release_date);
  }
  return newestReleaseBySlot;
}

/**
 * 단종일이 데이터에 없을 때 "현행"으로 단정하지 않는다.
 * 같은 슬롯(그룹·라인업·칩 등급·Mac은 화면 크기)의 후속 모델이 없고
 * 그룹 최신 출시일과 24개월 이내일 때만 현행으로 표시한다.
 */
export const statusLabel = (
  model: Device,
  allModels: Device[],
  newestReleaseByGroup: Map<string, string>,
  newestReleaseBySlot?: Map<string, string>,
) => {
  if (model.discontinued_date) return model.discontinued_date;
  if (model.release_date === 'unknown') return '단종 여부 미확인';
  const newerInSlot = newestReleaseBySlot
    ? (() => {
        const newestInSlot = newestReleaseBySlot.get(statusSlotKey(model));
        return newestInSlot !== undefined && newestInSlot !== 'unknown' && newestInSlot > model.release_date;
      })()
    : allModels.some((other) => {
        if (other.id === model.id || other.comparison_group !== model.comparison_group) return false;
        if (other.sub_lineup !== model.sub_lineup || other.chip_tier !== model.chip_tier) return false;
        if (other.release_date === 'unknown') return false;
        if (isMacDevice(model)) {
          if (!isMacDevice(other) || other.screen_size_inch !== model.screen_size_inch) return false;
        }
        return other.release_date > model.release_date;
      });
  const newest = newestReleaseByGroup.get(model.comparison_group) ?? model.release_date;
  const recent = (monthIndexOrNull(newest) ?? monthIndex(model.release_date)) - monthIndex(model.release_date) <= 24;
  if (!newerInSlot && recent) return '현행';
  return model.discontinued_date == null && !recent ? '단종 여부 미확인' : '미확인';
};

export const priceLabel = (m: Device) => {
  const price = pickPrice(m);
  if (!price) return '미확인';
  return `${formatMoney(price.base_price, price.currency)} · ${priceTypeLabel(price)} (${price.region} · ${formatAsOf(price.as_of_date)})`;
};

export const chipLabel = (m: Device) => `${m.chip_name} (${TIER_LABEL[m.chip_tier] ?? m.chip_tier})`;
export const displaySummary = (m: MacDevice) =>
  m.screen_size_inch == null ? '데스크톱' : `${m.screen_size_inch}" · ${text(m.display.resolution_px)} · ${num(m.display.refresh_rate_hz, 'Hz')}`;
