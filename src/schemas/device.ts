import { z } from 'zod';
import { RED_FLAG_CODES, WIFI_7 } from './device-types';

export {
  UNMEASURED_LABEL,
  WIFI_7,
  RED_FLAG_CODES,
  isMacDevice,
  isCatalogDevice,
  isMeasured,
  formatMetric,
} from './device-types';
export type { RedFlagCode } from './device-types';

/**
 * HonestFruit 디바이스 스키마.
 *
 * 구조:
 * - 공통 베이스(DeviceBaseSchema) + comparison_group 별 전용 스펙 블록을
 *   Zod discriminated union 으로 결합한다.
 * - comparison_group 은 "비교 가능한 단위"이며, 그 아래 sub_lineup 으로
 *   하위 라인업을 구분한다. (예: macbook > pro / air / neo)
 * - 실측치(벤치마크, SSD 속도, 쓰로틀링 유지율, 실측 배터리 등)는 반드시
 *   MeasurementSchema 래퍼로 저장한다.
 * - 확인되지 않은 값은 number 대신 null 또는 status: "unmeasured" 로 둔다.
 *   0으로 채우지 않는다.
 */

const YearMonthSchema = z.string().regex(/^\d{4}-\d{2}$/, 'YYYY-MM 형식이어야 합니다.');

export const MeasurementSchema = z.discriminatedUnion('status', [
  z.object({
    status: z.literal('measured'),
    value: z.number(),
    unit: z.string().min(1),
    test_config: z.string().min(1).optional(),
    tool_version: z.string().min(1).optional(),
    source_name: z.string().min(1),
    source_url: z.url(),
    measured_at: z.iso.date().optional(),
  }),
  z.object({
    status: z.literal('unmeasured'),
    value: z.null(),
    unit: z.string().min(1),
    reason: z.string().min(1),
  }),
  z.object({
    status: z.literal('not_applicable'),
    value: z.null(),
    unit: z.string().min(1),
    reason: z.string().min(1),
  }),
]);

export const SourceRefSchema = z.object({
  label: z.string().min(1),
  url: z.url(),
  checked_at: z.iso.date(),
});

/**
 * Mac 모델 식별자(포트/구성별) 1건.
 * - primary 가 true 인 항목의 identifier 는 DeviceBase.model_identifier(대표값)와 일치해야 한다.
 * - source_url / verified_at 으로 Apple 공식 식별 페이지 기준 검증 출처·일시를 남긴다.
 */
export const ModelIdentifierEntrySchema = z.object({
  identifier: z.string().regex(/^(?:(Mac|MacBookAir|MacBookPro|Macmini|iMac|MacStudio)\d+,\d+|MacBook Neo)$/, 'Mac 모델 식별자는 Apple 표기(예: Mac17,2 / MacBookAir10,1 / MacBook Neo) 형식이어야 합니다.'),
  /** Apple 표기 기준 구성. 예: "Two ports", "Four ports", "14-inch, M5". */
  config: z.string().min(1),
  /** 대표(primary) 식별자 여부. true 는 1개만 존재해야 한다. */
  primary: z.boolean(),
  source_url: z.url(),
  verified_at: z.iso.date(),
});

/** 모든 카테고리 공통 벤치마크. MeasuredMetric 래퍼를 사용한다. */
const BenchmarksSchema = z.object({
  geekbench6_single: MeasurementSchema,
  geekbench6_multi: MeasurementSchema,
  geekbench6_metal: MeasurementSchema,
  cinebench_2024_single: MeasurementSchema,
  cinebench_2024_multi_10min: MeasurementSchema,
});

/* ── 가격 & CTO ─────────────────────────────────────────────────────────── */

const PriceEntrySchema = z.object({
  region: z.enum(['KR', 'US']),
  currency: z.enum(['KRW', 'USD']),
  price_type: z.enum(['launch_msrp', 'current_msrp', 'edu_msrp']),
  as_of_date: z.iso.date(),
  base_price: z.number().positive(),
  source_url: z.url(),
  /** 저장용량(GB). 미확인 가격 엔트리는 생략한다. */
  capacity_gb: z.number().int().positive().optional(),
  cto_note: z.string().min(1).optional(),
  /** 출시 후 기본 구성·가격이 바뀐 경우. */
  price_note: z.string().min(1).optional(),
});

const PricingSchema = z.object({
  // 공식 가격 출처를 확인하기 전에는 빈 배열을 둔다(0이나 추정가로 채우지 않는다).
  prices: z.array(PriceEntrySchema),
});

/* ── 레드플래그 & 마케팅 대조 ───────────────────────────────────────────── */

const RedFlagSchema = z.object({
  code: z.enum(RED_FLAG_CODES),
  severity: z.enum(['high', 'medium']),
  label: z.string().min(1),
  detail: z.string().min(1),
  source_url: z.url(),
});

const MarketingDebunkSchema = z.object({
  apple_claim: z.string().min(1),
  footnote_reality: z.string().min(1),
  real_n_minus_1_delta: z.string().min(1),
  source_url: z.url(),
});

/* ── Mac 공통 스펙 (macbook / mac-mini / mac-studio / imac) ─────────────── */

const SocSchema = z.object({
  process_node_nm: z.number().positive().nullable(),
  process_node_label: z.string().min(1).nullable(),
  transistor_count_billion: z.number().positive().nullable(),
  /** Apple 표기 그대로의 코어 구성. 예: "4 super + 6 efficiency" */
  cpu_cores_label: z.string().min(1),
  cpu_cores_total: z.number().int().positive(),
  /** Apple이 2026년부터 부르는 "super core". M4 이하에서는 null. */
  cpu_cores_super: z.number().int().nonnegative().nullable(),
  /** Apple 표기상 "performance core" 수. */
  cpu_cores_performance: z.number().int().nonnegative(),
  /** Apple 표기상 "efficiency core" 수. 2026 M5 Pro/Max는 0. */
  cpu_cores_efficiency: z.number().int().nonnegative(),
  cpu_boost_clock_ghz: z.number().positive().nullable(),
  gpu_cores: z.number().int().positive(),
  hardware_ray_tracing: z.boolean(),
  dynamic_caching: z.boolean().nullable(),
  npu_cores: z.number().int().positive().nullable(),
  npu_tops: z.number().positive().nullable(),
  /** Apple이 "Dual 16-core Neural Engine"처럼 코어 구성을 따로 표기한 경우. */
  npu_note: z.string().min(1).optional(),
  video_encode_engines: z.number().int().nonnegative(),
  prores_engines: z.number().int().nonnegative(),
  av1_hardware_decode: z.boolean(),
});

const MemorySchema = z.object({
  memory_type: z.string().min(1).nullable(),
  memory_bandwidth_gbps: z.number().positive().nullable(),
  base_ram_gb: z.number().int().positive(),
  max_ram_gb: z.number().int().positive(),
  available_ram_options_gb: z.array(z.number().int().positive()).min(1),
  /** 상위 칩 구성이 있어야 선택 가능한 RAM 등, 수치만으로 오해하기 쉬운 조건. */
  memory_note: z.string().min(1).optional(),
  /** macOS가 GPU/VRAM 용도로 기본 할당하는 비율. Apple이 공식 수치를 문서화하지 않아 null. */
  max_wired_vram_pct: z.number().min(0).max(100).nullable(),
});

const StorageSchema = z.object({
  base_ssd_gb: z.number().int().positive(),
  max_ssd_gb: z.number().int().positive(),
  base_ssd_nand_count: z.number().int().positive().nullable(),
  base_ssd_nand_note: z.string().min(1).optional(),
  ssd_seq_read_mbps: MeasurementSchema,
  ssd_seq_write_mbps: MeasurementSchema,
  /** 분해 자료로 확인되지 않은 모델은 null. false로 단정하지 않는다. */
  is_user_replaceable: z.boolean().nullable(),
  /** 교체 가능 여부·방식 등 수치로 표현되지 않는 조건. */
  storage_note: z.string().min(1).optional(),
});

/** Mac 전용 thermals. (벤치마크는 공통 benchmarks 로 분리) */
const MacThermalsSchema = z.object({
  has_fan: z.boolean(),
  /** 분해/1차 자료로 확인되지 않은 모델은 null. 0으로 채우지 않는다. */
  fan_count: z.number().int().nonnegative().nullable(),
  max_fan_noise_dba: MeasurementSchema,
  sustained_throttle_retention_pct: MeasurementSchema,
  llm_token_gen_tps: MeasurementSchema,
  soc_max_power_w: MeasurementSchema,
});

const DisplaySchema = z.object({
  panel_type: z.enum(['IPS LCD', 'Mini-LED', 'OLED']).nullable(),
  resolution_px: z.string().regex(/^\d+x\d+$/).nullable(),
  ppi: z.number().int().positive().nullable(),
  refresh_rate_hz: z.number().int().positive().nullable(),
  sdr_max_nits: z.number().positive().nullable(),
  hdr_peak_nits: z.number().positive().nullable(),
  has_pwm_flicker: z.boolean().nullable(),
  pwm_frequency_hz: z.number().positive().nullable(),
  nano_texture_option: z.object({
    available: z.boolean(),
    add_price_usd: z.number().nonnegative().nullable(),
  }),
});

const PortsSchema = z.object({
  max_external_displays: z.number().int().nonnegative().nullable(),
  clamshell_required_for_max_displays: z.boolean().nullable(),
  thunderbolt_version: z.enum(['TB3', 'TB4', 'TB5']).nullable(),
  thunderbolt_port_count: z.number().int().nonnegative(),
  hdmi_version: z.enum(['2.0', '2.1']).nullable(),
  has_sdxc_slot: z.boolean(),
  has_magsafe: z.boolean(),
  ethernet_spec: z.string().min(1).nullable(),
  wifi_version: z.enum(['Wi-Fi 6', 'Wi-Fi 6E', WIFI_7]).nullable(),
  bluetooth_version: z.string().min(1).nullable(),
});

const BatterySchema = z.object({
  applicable: z.boolean(),
  battery_capacity_wh: MeasurementSchema,
  bundled_adapter_w: MeasurementSchema,
  fast_charge_supported: z.boolean().nullable(),
  /** 동봉 어댑터로는 고속 충전이 안 되는 경우 등. */
  fast_charge_note: z.string().min(1).optional(),
  real_battery_wifi_hours: MeasurementSchema,
});

const MacSpecSchema = z.object({
  screen_size_inch: z.number().positive().nullable(),
  /** 공식 사양의 마감(Finish) 목록. 미확인 모델은 생략한다. */
  finishes: z.array(z.string().min(1)).min(1).optional(),
  /** 공식 사양 표기 무게(그램). kg 표기는 kg×1000으로 환산한 표시값이다. */
  weight_g: z.number().int().positive().optional(),
  /** 공식 사양 표기 크기(높이 × 너비 × 깊이, 페이지 표기 단위 그대로). */
  dimensions: z.string().min(1).optional(),
  /** 포트/구성별 식별자 목록. primary 항목은 model_identifier(대표값)와 일치해야 한다. */
  model_identifiers: z.array(ModelIdentifierEntrySchema).min(1),
  soc: SocSchema,
  memory: MemorySchema,
  storage: StorageSchema,
  thermals: MacThermalsSchema,
  display: DisplaySchema,
  ports: PortsSchema,
  battery: BatterySchema,
});

/* ── iPhone 전용 스펙 ───────────────────────────────────────────────────── */

const IphoneSpecSchema = z.object({
  screen_size_inch: z.number().positive(),
  ram_gb: z.number().int().positive(),
  /** 공식 사양에 명시된 저장용량 옵션(GB). 미확인 모델은 생략한다. */
  storage_options_gb: z.array(z.number().int().positive()).min(1).optional(),
  /** USB-C 전송 속도 급나누기. Lightning 모델은 null. */
  usb_c_speed: z.enum(['USB 2.0 (480Mbps)', 'USB 3 (10Gbps)']).nullable(),
  refresh_rate_hz: z.number().int().positive(),
  /** 망원 카메라 유무 및 광학 줌 배율. */
  telephoto: z.object({
    available: z.boolean(),
    optical_zoom_x: z.number().positive().nullable(),
  }),
  /** 저장용량별 ProRes 녹화 제한 등. */
  prores_recording: z.string().min(1),
  /** 공식 사양의 마감(Finish) 목록. 미확인 모델은 생략한다. */
  finishes: z.array(z.string().min(1)).min(1).optional(),
  /** 공식 사양 표기 무게(그램). */
  weight_g: z.number().int().positive().optional(),
  /** 공식 사양 표기 크기(높이 × 너비 × 깊이, mm). */
  dimensions: z.string().min(1).optional(),
  /** 공식 방수 등급 표기. 예: "IP68 (6m, 30분)". */
  water_resistance: z.string().min(1).optional(),
  battery_capacity_mah: MeasurementSchema,
  real_battery_hours: MeasurementSchema,
  /** 모뎀: Apple C시리즈 vs Qualcomm. */
  modem: z.string().min(1),
});

/* ── iPad 전용 스펙 ─────────────────────────────────────────────────────── */

const IpadSpecSchema = z.object({
  screen_size_inch: z.number().positive(),
  ram_gb: z.number().int().positive(),
  /** 공식 사양에 명시된 저장용량 옵션(GB). 미확인 모델은 생략한다. */
  storage_options_gb: z.array(z.number().int().positive()).min(1).optional(),
  /** 용량별 CPU 컷칩 여부. 예: "256/512GB 9코어 vs 1TB+ 10코어" */
  cpu_binning: z.string().min(1),
  panel_type: z.enum(['IPS LCD', 'Mini-LED', 'OLED']),
  refresh_rate_hz: z.number().int().positive(),
  sdr_max_nits: z.number().positive(),
  /** Thunderbolt vs 일반 USB-C vs Lightning 급나누기. */
  connector: z.enum(['Thunderbolt / USB4', 'USB-C (USB 3)', 'USB-C (USB 2.0)', 'Lightning']),
  biometric: z.enum(['Face ID', 'Touch ID']),
  apple_pencil: z.string().min(1),
  /** 공식 사양의 마감(Finish) 목록. 미확인 모델은 생략한다. */
  finishes: z.array(z.string().min(1)).min(1).optional(),
  /** 공식 사양 표기 무게(그램). */
  weight_g: z.number().int().positive().optional(),
  /** 공식 사양 표기 크기(높이 × 너비 × 깊이, mm). */
  dimensions: z.string().min(1).optional(),
});

/* ── Apple Watch 전용 스펙 ──────────────────────────────────────────────── */

const WatchSpecSchema = z.object({
  /** 실제 아키텍처 세대(SiP) 재탕 여부를 담은 칩 이름. */
  sip_chip: z.string().min(1),
  case_materials: z.array(z.string().min(1)).min(1),
  case_sizes_mm: z.array(z.number().positive()).min(1),
  ltpO_refresh_hz: z.number().int().positive(),
  max_brightness_nits: z.number().positive(),
  fast_charge_supported: z.boolean(),
  real_battery_hours: MeasurementSchema,
  /** 혈중산소/수온/수심 등 센서 삭감 여부. */
  sensor_cuts: z.array(z.string().min(1)),
});

/* ── 공통 베이스 ────────────────────────────────────────────────────────── */

/** 모델별 "핵심 요약" 항목. label+value 는 공식 사양 사실만. */
export const SummaryItemSchema = z.object({
  label: z.string().min(1),
  value: z.string().min(1),
});
export type SummaryItem = z.infer<typeof SummaryItemSchema>;

/* ── 신규 라인업(오디오·디스플레이·TV·홈·Vision·AirTag·액세서리·실리콘) ── */

/**
 * 기존 Mac/iPhone/iPad/Watch 와 구조가 다른 제품군용 공통 스펙.
 * 확인된 공식 수치만 채우고, 불확실한 항목은 null로 남긴다.
 */
export const CatalogSpecSchema = z.object({
  category_label: z.string().min(1),
  chip: z.string().nullable(),
  connectivity: z.string().nullable(),
  audio: z.string().nullable(),
  display: z.string().nullable(),
  resolution: z.string().nullable(),
  brightness_nits: z.number().positive().nullable(),
  refresh_hz: z.number().positive().nullable(),
  battery_hours: z.number().positive().nullable(),
  weight_g: z.number().positive().nullable(),
  memory_bandwidth_gbps: z.number().positive().nullable(),
  ports: z.string().nullable(),
  water_resistance: z.string().nullable(),
  compatibility: z.string().nullable(),
  facts: z.array(SummaryItemSchema).min(5).max(8),
});
export type CatalogSpec = z.infer<typeof CatalogSpecSchema>;

const DeviceBaseSchema = z.object({
  id: z.string().regex(/^[a-z0-9-]+$/),
  name: z.string().min(1),
  /** Apple 내부 모델 식별자. 예: "Mac17,2". */
  model_identifier: z.string().min(1),
  /** 표시용 칩 이름. 예: "M5 Pro", "A20 Pro", "S11". */
  chip_name: z.string().min(1),
  /** 세대. 예: M5, A20, S11. */
  chip_generation: z.string().regex(/^(M\d+|A\d+|S\d+|H\d+|C\d+[A-Z]?|N\d+|U\d+|W\d+|UNKNOWN)$/, 'M/A/S/H/C/N/U/W + 숫자 또는 UNKNOWN 형식이어야 합니다.'),
  chip_tier: z.enum(['base', 'pro', 'max', 'ultra', 'se']),
  is_binned: z.boolean(),
  /** YYYY-MM。発売日の 1 次確認ができない場合は 'unknown'（推測で埋めない）。 */
  release_date: z.union([YearMonthSchema, z.literal('unknown')]),
  discontinued_date: YearMonthSchema.nullable(),
  /** 같은 comparison_group 안의 직전 세대(N-1) 모델 id. */
  predecessor_id: z.string().nullable(),
  sources: z.array(SourceRefSchema).min(1),
  benchmarks: BenchmarksSchema,
  pricing: PricingSchema,
  red_flags: z.array(RedFlagSchema),
  marketing_debunks: z.array(MarketingDebunkSchema),
  /** 사용자 관심 스펙 요약(모델별 큐레이션, 5~8개). */
  summary: z.array(SummaryItemSchema).max(8).optional(),
});

/* ── Discriminated Union: comparison_group 별 전용 스펙 ─────────────────── */

export const DeviceSchema = z.discriminatedUnion('comparison_group', [
  DeviceBaseSchema.extend({
    comparison_group: z.literal('macbook'),
    sub_lineup: z.enum(['pro', 'air', 'neo']),
    ...MacSpecSchema.shape,
  }),
  DeviceBaseSchema.extend({
    comparison_group: z.literal('mac-mini'),
    sub_lineup: z.literal('mini'),
    ...MacSpecSchema.shape,
  }),
  DeviceBaseSchema.extend({
    comparison_group: z.literal('mac-studio'),
    sub_lineup: z.literal('studio'),
    ...MacSpecSchema.shape,
  }),
  DeviceBaseSchema.extend({
    comparison_group: z.literal('mac-pro'),
    sub_lineup: z.literal('pro'),
    ...MacSpecSchema.shape,
  }),
  DeviceBaseSchema.extend({
    comparison_group: z.literal('imac'),
    sub_lineup: z.literal('imac'),
    ...MacSpecSchema.shape,
  }),
  DeviceBaseSchema.extend({
    comparison_group: z.literal('iphone'),
    sub_lineup: z.enum(['pro', 'air', 'base', 'e', 'duo']),
    ...IphoneSpecSchema.shape,
  }),
  DeviceBaseSchema.extend({
    comparison_group: z.literal('ipad'),
    sub_lineup: z.enum(['pro', 'air', 'mini', 'base']),
    ...IpadSpecSchema.shape,
  }),
  DeviceBaseSchema.extend({
    comparison_group: z.literal('watch'),
    sub_lineup: z.enum(['ultra', 'series', 'se']),
    ...WatchSpecSchema.shape,
  }),
  DeviceBaseSchema.extend({
    comparison_group: z.literal('airpods'),
    sub_lineup: z.enum(['pro', 'base', 'max']),
    ...CatalogSpecSchema.shape,
  }),
  DeviceBaseSchema.extend({
    comparison_group: z.literal('display'),
    sub_lineup: z.enum(['pro', 'studio']),
    ...CatalogSpecSchema.shape,
  }),
  DeviceBaseSchema.extend({
    comparison_group: z.literal('tv'),
    sub_lineup: z.enum(['4k', 'hd']),
    ...CatalogSpecSchema.shape,
  }),
  DeviceBaseSchema.extend({
    comparison_group: z.literal('home'),
    sub_lineup: z.enum(['full', 'mini']),
    ...CatalogSpecSchema.shape,
  }),
  DeviceBaseSchema.extend({
    comparison_group: z.literal('vision'),
    // Vision Air는 공식 제품으로 확인되지 않아(비교·제품·뉴스룸·지원 페이지 부재) 서브라인업을 제거했다.
    sub_lineup: z.literal('pro'),
    ...CatalogSpecSchema.shape,
  }),
  DeviceBaseSchema.extend({
    comparison_group: z.literal('airtag'),
    sub_lineup: z.literal('base'),
    ...CatalogSpecSchema.shape,
  }),
  DeviceBaseSchema.extend({
    comparison_group: z.literal('accessories'),
    sub_lineup: z.enum(['keyboard', 'trackpad', 'mouse']),
    ...CatalogSpecSchema.shape,
  }),
  DeviceBaseSchema.extend({
    comparison_group: z.literal('silicon'),
    sub_lineup: z.enum(['m', 'a', 's', 'wireless']),
    ...CatalogSpecSchema.shape,
  }),
]);

export type Measurement = z.infer<typeof MeasurementSchema>;
export type Device = z.infer<typeof DeviceSchema>;
export type ComparisonGroup = Device['comparison_group'];

/** Mac 계열 4개 그룹의 union. */
export type MacDevice = Extract<
  Device,
  { comparison_group: 'macbook' | 'mac-mini' | 'mac-studio' | 'mac-pro' | 'imac' }
>;