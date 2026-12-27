import { CHECKED_AT } from './constants';
import type { Measurement } from '../schemas/device';

/** 모델 원본 데이터(groups/)가 공유하는 생성 헬퍼. models.ts에서 분리했다. */
export const APPLE = 'Apple 기술 사양';

export const measured = (value: number, unit: string, sourceName: string, sourceUrl: string): Measurement => ({
  status: 'measured', value, unit, source_name: sourceName, source_url: sourceUrl,
});
export const pending = (unit: string, reason: string): Measurement => ({ status: 'unmeasured', value: null, unit, reason });
export const na = (unit: string, reason: string): Measurement => ({ status: 'not_applicable', value: null, unit, reason });

export const REASON_GB = '동일한 Geekbench 6 버전과 테스트 구성으로 공개된 1차 출처를 아직 확인하지 못했습니다.';
export const REASON_CINEBENCH = 'Cinebench 2024 10분 연속 루프 조건의 공개 측정치를 아직 확인하지 못했습니다.';
export const REASON_SUSTAINED = '초기 피크 대비 10~30분 연속 부하 유지율을 공개한 1차 출처를 아직 확인하지 못했습니다.';
export const REASON_NOISE = '풀로드 최대 팬 소음(dBA)을 동일 조건에서 측정한 1차 출처를 아직 확인하지 못했습니다.';
export const REASON_SSD = '기본 용량 모델의 Blackmagic Disk Speed Test 등 실측 순차 속도를 아직 확인하지 못했습니다.';
export const REASON_LLM = '8B Q4_K_M 등 특정 양자화 모델 기준 초당 토큰 생성 속도의 1차 출처를 아직 확인하지 못했습니다.';
export const REASON_POWER = 'SoC 최대 소비전력을 동일 조건에서 측정한 1차 출처를 아직 확인하지 못했습니다.';
export const REASON_BATTERY = 'Apple의 자체 최대 재생 시간과 별개로, 150~200니트 조건의 독립 실측 배터리 타임을 아직 확인하지 못했습니다.';
export const REASON_NAND = '기본 SSD의 NAND 플래시 칩 개수를 확인할 수 있는 분해/실측 자료를 아직 확인하지 못했습니다.';

export const URL = {
  mbpM5: 'https://support.apple.com/en-us/125405',
  mbpM5Pro: 'https://support.apple.com/en-us/126318',
  mbpM4: 'https://support.apple.com/en-us/121552',
  mbpM4Pro: 'https://support.apple.com/en-us/121553',
  mbaM5: 'https://support.apple.com/en-us/126320',
  mbaM4: 'https://support.apple.com/en-us/122209',
  miniM6: 'https://support.apple.com/en-us/128108',
  miniM4: 'https://support.apple.com/en-us/121555',
  arsM4: 'https://arstechnica.com/apple/2024/10/apples-m4-m4-pro-and-m4-max-compared-to-past-generations-and-to-each-other',
  identifyMbp: 'https://support.apple.com/en-us/108052',
  identifyMba: 'https://support.apple.com/en-us/102869',
  identifyMini: 'https://support.apple.com/en-us/102852',
  identifyImac: 'https://support.apple.com/en-us/108054',
  identifyStudio: 'https://support.apple.com/en-us/102231',
  newsMbpM5: 'https://www.apple.com/newsroom/2025/10/apple-unveils-new-14-inch-macbook-pro-powered-by-the-m5-chip',
  newsMbpM5Pro: 'https://www.apple.com/newsroom/2026/03/apple-introduces-macbook-pro-with-all-new-m5-pro-and-m5-max/',
  newsMbpM4: 'https://www.apple.com/newsroom/2024/10/new-macbook-pro-features-m4-family-of-chips-and-apple-intelligence',
  newsMbaM5: 'https://www.apple.com/newsroom/2026/03/apple-introduces-the-new-macbook-air-with-m5/',
  newsMbaM4: 'https://www.apple.com/newsroom/2025/03/apple-introduces-the-new-macbook-air-with-the-m4-chip-and-a-sky-blue-color',
  newsMiniM6: 'https://www.apple.com/newsroom/2026/08/apple-unveils-a-more-powerful-mac-mini-featuring-the-all-new-m6-and-m5-pro/',
  newsMiniM4: 'https://www.apple.com/newsroom/2024/10/apples-new-mac-mini-is-more-mighty-more-mini-and-built-for-apple-intelligence/',
  newsStudioM5: 'https://www.apple.com/newsroom/2026/08/apple-introduces-new-mac-studio-with-m5-max-and-m5-ultra/',
  newsStudioM4: 'https://www.apple.com/newsroom/2025/03/apple-unveils-new-mac-studio-the-most-powerful-mac-ever',
  newsImacM6: 'https://www.apple.com/newsroom/2026/10/apple-unveils-new-imac-with-m6/',
  newsImacM4: 'https://www.apple.com/newsroom/2024/10/apple-introduces-new-imac-supercharged-by-m4-and-apple-intelligence/',
  everymacMbpM5: 'https://everymac.com/systems/apple/macbook_pro/specs/macbook-pro-m5-10-core-cpu-10-core-gpu-14-2025-specs.html',
  everymacMbaM5: 'https://everymac.com/systems/apple/macbook-air/specs/macbook-air-m5-10-core-cpu-8-core-gpu-13-2026-specs.html',
  everymacMbaM4: 'https://everymac.com/systems/apple/macbook-air/specs/macbook-air-m4-10-core-cpu-8-core-gpu-13-2025-specs.html',
  everymacMiniM4: 'https://everymac.com/systems/apple/mac_mini/specs/mac-mini-m4-10-core-cpu-10-core-gpu-2024-specs.html',
  beetstechMbpM4: 'https://beetstech.com/docs/macbook-pro/macbook-pro-14-m4-pro-or-m4-max-2024',
  beetstechMbpM5: 'https://beetstech.com/docs/macbook-pro/macbook-pro-14-m5-pro-or-m5-max-2026',
  ifixitMiniM4: 'https://www.ifixit.com/Guide/Mac%2Bmini%2B%282024%29%2BFan%2BReplacement/180198',
  studioProd: 'https://www.apple.com/mac-studio/',
  imacProd: 'https://www.apple.com/imac-24/',
  airProd: 'https://www.apple.com/macbook-air/',
  // iPhone
  newsIphone17Pro: 'https://www.apple.com/newsroom/2025/09/apple-unveils-iphone-17-pro-and-iphone-17-pro-max/',
  iphone17ProSpecs: 'https://www.apple.com/iphone-17-pro/specs',
  iphone17Specs: 'https://www.apple.com/iphone-17/specs',
  newsIphone17e: 'https://www.apple.com/newsroom/2026/03/apple-introduces-iphone-17e',
  iphone17eSpecs: 'https://support.apple.com/en-us/126470',
  newsIphone16Pro: 'https://www.apple.com/newsroom/2024/09/apple-debuts-iphone-16-pro-and-iphone-16-pro-max/',
  iphone16ProSpecs: 'https://support.apple.com/en-us/121031',
  iphone16Specs: 'https://www.apple.com/iphone-16/specs',
  iphone16PlusSpecs: 'https://support.apple.com/en-us/121030',
  iphone16eSpecs: 'https://www.apple.com/iphone-16e/specs',
  newsIphone18: 'https://www.apple.com/newsroom/2026/09/apple-debuts-iphone-18-pro-and-iphone-18-pro-max/',
  // iPad
  newsIpadProM5: 'https://www.apple.com/newsroom/2025/10/apple-introduces-the-powerful-new-ipad-pro-with-the-m5-chip',
  ipadProSpecs: 'https://www.apple.com/ipad-pro/specs/',
  newsIpadAirM4: 'https://www.apple.com/newsroom/2026/03/apple-introduces-the-new-ipad-air-powered-by-m4',
  ipadAirSpecs: 'https://www.apple.com/ipad-air/specs/',
  newsIpadAirM3: 'https://www.apple.com/newsroom/2025/03/apple-introduces-ipad-air-with-powerful-m3-chip-and-new-magic-keyboard',
  newsIpadMiniA20: 'https://www.apple.com/newsroom/2026/10/apple-gives-ipad-mini-its-biggest-update-ever/',
  ipadMiniSpecs: 'https://www.apple.com/ipad-mini/specs',
  ipadMiniA17Specs: 'https://support.apple.com/en-us/121456',
  ipadA16Specs: 'https://support.apple.com/en-us/122240',
  ipad10Specs: 'https://support.apple.com/en-us/111840',
  ipadPro129M2Specs: 'https://support.apple.com/en-us/111841',
  ipadPro11M2Specs: 'https://support.apple.com/en-us/111842',
  // Watch
  newsWatchUltra3: 'https://www.apple.com/newsroom/2025/09/introducing-apple-watch-ultra-3/',
  newsWatchSE3: 'https://www.apple.com/newsroom/2025/09/apple-introduces-apple-watch-se-3/',
  watchSpecs: 'https://www.apple.com/watch/',
  // M1 세대
  mbaM1: 'https://support.apple.com/en-us/111883',
  mbpM1: 'https://support.apple.com/en-us/111893',
  mbp14M1: 'https://support.apple.com/en-us/111902',
  mbp16M1: 'https://support.apple.com/en-us/111901',
  mbp16M4: 'https://support.apple.com/en-us/121554',
  mbp16M5: 'https://support.apple.com/en-us/126319',
  mbpSpecs: 'https://www.apple.com/macbook-pro/specs/',
  newsMacPro2023: 'https://www.apple.com/newsroom/2023/06/apple-unveils-new-mac-studio-and-brings-apple-silicon-to-mac-pro/',
  miniM1: 'https://support.apple.com/en-us/111894',
  imacM1: 'https://support.apple.com/en-us/111895',
  studioM1: 'https://support.apple.com/en-us/111900',
  newsMacM1: 'https://www.apple.com/newsroom/2020/11/introducing-the-next-generation-of-mac/',
  newsImacM1: 'https://www.apple.com/newsroom/2021/04/imac-features-all-new-design-in-vibrant-colors-m1-chip-and-45k-retina-display/',
  newsStudioM1: 'https://www.apple.com/newsroom/2022/03/apple-unveils-all-new-mac-studio-and-studio-display/',
  newsM1Ultra: 'https://www.apple.com/newsroom/2022/03/apple-unveils-m1-ultra-the-worlds-most-powerful-chip-for-a-personal-computer/',
  everymacMbpM1: 'https://everymac.com/systems/apple/macbook_pro/specs/macbook-pro-m1-8-core-13-2020-specs.html',
  // M2 세대
  mbaM2: 'https://support.apple.com/en-us/111867',
  mba15M2: 'https://support.apple.com/en-us/111346',
  mbp13M2: 'https://support.apple.com/en-us/111869',
  mbp14M2: 'https://support.apple.com/en-us/111340',
  mbp16M2: 'https://support.apple.com/en-us/111838',
  miniM2: 'https://support.apple.com/en-us/111837',
  studioM2: 'https://support.apple.com/en-us/111835',
  identifyMbpLegacy: 'https://support.apple.com/en-us/HT201300',
  newsMbaM2: 'https://www.apple.com/newsroom/2022/06/apple-unveils-all-new-macbook-air-supercharged-by-the-new-m2-chip',
  newsMba15M2: 'https://www.apple.com/newsroom/2023/06/apple-introduces-the-15-inch-macbook-air',
  newsMbpM2: 'https://www.apple.com/newsroom/2023/01/apple-unveils-macbook-pro-featuring-m2-pro-and-m2-max',
  newsMbp2021: 'https://www.apple.com/newsroom/2021/10/apple-unveils-game-changing-macbook-pro/',
  newsIpadProM2: 'https://www.apple.com/newsroom/2022/10/apple-introduces-next-generation-ipad-pro-supercharged-by-the-m2-chip/',
  newsMiniM2: 'https://www.apple.com/newsroom/2023/01/apple-introduces-new-mac-mini-with-m2-and-m2-pro-more-powerful-capable-and-versatile-than-ever',
  newsM2Ultra: 'https://www.apple.com/newsroom/2023/06/apple-introduces-m2-ultra',
  mbp14M3: 'https://support.apple.com/en-us/117735',
  mbp14M3Pro: 'https://support.apple.com/en-us/117736',
  mbp16M3: 'https://support.apple.com/en-us/117737',
  imacM3: 'https://support.apple.com/en-us/117734',
  mbaM3: 'https://support.apple.com/en-us/118551',
  mba15M3: 'https://support.apple.com/en-us/118552',
  newsMbpM3: 'https://www.apple.com/newsroom/2023/10/apple-unveils-new-macbook-pro-featuring-m3-chips/',
  newsM3: 'https://www.apple.com/newsroom/2023/10/apple-unveils-m3-m3-pro-and-m3-max-the-most-advanced-chips-for-a-personal-computer/',
  newsImacM3: 'https://www.apple.com/newsroom/2023/10/apple-supercharges-24-inch-imac-with-new-m3-chip/',
  newsMbaM3: 'https://www.apple.com/newsroom/2024/03/apple-unveils-the-new-13-and-15-inch-macbook-air-with-the-powerful-m3-chip/',
  // 신규: MacBook Neo · iPhone Air
  macbookNeoSpecs: 'https://www.apple.com/macbook-neo/specs/',
  macbookNeoBuy: 'https://www.apple.com/shop/buy-mac/macbook-neo',
  newsMacbookNeo: 'https://www.apple.com/newsroom/2026/03/say-hello-to-macbook-neo/',
  iphoneAirSpecs: 'https://www.apple.com/iphone-air/specs/',
  iphoneAirBuy: 'https://www.apple.com/shop/buy-iphone/iphone-air',
} as const;

export const source = (label: string, url: string) => ({ label, url, checked_at: CHECKED_AT });

/** Mac 모델 식별자(포트/구성별) 목록 생성. primary 는 대표값(model_identifier)과 일치해야 한다. */
export const modelIds = (
  primary: string,
  config: string,
  sourceUrl: string,
  extra: Array<{ identifier: string; config: string }> = [],
) => [
  { identifier: primary, config, primary: true, source_url: sourceUrl, verified_at: CHECKED_AT },
  ...extra.map((e) => ({ identifier: e.identifier, config: e.config, primary: false, source_url: sourceUrl, verified_at: CHECKED_AT })),
];

export const cpu = (label: string, total: number, superCores: number | null, performance: number, efficiency: number, boost: number | null) => ({
  cpu_cores_label: label,
  cpu_cores_total: total,
  cpu_cores_super: superCores,
  cpu_cores_performance: performance,
  cpu_cores_efficiency: efficiency,
  cpu_boost_clock_ghz: boost,
});

/** 공통 벤치마크(모두 미측정). */
export const bench = () => ({
  geekbench6_single: pending('points', REASON_GB),
  geekbench6_multi: pending('points', REASON_GB),
  geekbench6_metal: pending('points', REASON_GB),
  cinebench_2024_single: pending('points', REASON_CINEBENCH),
  cinebench_2024_multi_10min: pending('points', REASON_CINEBENCH),
});

/** Mac 전용 thermals(벤치마크 제외). */
export const thermal = (hasFan: boolean, fanCount: number | null) => ({
  has_fan: hasFan,
  fan_count: fanCount,
  max_fan_noise_dba: pending('dBA', REASON_NOISE),
  sustained_throttle_retention_pct: pending('%', REASON_SUSTAINED),
  llm_token_gen_tps: pending('tok/s', REASON_LLM),
  soc_max_power_w: pending('W', REASON_POWER),
});

export const storage = (base: number, max: number, userReplaceable: boolean | null = false, storageNote?: string) => ({
  base_ssd_gb: base,
  max_ssd_gb: max,
  base_ssd_nand_count: null,
  base_ssd_nand_note: REASON_NAND,
  ssd_seq_read_mbps: pending('MB/s', REASON_SSD),
  ssd_seq_write_mbps: pending('MB/s', REASON_SSD),
  is_user_replaceable: userReplaceable,
  ...(storageNote
    ? { storage_note: storageNote }
    : userReplaceable === false
      ? { storage_note: 'Apple Silicon MacBook Air/Pro는 SSD NAND가 로직 보드에 납땜되어 사용자 교체가 불가능합니다.' }
      : {}),
});

export const laptopBattery = (wh: number, adapterW: number, fastCharge: boolean | null, url: string, fastChargeNote?: string) => ({
  applicable: true,
  battery_capacity_wh: measured(wh, 'Wh', APPLE, url),
  bundled_adapter_w: measured(adapterW, 'W', APPLE, url),
  fast_charge_supported: fastCharge,
  ...(fastChargeNote ? { fast_charge_note: fastChargeNote } : {}),
  real_battery_wifi_hours: pending('hours', REASON_BATTERY),
});

export const desktopBattery = () => ({
  applicable: false,
  battery_capacity_wh: na('Wh', '데스크톱 모델입니다.'),
  bundled_adapter_w: na('W', '데스크톱 모델입니다.'),
  fast_charge_supported: null,
  real_battery_wifi_hours: na('hours', '데스크톱 모델입니다.'),
});

export const mbpDisplay = {
  panel_type: 'Mini-LED' as const,
  resolution_px: '3024x1964',
  ppi: 254,
  refresh_rate_hz: 120,
  sdr_max_nits: 1000,
  hdr_peak_nits: 1600,
  has_pwm_flicker: null,
  pwm_frequency_hz: null,
  nano_texture_option: { available: true, add_price_usd: null },
};

export const airDisplay = {
  panel_type: 'IPS LCD' as const,
  resolution_px: '2560x1664',
  ppi: 224,
  refresh_rate_hz: 60,
  sdr_max_nits: 500,
  hdr_peak_nits: null,
  has_pwm_flicker: null,
  pwm_frequency_hz: null,
  nano_texture_option: { available: false, add_price_usd: null },
};

export const air15Display = {
  panel_type: 'IPS LCD' as const,
  resolution_px: '2880x1864',
  ppi: 224,
  refresh_rate_hz: 60,
  sdr_max_nits: 500,
  hdr_peak_nits: null,
  has_pwm_flicker: null,
  pwm_frequency_hz: null,
  nano_texture_option: { available: false, add_price_usd: null },
};

export const imacDisplay = {
  panel_type: 'IPS LCD' as const,
  resolution_px: '4480x2520',
  ppi: 218,
  refresh_rate_hz: 60,
  sdr_max_nits: 500,
  hdr_peak_nits: null,
  has_pwm_flicker: null,
  pwm_frequency_hz: null,
  nano_texture_option: { available: true, add_price_usd: 200 },
};

export const m3ProDisplay14 = {
  panel_type: 'Mini-LED' as const,
  resolution_px: '3024x1964',
  ppi: 254,
  refresh_rate_hz: 120,
  sdr_max_nits: 600,
  hdr_peak_nits: 1600,
  has_pwm_flicker: null,
  pwm_frequency_hz: null,
  nano_texture_option: { available: true, add_price_usd: null },
};

export const m3ProDisplay16 = {
  panel_type: 'Mini-LED' as const,
  resolution_px: '3456x2234',
  ppi: 254,
  refresh_rate_hz: 120,
  sdr_max_nits: 600,
  hdr_peak_nits: 1600,
  has_pwm_flicker: null,
  pwm_frequency_hz: null,
  nano_texture_option: { available: true, add_price_usd: null },
};

export const desktopDisplay = {
  panel_type: null,
  resolution_px: null,
  ppi: null,
  refresh_rate_hz: null,
  sdr_max_nits: null,
  hdr_peak_nits: null,
  has_pwm_flicker: null,
  pwm_frequency_hz: null,
  nano_texture_option: { available: false, add_price_usd: null },
};

export const usLaunch = (basePrice: number, sourceUrl: string, priceNote?: string) => ({
  region: 'US' as const,
  currency: 'USD' as const,
  price_type: 'launch_msrp' as const,
  as_of_date: CHECKED_AT,
  base_price: basePrice,
  source_url: sourceUrl,
  cto_note: 'Apple 온라인 스토어의 실제 조합별 추가금을 1차 출처로 확인한 뒤 채웁니다. 단계 계산으로 추정하지 않습니다.',
  ...(priceNote ? { price_note: priceNote } : {}),
});

export const fanlessFlag = (url: string) => ({
  code: 'FANLESS_THROTTLING' as const,
  severity: 'medium' as const,
  label: '팬리스 냉각',
  detail: '팬이 없는 수동 냉각 설계입니다. 장시간 부하에서의 성능 유지율은 아직 독립 실측으로 확인되지 않았습니다.',
  source_url: url,
});

export const sixtyHzFlag = (url: string) => ({
  code: '60HZ_DISPLAY' as const,
  severity: 'medium' as const,
  label: '60Hz 고정 패널',
  detail: '패널 주사율이 60Hz로 고정되어 있으며 ProMotion 120Hz는 지원하지 않습니다.',
  source_url: url,
});

export const binnedFlag = (detail: string, url: string) => ({
  code: 'BINNED_CHIP' as const,
  severity: 'medium' as const,
  label: '컷칩(빈닝) 구성',
  detail,
  source_url: url,
});

export const tbCutFlag = (detail: string, url: string) => ({
  code: 'TB_PORT_CUT' as const,
  severity: 'medium' as const,
  label: 'Thunderbolt 세대 분리',
  detail,
  source_url: url,
});

