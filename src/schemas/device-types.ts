import type {
  CatalogSpec,
  ComparisonGroup,
  Device,
  MacDevice,
  Measurement,
  SummaryItem,
} from './device';

export type {
  CatalogSpec,
  ComparisonGroup,
  Device,
  MacDevice,
  Measurement,
  SummaryItem,
};

/** 확인되지 않은 실측값·수치의 공통 표기. */
export const UNMEASURED_LABEL = '미측정';

/** Wi-Fi 7 표기. 스키마와 판정 로직이 같은 값을 사용한다. */
export const WIFI_7 = 'Wi-Fi 7';

export const RED_FLAG_CODES = [
  'BANDWIDTH_NERF',
  'SINGLE_NAND_SLOW_SSD',
  'FANLESS_THROTTLING',
  'CLAMSHELL_DISPLAY_LIMIT',
  'P_CORE_REDUCTION',
  '60HZ_DISPLAY',
  'BINNED_CHIP',
  'TB_PORT_CUT',
  'RAM_TAX_HIGH',
  // 카테고리 확장(2단계)에서 사용하는 코드. Mac 데이터에는 아직 쓰지 않는다.
  'USB2_SPEED',
  'SENSOR_REMOVAL',
  'SLOW_CHARGE',
] as const;

export type RedFlagCode = (typeof RED_FLAG_CODES)[number];

export function isMacDevice(device: Device): device is MacDevice {
  return device.comparison_group === 'macbook'
    || device.comparison_group === 'mac-mini'
    || device.comparison_group === 'mac-studio'
    || device.comparison_group === 'mac-pro'
    || device.comparison_group === 'imac';
}

export function isCatalogDevice(device: Device): device is Extract<Device, { category_label: string }> {
  return 'category_label' in device;
}

export function isMeasured(metric: Measurement): metric is Extract<Measurement, { status: 'measured' }> {
  return metric.status === 'measured';
}

export function formatMetric(metric: Measurement, locale = 'ko-KR'): string {
  if (metric.status === 'measured') return `${metric.value.toLocaleString(locale)} ${metric.unit}`;
  if (metric.status === 'not_applicable') return '해당 없음';
  return UNMEASURED_LABEL;
}
