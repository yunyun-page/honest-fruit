import { CHECKED_AT } from './constants';
import type { CatalogSpec, Device, SummaryItem } from '../schemas/device';

/* ── 신규 라인업(기존 Mac·iPhone·iPad·Watch 외) 공통 스펙 데이터 ──────────── */

const UNMEASURED_REASON = 'Apple 공식 기술 사양 또는 1차 실측 출처에서 값이 확인되지 않았습니다.';
const pending = (unit: string) => ({ status: 'unmeasured' as const, value: null, unit, reason: UNMEASURED_REASON });

const bench = () => ({
  geekbench6_single: pending('points'),
  geekbench6_multi: pending('points'),
  geekbench6_metal: pending('points'),
  cinebench_2024_single: pending('points'),
  cinebench_2024_multi_10min: pending('points'),
});

const source = (label: string, url: string) => ({ label, url, checked_at: CHECKED_AT });

const price = (basePrice: number, sourceUrl: string, priceType: 'launch_msrp' | 'current_msrp' = 'launch_msrp') => ({
  region: 'US' as const, currency: 'USD' as const, price_type: priceType, as_of_date: CHECKED_AT,
  base_price: basePrice, source_url: sourceUrl,
});

function facts(rows: [string, string][]): SummaryItem[] {
  // 확인한 사실만 남긴다. 5개 미만이면 데이터 검증에서 실패하게 하고, 패딩으로 채우지 않는다.
  return rows.map(([label, value]) => ({ label, value })).filter((i) => i.label.trim() && i.value.trim()).slice(0, 8);
}

function spec(categoryLabel: string, rows: [string, string][], fields: Partial<CatalogSpec> = {}): CatalogSpec {
  return {
    category_label: categoryLabel,
    chip: null, connectivity: null, audio: null, display: null, resolution: null,
    brightness_nits: null, refresh_hz: null, battery_hours: null, weight_g: null,
    memory_bandwidth_gbps: null, ports: null, water_resistance: null, compatibility: null,
    ...fields,
    facts: facts(rows),
  };
}

type CatalogGroup = Extract<Device['comparison_group'],
  'airpods' | 'display' | 'tv' | 'home' | 'vision' | 'airtag' | 'accessories' | 'silicon'>;

/** 그룹별 Device 타입과 그 서브라인업 리터럴. 호출부가 잘못된 서브라인업을 넘기면 컴파일 오류가 된다. */
type CatalogDeviceFor<G extends CatalogGroup> = Extract<Device, { comparison_group: G }>;
type CatalogSubFor<G extends CatalogGroup> = CatalogDeviceFor<G>['sub_lineup'];

function device<G extends CatalogGroup>(
  id: string,
  name: string,
  comparisonGroup: G,
  subLineup: CatalogSubFor<G>,
  chipName: string,
  chipGeneration: string,
  releaseDate: string,
  sourceUrl: string,
  catalogSpec: CatalogSpec,
  options: {
    predecessorId?: string | null;
    chipTier?: Device['chip_tier'];
    prices?: Device['pricing']['prices'];
    sources?: Device['sources'];
  } = {},
): CatalogDeviceFor<G> {
  return {
    id, name, comparison_group: comparisonGroup, sub_lineup: subLineup,
    chip_name: chipName, chip_generation: chipGeneration, chip_tier: options.chipTier ?? 'base',
    model_identifier: name, is_binned: false, release_date: releaseDate, discontinued_date: null,
    predecessor_id: options.predecessorId ?? null,
    sources: options.sources ?? [source(`${name} - Apple Technical Specifications`, sourceUrl)],
    benchmarks: bench(), pricing: { prices: options.prices ?? [] }, red_flags: [], marketing_debunks: [],
    ...catalogSpec,
  } as CatalogDeviceFor<G>; // 분산 유니언 생성은 빌드·CI 시 scripts/validate-data.ts의 DeviceSchema.safeParse로 최종 검증된다.
}

export const catalogModels: Device[] = [];

/* ── AirPods ─────────────────────────────────────────────────────────────── */
const AIRPODS_COMPARE = 'https://www.apple.com/airpods/compare/';

function addAirPods(
  id: string, name: string, subLineup: CatalogSubFor<'airpods'>, chipName: string, chipGeneration: string, releaseDate: string,
  predecessorId: string | null, sourceUrl: string, rows: [string, string][], fields: Partial<CatalogSpec> = {},
  chipTier: Device['chip_tier'] = 'base', priceUsd?: number, priceSourceUrl?: string,
) {
  catalogModels.push(device(id, name, 'airpods', subLineup, chipName, chipGeneration, releaseDate, sourceUrl,
    spec('AirPods', rows, fields), { predecessorId, chipTier, prices: priceUsd ? [price(priceUsd, priceSourceUrl ?? sourceUrl)] : [] }));
}

addAirPods('airpods-1st-gen', 'AirPods (1st generation)', 'base', 'Apple W1', 'W1', '2016-12', null, 'https://www.apple.com/newsroom/2016/09/apple-reinvents-the-wireless-headphones-with-airpods/', [
  ['칩', 'Apple W1'], ['드라이버', 'Apple 설계 다이내믹 드라이버'], ['배터리', '이어폰 최대 5시간 · 케이스 포함 24시간+'],
  ['무게', '이어폰 개당 4g'], ['케이스', 'Lightning 충전'], ['호환', 'Apple 기기'],
], { chip: 'Apple W1', connectivity: 'Bluetooth', audio: '다이내믹 드라이버', battery_hours: 5, weight_g: 4, ports: 'Lightning', compatibility: 'Apple 기기' });
addAirPods('airpods-2nd-gen', 'AirPods (2nd generation)', 'base', 'Apple H1', 'H1', '2019-03', 'airpods-1st-gen', AIRPODS_COMPARE, [
  ['칩', 'Apple H1'], ['배터리', '이어폰 최대 5시간 · 케이스 포함 24시간+'], ['무게', '이어폰 개당 4g'],
  ['센서', '가속도 센서'], ['케이스', 'Wireless Charging Case 선택'], ['Bluetooth', 'Bluetooth 5.0'],
], { chip: 'Apple H1', connectivity: 'Bluetooth 5.0', audio: '다이내믹 드라이버', battery_hours: 5, weight_g: 4, ports: 'USB-C · Qi', compatibility: 'Apple 기기' });
addAirPods('airpods-3rd-gen', 'AirPods (3rd generation)', 'base', 'Apple H1', 'H1', '2021-10', 'airpods-2nd-gen', AIRPODS_COMPARE, [
  ['칩', 'Apple H1'], ['센서', 'Force sensor'], ['배터리', '이어폰 최대 6시간 · 케이스 포함 30시간'],
  ['내구성', 'IPX4'], ['무게', '이어폰 개당 4.28g'], ['드라이버', '재설계된 스피커 시스템'],
], { chip: 'Apple H1', connectivity: 'Bluetooth 5.0', audio: 'Spatial Audio', battery_hours: 6, weight_g: 4.28, water_resistance: 'IPX4', ports: 'USB-C · MagSafe', compatibility: 'Apple 기기' });
addAirPods('airpods-4', 'AirPods 4', 'base', 'Apple H2', 'H2', '2024-09', 'airpods-3rd-gen', 'https://www.apple.com/airpods-4/specs/', [
  ['칩', 'H2'], ['드라이버', 'Custom high-excursion Apple driver'], ['배터리', '이어폰 최대 4시간 · 케이스 포함 20시간'],
  ['내구성', 'IP57'], ['무게', '이어폰 개당 4.3g'], ['오디오', 'Adaptive EQ · Spatial Audio'], ['케이스', 'USB-C Charging Case'],
], { chip: 'Apple H2', connectivity: 'Bluetooth 5.3', audio: 'Adaptive EQ · Personalized Spatial Audio', battery_hours: 4, weight_g: 4.3, water_resistance: 'IP57', ports: 'USB-C', compatibility: 'Apple 기기' }, 'base', 129, 'https://www.apple.com/newsroom/2024/09/apple-introduces-airpods-4-and-a-hearing-health-experience-with-airpods-pro-2/');
addAirPods('airpods-4-anc', 'AirPods 4 with Active Noise Cancellation', 'base', 'Apple H2', 'H2', '2024-09', 'airpods-4', 'https://www.apple.com/airpods-4/specs/', [
  ['칩', 'H2'], ['노이즈 캔슬링', 'Active Noise Cancellation'], ['투명도', 'Transparency'], ['배터리', '이어폰 최대 4.5시간(ANC) · 케이스 포함 22시간'],
  ['내구성', 'IP57'], ['오디오', 'Adaptive Audio · Voice Isolation'], ['케이스', 'USB-C Charging Case'],
], { chip: 'Apple H2', connectivity: 'Bluetooth 5.3', audio: 'ANC · Adaptive Audio · Transparency', battery_hours: 4.5, weight_g: 4.3, water_resistance: 'IP57', ports: 'USB-C', compatibility: 'Apple 기기' }, 'base', 179, 'https://www.apple.com/newsroom/2024/09/apple-introduces-airpods-4-and-a-hearing-health-experience-with-airpods-pro-2/');
addAirPods('airpods-5', 'AirPods 5', 'base', 'Apple H2', 'H2', '2026-09', 'airpods-4-anc', 'https://www.apple.com/newsroom/2026/09/apple-introduces-airpods-5-with-best-in-class-open-ear-active-noise-cancellation/', [
  ['칩', 'H2'], ['노이즈 캔슬링', 'open-ear Active Noise Cancellation'], ['오디오', 'Custom high-excursion Apple driver · Vent system'], ['배터리', '이어폰 최대 4시간(ANC) · 케이스 포함 20시간'],
  ['내구성', 'IP57'], ['무게', '이어폰 개당 4.3g'], ['케이스', 'USB-C · Wireless Charging Case'], ['요금', '싱글 $129 · 무선 케이스 $149'],
], { chip: 'Apple H2', connectivity: 'Bluetooth 5.3', audio: 'Adaptive Audio · Transparency · Conversation Awareness · Live Translation', battery_hours: 4, weight_g: 4.3, water_resistance: 'IP57', ports: 'USB-C · Qi', compatibility: 'Apple 기기' }, 'base', 129);
addAirPods('airpods-pro-1', 'AirPods Pro', 'pro', 'Apple H1', 'H1', '2019-10', null, 'https://www.apple.com/newsroom/2019/10/apple-reveals-new-airpods-pro-available-october-30/', [
  ['칩', 'Apple H1'], ['노이즈 캔슬링', 'Active Noise Cancellation'], ['투명도', 'Transparency mode'], ['배터리', '이어폰 최대 4.5시간(ANC) · 케이스 포함 24시간+'],
  ['내구성', 'IPX4'], ['무게', '이어폰 개당 5.4g'], ['오디오', 'Adaptive EQ'], ['케이스', 'MagSafe 무선 충전 케이스'],
], { chip: 'Apple H1', connectivity: 'Bluetooth 5.0', audio: 'Adaptive EQ', battery_hours: 4.5, weight_g: 5.4, water_resistance: 'IPX4', ports: 'Lightning · Qi', compatibility: 'Apple 기기' }, 'pro', 249);
addAirPods('airpods-pro-2', 'AirPods Pro (2nd generation)', 'pro', 'Apple H2', 'H2', '2022-09', 'airpods-pro-1', 'https://www.apple.com/newsroom/2022/09/apple-announces-the-next-generation-of-airpods-pro/', [
  ['칩', 'Apple H2'], ['노이즈 캔슬링', 'Active Noise Cancellation · Adaptive Transparency'], ['센서', 'Force · accelerometer · speech accelerometer · optical'],
  ['배터리', '이어폰 최대 4.5시간(ANC) · 케이스 포함 24시간'], ['내구성', 'IP54'], ['오디오', 'Personalized Spatial Audio'], ['케이스', 'MagSafe · USB-C'],
], { chip: 'Apple H2', connectivity: 'Bluetooth 5.3', audio: 'Conversation Awareness · Personalized Volume', battery_hours: 4.5, weight_g: 5.3, water_resistance: 'IP54', ports: 'USB-C · MagSafe', compatibility: 'Apple 기기' }, 'pro', 249, 'https://www.apple.com/newsroom/2024/09/apple-introduces-airpods-4-and-a-hearing-health-experience-with-airpods-pro-2/');
addAirPods('airpods-pro-3', 'AirPods Pro 3', 'pro', 'Apple H2', 'H2', '2025-09', 'airpods-pro-2', 'https://www.apple.com/newsroom/2025/09/introducing-airpods-pro-3-the-ultimate-audio-experience/', [
  ['칩', 'Apple H2'], ['노이즈 캔슬링', 'ANC · Adaptive Audio · Transparency'], ['센서', 'heart rate · inward mic · accelerometer · speech accelerometer · skin detect'],
  ['배터리', '이어폰 최대 8시간(ANC) · 케이스 포함 24시간'], ['내구성', 'IP57'], ['오디오', 'Personalized Spatial Audio · Live Translation'], ['케이스', 'MagSafe Charging Case (USB-C)'],
], { chip: 'Apple H2', connectivity: 'Bluetooth 5.3', audio: 'Adaptive Audio · Conversation Awareness · Voice Isolation', battery_hours: 8, water_resistance: 'IP57', ports: 'USB-C · MagSafe', compatibility: 'Apple 기기' }, 'pro', 249);
addAirPods('airpods-max-1', 'AirPods Max', 'max', 'Apple H1', 'H1', '2020-12', null, 'https://www.apple.com/newsroom/2020/12/apple-introduces-airpods-max-the-magic-of-airpods-in-a-stunning-over-ear-design/', [
  ['칩', 'Apple H1 (each ear cup)'], ['배터리', '최대 20시간 청취'], ['무게', '386.2g'], ['오디오', 'Spatial Audio · Adaptive EQ'],
  ['마이크', '9개'], ['센서', 'Digital Crown · optical · position · case-detect'], ['충전', 'USB-C · Smart Case 보관'], ['USB-C', '최신 세대'],
], { chip: 'Apple H1 (each ear cup)', connectivity: 'Bluetooth 5.0 · USB-C', audio: 'Personalized Spatial Audio · Transparency', battery_hours: 20, weight_g: 386.2, ports: 'USB-C', compatibility: 'Apple 기기' }, 'max', 549);
addAirPods('airpods-max-2', 'AirPods Max 2', 'max', 'Apple H2', 'H2', '2026-03', 'airpods-max-1', 'https://www.apple.com/newsroom/2026/03/apple-introduces-airpods-max-2-powered-by-h2/', [
  ['칩', 'Apple H2 (each ear cup)'], ['배터리', '최대 20시간 청취'], ['무게', '386.2g'], ['오디오', 'Adaptive Audio · Transparency · Spatial Audio'],
  ['노이즈 캔슬링', 'ANC 향상'], ['충전', '5분 충전 → 약 1.5시간'], ['마이크', '9개'], ['Lossless', 'USB-C Lossless + ultra-low latency'],
], { chip: 'Apple H2 (each ear cup)', connectivity: 'Bluetooth 5.3', audio: 'Personalized Spatial Audio · Live Translation', battery_hours: 20, weight_g: 386.2, ports: 'USB-C', compatibility: 'Apple 기기' }, 'max', 549);

/* ── Display ─────────────────────────────────────────────────────────────── */
catalogModels.push(device('studio-display-2026', 'Studio Display', 'display', 'studio', '해당 없음', 'UNKNOWN', '2026-03', 'https://www.apple.com/studio-display/specs/', spec('Display', [
  ['패널', '27" 5K Retina'], ['해상도', '5120×2880 (218 ppi)'], ['밝기', '600 nits'], ['주사율', '60Hz'], ['포트', 'Thunderbolt 5 ×2 + USB-C ×2'],
  ['카메라', 'Center Stage 1080p FaceTime HD'], ['마이크', '3-mic + speaker'], ['가격', '스탠드 포함 $1,599'],
], { display: '27" 5K Retina', resolution: '5120×2880', brightness_nits: 600, refresh_hz: 60, ports: 'Thunderbolt 5 · USB-C · 96W', compatibility: 'Mac (Thunderbolt 3 이상)' }), {
  sources: [source('Apple Studio Display Tech Specs', 'https://www.apple.com/studio-display/specs/'), source('Apple Newsroom Studio Display 2026', 'https://www.apple.com/newsroom/2026/03/apple-unveils-new-studio-display-and-all-new-studio-display-xdr/')],
  prices: [price(1599, 'https://www.apple.com/newsroom/2026/03/apple-unveils-new-studio-display-and-all-new-studio-display-xdr/')],
}));
catalogModels.push(device('studio-display-xdr-2026', 'Studio Display XDR', 'display', 'pro', '해당 없음', 'UNKNOWN', '2026-03', 'https://www.apple.com/studio-display-xdr/specs/', spec('Display', [
  ['패널', '27" 5K Retina XDR'], ['해상도', '5120×2880 (218 ppi)'], ['밝기', 'SDR 1000 nits · HDR 2000 nits'], ['주사율', '120Hz · Adaptive Sync'],
  ['포트', 'Thunderbolt 5 ×2 + USB-C ×2'], ['스탠드', 'tilt + height · nano-texture 선택'], ['가격', '스탠드 포함 $3,299'], ['카메라', 'Center Stage'],
], { display: '27" 5K Retina XDR', resolution: '5120×2880', brightness_nits: 1000, refresh_hz: 120, ports: 'Thunderbolt 5 · USB-C · 140W', compatibility: 'Mac (Thunderbolt 3 이상)' }), {
  chipTier: 'pro',
  sources: [source('Apple Studio Display XDR Tech Specs', 'https://www.apple.com/studio-display-xdr/specs/'), source('Apple Newsroom Studio Display XDR', 'https://www.apple.com/newsroom/2026/03/apple-unveils-new-studio-display-and-all-new-studio-display-xdr/')],
  prices: [price(3299, 'https://www.apple.com/newsroom/2026/03/apple-unveils-new-studio-display-and-all-new-studio-display-xdr/')],
}));
catalogModels.push(device('studio-display-2022', 'Studio Display (2022)', 'display', 'studio', '해당 없음', 'UNKNOWN', '2022-03', 'https://www.apple.com/newsroom/2022/03/apple-unveils-all-new-mac-studio-and-studio-display/', spec('Display', [
  ['패널', '27" 5K Retina'], ['해상도', '5120×2880'], ['밝기', '600 nits'], ['주사율', '60Hz'], ['포트', 'Thunderbolt · USB-C · 96W'],
  ['출시', '2022-03'], ['후속', 'Studio Display (2026)'], ['출처', 'Apple 뉴스룸'],
], { display: '27" 5K', resolution: '5120×2880', brightness_nits: 600, refresh_hz: 60, ports: 'Thunderbolt · USB-C · 96W', compatibility: 'Mac (Thunderbolt 3 이상)' })));
catalogModels.push(device('pro-display-xdr', 'Pro Display XDR', 'display', 'pro', '해당 없음', 'UNKNOWN', '2019-12', 'https://www.apple.com/newsroom/2019/06/apple-unveils-powerful-all-new-mac-pro-and-groundbreaking-pro-display-xdr/', spec('Display', [
  ['패널', '32" Retina 6K XDR'], ['해상도', '6016×3384 (218 ppi)'], ['밝기', 'SDR 1000 nits · HDR 1600 nits'], ['대비', '1,000,000:1'],
  ['주사율', '60Hz'], ['가격', '$4,999 · 스탠드 별도'], ['출처', 'Apple Newsroom'], ['후속', 'Studio Display XDR (2026)'],
], { display: '32" 6K XDR', resolution: '6016×3384', brightness_nits: 1000, refresh_hz: 60, ports: 'USB-C · Thunderbolt', compatibility: 'Mac (Thunderbolt 3 이상)' }), {
  prices: [price(4999, 'https://www.apple.com/newsroom/2019/06/apple-unveils-powerful-all-new-mac-pro-and-groundbreaking-pro-display-xdr/')],
}));

/* ── Apple TV ─────────────────────────────────────────────────────────────── */
const tvShared: [string, string][] = [
  ['해상도', '4K HDR'], ['비디오', 'Dolby Vision · HDR10 · HLG'], ['오디오', 'Dolby Atmos · FLAC · Dolby Digital Plus'],
  ['포트', 'Gigabit Ethernet · HDMI'], ['리모트', 'Siri Remote'], ['연결', 'Wi-Fi · Bluetooth · Thread'],
];
catalogModels.push(device('apple-tv-4k-4th-gen', 'Apple TV 4K (4th generation)', 'tv', '4k', 'Apple A19', 'A19', '2026-10', 'https://www.apple.com/apple-tv-4k/specs/', spec('TV', [
  ...tvShared, ['칩', 'Apple A19'], ['용량', '128GB'], ['Wi-Fi', 'Wi-Fi 7'], ['가격', '$299'],
], { chip: 'Apple A19', connectivity: 'Wi-Fi 7 · Gigabit Ethernet · Bluetooth 6 · Thread', display: '4K HDR', resolution: '4K HDR', audio: 'Dolby Atmos · FLAC · Dolby Digital Plus', ports: 'Gigabit Ethernet · HDMI 2.1', compatibility: 'TV (HDMI 입력)' }), {
  predecessorId: 'apple-tv-4k-3rd-gen',
  prices: [price(299, 'https://www.apple.com/newsroom/2026/10/apple-unveils-the-new-apple-tv-4k/')],
  sources: [source('Apple TV 4K Tech Specs', 'https://www.apple.com/apple-tv-4k/specs/'), source('Apple Newsroom Apple TV 4K 2026', 'https://www.apple.com/newsroom/2026/10/apple-unveils-the-new-apple-tv-4k/')],
}));
catalogModels.push(device('apple-tv-4k-3rd-gen', 'Apple TV 4K (3rd generation)', 'tv', '4k', 'Apple A15 Bionic', 'A15', '2022-10', 'https://www.apple.com/newsroom/2022/10/apple-introduces-the-powerful-next-generation-apple-tv-4k/', spec('TV', [
  ...tvShared, ['칩', 'A15 Bionic'], ['용량', '64GB / 128GB'], ['Wi-Fi', 'Wi-Fi + Ethernet'], ['가격(출시)', '$129'],
], { chip: 'Apple A15 Bionic', connectivity: 'Wi-Fi · Gigabit Ethernet · Bluetooth · Thread', display: '4K HDR', resolution: '4K HDR', audio: 'Dolby Atmos · FLAC · Dolby Digital Plus', ports: 'Gigabit Ethernet · HDMI 2.1', compatibility: 'TV (HDMI 입력)' }), { predecessorId: 'apple-tv-4k-2nd-gen', prices: [price(129, 'https://www.apple.com/newsroom/2022/10/apple-introduces-the-powerful-next-generation-apple-tv-4k/')] }));
catalogModels.push(device('apple-tv-4k-2nd-gen', 'Apple TV 4K (2nd generation)', 'tv', '4k', 'Apple A12 Bionic', 'A12', '2021-04', 'https://www.apple.com/newsroom/2021/04/apple-unveils-the-next-generation-of-apple-tv-4k/', spec('TV', [
  ...tvShared, ['칩', 'A12 Bionic'], ['용량', '32GB / 64GB'], ['Wi-Fi', 'Wi-Fi 5 + Ethernet'], ['가격(출시)', '$179'],
], { chip: 'Apple A12 Bionic', connectivity: 'Wi-Fi 5 · Gigabit Ethernet · Bluetooth', display: '4K HDR', resolution: '4K HDR', audio: 'Dolby Atmos · FLAC · Dolby Digital Plus', ports: 'Gigabit Ethernet · HDMI', compatibility: 'TV (HDMI 입력)' }), { predecessorId: 'apple-tv-4k-1st-gen', prices: [price(179, 'https://www.apple.com/newsroom/2021/04/apple-unveils-the-next-generation-of-apple-tv-4k/')] }));
catalogModels.push(device('apple-tv-4k-1st-gen', 'Apple TV 4K (1st generation)', 'tv', '4k', 'Apple A10 Fusion', 'A10', '2017-09', 'https://www.apple.com/apple-tv-4k/', spec('TV', [
  ...tvShared, ['칩', 'A10 Fusion'], ['용량', '32GB'], ['Wi-Fi', 'Wi-Fi 5 + Ethernet'], ['출시', '2017-09'],
], { chip: 'Apple A10 Fusion', connectivity: 'Wi-Fi 5 · Gigabit Ethernet · Bluetooth', display: '4K HDR', resolution: '4K HDR', audio: 'Dolby Atmos · FLAC · Dolby Digital Plus', ports: 'Gigabit Ethernet · HDMI', compatibility: 'TV (HDMI 입력)' })));
catalogModels.push(device('apple-tv-hd', 'Apple TV HD', 'tv', 'hd', 'Apple A8', 'A8', '2015-10', 'https://www.apple.com/apple-tv-4k/', spec('TV', [
  ['해상도', '1080p'], ['비디오', 'H.264 · H.263'], ['오디오', 'Dolby Digital 5.1'], ['포트', 'HDMI · Ethernet'], ['Wi-Fi', 'Wi-Fi 4'],
  ['리모트', 'Siri Remote'], ['용량', '32GB'], ['출처', 'Apple 공식'],
], { chip: 'Apple A8', display: '1080p', resolution: '1080p', audio: 'Dolby Digital 5.1', ports: 'HDMI · Ethernet', connectivity: 'Wi-Fi 4 · Bluetooth · Ethernet', compatibility: 'TV (HDMI 입력)' })));
// 가격 출처는 스펙 페이지가 아니라 가격을 명시한 Apple 뉴스룸 발표로 연결한다(생성 시점에 명시).
// Apple TV HD 출시 가격은 2021년 지원 문서가 아닌 Apple 뉴스룸 동시 발표 기준으로 분리 검증 중이라 등록하지 않는다.

/* ── HomePod ─────────────────────────────────────────────────────────────── */
catalogModels.push(device('homepod-mini-1st-gen', 'HomePod mini', 'home', 'mini', 'Apple S5', 'S5', '2020-11', 'https://www.apple.com/newsroom/2020/10/apple-introduces-homepod-mini-a-powerful-smart-speaker-with-amazing-sound/', spec('HomePod', [
  ['오디오', 'Full-range driver + dual passive radiators'], ['마이크', '3-mic far-field Siri'], ['Siri', 'Hey Siri'], ['AirPlay', 'Multiroom · stereo pair'],
  ['센서', 'temperature · humidity'], ['Bluetooth', 'Bluetooth 5.0'], ['무게', '335g'], ['크기', '3.9 × 3.3 inches'],
], { chip: 'Apple S5', audio: '360° sound field · Computational audio', connectivity: 'Wi-Fi 4 · Bluetooth 5.0 · Thread · Ultra Wideband', weight_g: 335, ports: '해당 없음', compatibility: 'Apple 기기 (AirPlay)' }), { prices: [price(99, 'https://www.apple.com/newsroom/2020/10/apple-introduces-homepod-mini-a-powerful-smart-speaker-with-amazing-sound/')] }));
catalogModels.push(device('homepod-mini-2', 'HomePod mini (2nd generation)', 'home', 'mini', 'Apple S10', 'S10', '2026-10', 'https://www.apple.com/newsroom/2026/10/apple-announces-the-next-generation-of-homepod-mini/', spec('HomePod', [
  ['오디오', 'Full-range driver + dual passive radiators'], ['Siri', 'Siri AI (future software update)'], ['AirPlay', 'Multiroom · stereo pair · surround'], ['색상', 'White · Pink · Green · Blue · Midnight'],
  ['센서', 'temperature · humidity · sound recognition'], ['Bluetooth', 'Bluetooth 6'], ['무게', '335g'], ['가격', '$149'],
], { chip: 'Apple S10', audio: '360° sound field · Computational audio', connectivity: 'Wi-Fi 6E · Bluetooth 6 · Thread · Ultra Wideband', weight_g: 335, ports: '해당 없음', compatibility: 'Apple 기기 (AirPlay)' }), { predecessorId: 'homepod-mini-1st-gen', prices: [price(149, 'https://www.apple.com/newsroom/2026/10/apple-announces-the-next-generation-of-homepod-mini/')] }));
catalogModels.push(device('homepod-1st-gen', 'HomePod', 'home', 'full', 'Apple A8', 'A8', '2018-02', 'https://www.apple.com/newsroom/2018/01/homepod-arrives-february-9-available-to-order-this-friday/', spec('HomePod', [
  ['오디오', 'High-excursion woofer + 7 beam-forming tweeters'], ['Siri', 'Siri'], ['AirPlay', 'Multiroom'], ['마이크', '6-mic array'],
  ['공간 인식', 'Room sensing'], ['Wi-Fi', 'Wi-Fi'], ['Bluetooth', 'Bluetooth 5.0'], ['출처', 'Apple Newsroom'],
], { chip: 'Apple A8', audio: 'Spatial Audio · room sensing', connectivity: 'Wi-Fi · Bluetooth · AirPlay', ports: '해당 없음', battery_hours: null, weight_g: 2500, compatibility: 'Apple 기기 (AirPlay)' })));
catalogModels.push(device('homepod-2nd-gen', 'HomePod (2nd generation)', 'home', 'full', 'Apple S7', 'S7', '2023-01', 'https://www.apple.com/newsroom/2023/01/apple-introduces-the-new-homepod-with-breakthrough-sound-and-intelligence/', spec('HomePod', [
  ['오디오', 'woofers + full-range drivers'], ['Siri', 'Siri'], ['AirPlay', 'Multiroom · stereo pair · surround'], ['마이크', '7-mic array'],
  ['센서', 'temperature · humidity'], ['Wi-Fi', 'Wi-Fi'], ['Bluetooth', 'Bluetooth'], ['가격', '$299'], ['색상', 'White · Midnight'],
], { chip: 'Apple S7 + U1', audio: 'Spatial Audio · Room sensing · Sound Recognition', connectivity: 'Wi-Fi 4 (802.11n) · Bluetooth 5.0 · Thread · Ultra Wideband', weight_g: 2300, ports: '해당 없음', compatibility: 'Apple 기기 (AirPlay)' }), { predecessorId: 'homepod-1st-gen', prices: [price(299, 'https://www.apple.com/newsroom/2023/01/apple-introduces-the-new-homepod-with-breakthrough-sound-and-intelligence/')] }));

/* ── Vision ──────────────────────────────────────────────────────────────── */
catalogModels.push(device('vision-pro-m3', 'Apple Vision Pro (M3)', 'vision', 'pro', 'Apple M3', 'M3', '2024-02', 'https://www.apple.com/apple-vision-pro/specs/', spec('Vision', [
  ['칩', 'Apple M3 + R1'], ['디스플레이', '3D micro-OLED'], ['주사율', '90 / 96 / 100 / 120Hz'], ['배터리', '최대 2.5h · 동영상 3h'],
  ['카메라', '12MP ×2'], ['센서', 'IMU · LiDAR · flicker · ambient light'], ['오디오', 'Spatial Audio'], ['가격', '$3,499'], ['기억용량', '256GB / 512GB / 1TB'],
], { chip: 'Apple M3 + R1', display: '3D', refresh_hz: 120, battery_hours: 2.5, weight_g: 600, audio: 'Spatial Audio with dynamic head tracking', connectivity: 'Wi-Fi 6E · Bluetooth 5.3', compatibility: 'Apple 기기' }), { chipTier: 'pro', prices: [price(3499, 'https://www.apple.com/newsroom/2024/01/apple-vision-pro-available-in-the-us-on-february-2/')] }));
catalogModels.push(device('vision-pro-m5', 'Apple Vision Pro (M5)', 'vision', 'pro', 'Apple M5', 'M5', '2025-10', 'https://www.apple.com/newsroom/2025/10/apple-vision-pro-upgraded-with-the-m5-chip-and-dual-knit-band/', spec('Vision', [
  ['칩', 'Apple M5 + R1'], ['디스플레이', '3D'], ['배터리', '최대 2.5h · 동영상 3h'], ['밴드', 'Dual Knit Band'], ['가격', '$3,499'],
  ['기억용량', '256GB / 512GB / 1TB'], ['카메라', '12MP ×2'], ['센서', 'IMU · Optic ID · flicker · ambient light'],
], { chip: 'Apple M5 + R1', display: '3D', refresh_hz: 120, battery_hours: 2.5, weight_g: 600, audio: 'Spatial Audio', connectivity: 'Wi-Fi · Bluetooth', compatibility: 'Apple 기기' }), { chipTier: 'pro', predecessorId: 'vision-pro-m3', prices: [price(3499, 'https://www.apple.com/newsroom/2025/10/apple-vision-pro-upgraded-with-the-m5-chip-and-dual-knit-band/')] }));

/* ── AirTag ──────────────────────────────────────────────────────────────── */
// AirTag(1세대) chip은 U1이 아니라 H1이다.
catalogModels.push(device('airtag-1st-gen', 'AirTag', 'airtag', 'base', 'Apple H1', 'H1', '2021-04', 'https://www.apple.com/newsroom/2021/04/apple-introduces-airtag/', spec('AirTag', [
  ['무게', '11.8g'], ['배터리', 'CR2032 · 일반 사용 1년+'], ['내구성', 'IP67 (1m·30min)'], ['범위', 'Find My 네트워크'],
  ['찾기', 'Precision Finding · Play Sound'], ['가격', '$29 · 4-pack $99'], ['Bluetooth', 'Bluetooth proximity'], ['UWB', 'Ultra Wideband'],
], { chip: 'Apple H1', audio: '내장 스피커', display: '해당 없음', resolution: '해당 없음', weight_g: 11.8, water_resistance: 'IP67', connectivity: 'Bluetooth · Ultra Wideband · Find My', ports: 'CR2032 교체', compatibility: 'Apple 기기' }), { prices: [price(29, 'https://www.apple.com/newsroom/2021/04/apple-introduces-airtag/')] }));
// 2세대 칩은 공식 사양에서 확인되지 않으면 추측하지 않는다. 현재 뉴스룸은 Ultra Wideband 향상을 밝힌다.
catalogModels.push(device('airtag-2nd-gen', 'AirTag (2nd generation)', 'airtag', 'base', '칩명 미공개', 'UNKNOWN', '2026-01', 'https://www.apple.com/newsroom/2026/01/apple-introduces-new-airtag-with-expanded-range-and-improved-findability/', spec('AirTag', [
  ['무게', '11.8g'], ['배터리', 'CR2032 · 일반 사양 약 1년+'], ['내구성', 'IP67 (1m·30min)'], ['범위', '확장된 Find My 범위'],
  ['찾기', '향상된 findability · Precision Finding'], ['가격', '$29 · 4-pack $99'], ['UWB', 'Ultra Wideband'], ['Bluetooth', 'Bluetooth proximity'],
], { chip: '칩명 미공개', audio: '내장 스피커', display: '해당 없음', resolution: '해당 없음', weight_g: 11.8, water_resistance: 'IP67', connectivity: 'Bluetooth · Ultra Wideband · Find My', ports: 'CR2032 교체', compatibility: 'Apple 기기' }), { predecessorId: 'airtag-1st-gen', prices: [price(29, 'https://www.apple.com/newsroom/2026/01/apple-introduces-new-airtag-with-expanded-range-and-improved-findability/')] }));
/* ── 액세서리 ────────────────────────────────────────────────────────────── */
function addAccessory(
  id: string, name: string, subLineup: CatalogSubFor<'accessories'>, priceUsd: number, productUrl: string, rows: [string, string][], fields: Partial<CatalogSpec> = {}, releaseDate = 'unknown',
) {
  catalogModels.push(device(id, name, 'accessories', subLineup, '해당 없음', 'UNKNOWN', releaseDate, productUrl, spec('액세서리', rows, fields), { prices: [price(priceUsd, productUrl)] }));
}

const SHOP = 'https://www.apple.com/shop';
addAccessory('magic-keyboard', 'Magic Keyboard (USB-C)', 'keyboard', 99, `${SHOP}/product/mjlx4ll/a/magic-keyboard-usb-c-us-english`, [
  ['자판', '78(ANSI) / 79(ISO) 키'], ['연결', 'Bluetooth · USB-C · Wireless'], ['배터리', '약 1개월+ · USB-C 충전'], ['트랙패드', 'Multi-Touch'], ['크기', '10.98 × 4.52 in'],
  ['무게', '0.239kg'], ['호환', 'Mac · Apple Vision Pro'], ['가격', '$99'],
], { connectivity: 'Bluetooth · USB-C', ports: 'USB-C', weight_g: 239, compatibility: 'Mac · Apple Vision Pro' });
addAccessory('magic-keyboard-touch-id', 'Magic Keyboard with Touch ID (USB-C)', 'keyboard', 149, `${SHOP}/product/mjly4ll/a/magic-keyboard-with-touch-id-for-mac-models-with-apple-silicon-usb-c-us-english`, [
  ['자판', '78(ANSI) / 79(ISO) 키'], ['생체 인증', 'Touch ID'], ['연결', 'Bluetooth · USB-C · Wireless'], ['배터리', '약 1개월+'], ['무게', '0.243kg'],
  ['트랙패드', 'Multi-Touch'], ['호환', 'Apple silicon Mac'], ['가격', '$149'],
], { connectivity: 'Bluetooth · USB-C', ports: 'USB-C', weight_g: 243, compatibility: 'Apple silicon Mac' });
addAccessory('magic-keyboard-touch-id-numeric', 'Magic Keyboard with Touch ID and Numeric Keypad (USB-C)', 'keyboard', 179, `${SHOP}/product/mjm64ll/a/magic-keyboard-with-touch-id-and-numeric-keypad-for-mac-models-with-apple-silicon-usb-c-us-english-white-keys`, [
  ['자판', '확장 레이아웃 · 숫자패드 · full-size arrow'], ['생체 인증', 'Touch ID'], ['연결', 'Bluetooth · USB-C · Wireless'], ['배터리', '약 1개월+'], ['무게', '0.369kg'],
  ['트랙패드', 'Multi-Touch'], ['호환', 'Apple silicon Mac'], ['가격', '$179'],
], { connectivity: 'Bluetooth · USB-C', ports: 'USB-C', weight_g: 369, compatibility: 'Apple silicon Mac' });
addAccessory('magic-trackpad', 'Magic Trackpad (USB-C)', 'trackpad', 129, `${SHOP}/product/mxk93am/a/magic-trackpad-usb%E2%80%91c-white-multi-touch-surface`, [
  ['표면', 'Multi-Touch surface'], ['연결', 'Bluetooth · USB-C · Wireless'], ['배터리', '약 1개월+'], ['무게', '0.230kg'], ['크기', '6.30 × 4.52 in'],
  ['자동 페어링', 'Mac 자동 페어링'], ['호환', 'Mac · Apple Vision Pro'], ['가격', '$129'],
], { connectivity: 'Bluetooth · USB-C', ports: 'USB-C', weight_g: 230, compatibility: 'Mac · Apple Vision Pro' });
addAccessory('magic-mouse', 'Magic Mouse (USB-C)', 'mouse', 79, `${SHOP}/product/mxk53am/a/magic-mouse-usb%E2%80%91c-white-multi-touch-surface`, [
  ['센서', 'Multi-Touch surface'], ['연결', 'Bluetooth · USB-C · Wireless'], ['배터리', '약 1개월+'], ['무게', '0.099kg'], ['크기', '2.25 × 4.47 in'],
  ['자동 페어링', 'Mac 자동 페어링'], ['호환', 'Mac · Apple Vision Pro'], ['가격', '$79'],
], { connectivity: 'Bluetooth · USB-C', ports: 'USB-C', weight_g: 99, compatibility: 'Mac · Apple Vision Pro' });

/* ── Apple Silicon ───────────────────────────────────────────────────────── */
const SILICON_URL = 'https://www.apple.com/mac/';
function addSilicon(
  id: string, name: string, chipGeneration: string, releaseDate: string, predecessorId: string | null,
  rows: [string, string][], fields: Partial<CatalogSpec> = {}, chipTier: Device['chip_tier'] = 'base', subLineup: CatalogSubFor<'silicon'> = 'm', sourceUrl: string = SILICON_URL,
) {
  catalogModels.push(device(id, name, 'silicon', subLineup, name, chipGeneration, releaseDate, sourceUrl,
    spec('Apple Silicon', rows, fields), {
      predecessorId, chipTier,
      // 출처 URL을 따로 지정하지 않은 실리콘은 Apple 공식 실리콘 페이지를 출처로 표시한다.
      ...(sourceUrl === SILICON_URL ? { sources: [source(`${name} - Apple Silicon`, 'https://www.apple.com/mac/')] } : {}),
    }));
}

addSilicon('silicon-m1', 'Apple M1', 'M1', '2020-11', null, [['칩', 'M1'], ['CPU', '8-core'], ['GPU', 'up to 16-core'], ['Neural Engine', '16-core'], ['메모리 대역폭', '68 GB/s'], ['메모리', 'Unified'], ['적용', 'Mac · iPad']], { chip: 'M1', memory_bandwidth_gbps: 68 });
addSilicon('silicon-m1-pro', 'Apple M1 Pro', 'M1', '2021-10', 'silicon-m1', [['칩', 'M1 Pro'], ['CPU', '10-core'], ['GPU', 'up to 16-core'], ['Neural Engine', '16-core'], ['메모리 대역폭', '200 GB/s'], ['메모리', 'LPDDR5'], ['적용', 'MacBook Pro']], { chip: 'M1 Pro', memory_bandwidth_gbps: 200 }, 'pro');
addSilicon('silicon-m1-max', 'Apple M1 Max', 'M1', '2021-10', 'silicon-m1-pro', [['칩', 'M1 Max'], ['CPU', '10-core'], ['GPU', 'up to 32-core'], ['Neural Engine', '16-core'], ['메모리 대역폭', '400 GB/s'], ['메모리', 'LPDDR5'], ['적용', 'MacBook Pro · Mac Studio']], { chip: 'M1 Max', memory_bandwidth_gbps: 400 }, 'max');
addSilicon('silicon-m1-ultra', 'Apple M1 Ultra', 'M1', '2022-03', 'silicon-m1-max', [['칩', 'M1 Ultra'], ['CPU', '20-core'], ['GPU', 'up to 64-core'], ['Neural Engine', '32-core'], ['메모리 대역폭', '800 GB/s'], ['메모리', 'LPDDR5'], ['적용', 'Mac Studio']], { chip: 'M1 Ultra', memory_bandwidth_gbps: 800 }, 'ultra');
addSilicon('silicon-m2', 'Apple M2', 'M2', '2022-06', 'silicon-m1', [['칩', 'M2'], ['CPU', '8-core'], ['GPU', '10-core'], ['Neural Engine', '16-core'], ['메모리 대역폭', '100 GB/s'], ['메모리', 'LPDDR5'], ['적용', 'Mac · iPad']], { chip: 'M2', memory_bandwidth_gbps: 100 });
addSilicon('silicon-m2-pro', 'Apple M2 Pro', 'M2', '2023-01', 'silicon-m2', [['칩', 'M2 Pro'], ['CPU', '10-core'], ['GPU', '16-core'], ['Neural Engine', '16-core'], ['메모리 대역폭', '200 GB/s'], ['메모리', 'LPDDR5'], ['적용', 'MacBook Pro · Mac mini']], { chip: 'M2 Pro', memory_bandwidth_gbps: 200 }, 'pro');
addSilicon('silicon-m2-max', 'Apple M2 Max', 'M2', '2023-01', 'silicon-m2-pro', [['칩', 'M2 Max'], ['CPU', '12-core'], ['GPU', '38-core'], ['Neural Engine', '16-core'], ['메모리 대역폭', '400 GB/s'], ['메모리', 'LPDDR5'], ['적용', 'MacBook Pro · Mac Studio']], { chip: 'M2 Max', memory_bandwidth_gbps: 400 }, 'max');
addSilicon('silicon-m2-ultra', 'Apple M2 Ultra', 'M2', '2023-06', 'silicon-m2-max', [['칩', 'M2 Ultra'], ['CPU', '24-core'], ['GPU', '76-core'], ['Neural Engine', '32-core'], ['메모리 대역폭', '800 GB/s'], ['메모리', 'LPDDR5'], ['적용', 'Mac Studio']], { chip: 'M2 Ultra', memory_bandwidth_gbps: 800 }, 'ultra');
addSilicon('silicon-m3', 'Apple M3', 'M3', '2023-10', 'silicon-m2', [['칩', 'M3'], ['CPU', '8-core'], ['GPU', '10-core'], ['Neural Engine', '16-core'], ['메모리 대역폭', '120 GB/s'], ['메모리', 'LPDDR5'], ['적용', 'Mac · iPad']], { chip: 'M3', memory_bandwidth_gbps: 120 });
addSilicon('silicon-m3-pro', 'Apple M3 Pro', 'M3', '2023-10', 'silicon-m3', [['칩', 'M3 Pro'], ['CPU', '11-core'], ['GPU', '14-core'], ['Neural Engine', '16-core'], ['메모리 대역폭', '150 GB/s'], ['메모리', 'LPDDR5'], ['적용', 'MacBook Pro']], { chip: 'M3 Pro', memory_bandwidth_gbps: 150 }, 'pro');
addSilicon('silicon-m3-max', 'Apple M3 Max', 'M3', '2023-10', 'silicon-m3-pro', [['칩', 'M3 Max'], ['CPU', '14-core'], ['GPU', '30-core'], ['Neural Engine', '16-core'], ['메모리 대역폭', '300 GB/s'], ['메모리', 'LPDDR5'], ['적용', 'MacBook Pro']], { chip: 'M3 Max', memory_bandwidth_gbps: 300 }, 'max');
addSilicon('silicon-m3-ultra', 'Apple M3 Ultra', 'M3', '2025-03', 'silicon-m2-ultra', [['칩', 'M3 Ultra'], ['CPU', '32-core (24 performance + 8 efficiency)'], ['GPU', '80-core'], ['Neural Engine', '32-core'], ['메모리 대역폭', '819 GB/s'], ['메모리', 'LPDDR5'], ['적용', 'Mac Studio']], { chip: 'M3 Ultra', memory_bandwidth_gbps: 819 }, 'ultra');
addSilicon('silicon-m4', 'Apple M4', 'M4', '2024-05', 'silicon-m3', [['칩', 'M4'], ['CPU', '8-core (기본) · 10-core (구성)'], ['GPU', '8-core (기본) · 10-core (구성)'], ['Neural Engine', '16-core'], ['메모리 대역폭', '120 GB/s'], ['메모리', 'LPDDR5X'], ['적용', 'Mac · iPad']], { chip: 'M4', memory_bandwidth_gbps: 120 });
addSilicon('silicon-m4-pro', 'Apple M4 Pro', 'M4', '2024-11', 'silicon-m4', [['칩', 'M4 Pro'], ['CPU', '12-core'], ['GPU', '16-core'], ['Neural Engine', '16-core'], ['메모리 대역폭', '273 GB/s'], ['메모리', 'LPDDR5X'], ['적용', 'MacBook Pro']], { chip: 'M4 Pro', memory_bandwidth_gbps: 273 }, 'pro');
addSilicon('silicon-m4-max', 'Apple M4 Max', 'M4', '2024-11', 'silicon-m4-pro', [['칩', 'M4 Max'], ['CPU', '14-core'], ['GPU', '32-core'], ['Neural Engine', '16-core'], ['메모리 대역폭', '410 GB/s (기본) · 546 GB/s (확장)'], ['메모리', 'LPDDR5X'], ['적용', 'MacBook Pro · Mac Studio']], { chip: 'M4 Max', memory_bandwidth_gbps: 410 }, 'max');
addSilicon('silicon-m5', 'Apple M5', 'M5', '2025-10', 'silicon-m4', [['칩', 'M5'], ['CPU', '4 super + 6 efficiency'], ['GPU', '10-core'], ['Neural Engine', '16-core'], ['메모리 대역폭', '153 GB/s'], ['메모리', 'Unified'], ['적용', 'Mac · iPad']], { chip: 'M5', memory_bandwidth_gbps: 153 });
addSilicon('silicon-m5-pro', 'Apple M5 Pro', 'M5', '2026-03', 'silicon-m5', [['칩', 'M5 Pro'], ['CPU', '5 super + 10 performance'], ['GPU', '16-core'], ['Neural Engine', '16-core'], ['메모리 대역폭', '307 GB/s'], ['메모리', 'Unified'], ['적용', 'MacBook Pro']], { chip: 'M5 Pro', memory_bandwidth_gbps: 307 }, 'pro');
addSilicon('silicon-m5-max', 'Apple M5 Max', 'M5', '2026-03', 'silicon-m5-pro', [['칩', 'M5 Max'], ['CPU', '6 super + 12 performance'], ['GPU', '32-core'], ['Neural Engine', '16-core'], ['메모리 대역폭', '460 GB/s'], ['메모리', 'Unified'], ['적용', 'MacBook Pro']], { chip: 'M5 Max', memory_bandwidth_gbps: 460 }, 'max');
addSilicon('silicon-m5-ultra', 'Apple M5 Ultra', 'M5', '2026-08', 'silicon-m5-max', [['칩', 'M5 Ultra'], ['CPU', '10 super + 20 performance (기본) · 12 super + 24 performance (확장)'], ['GPU', 'up to 64-core (기본) · up to 80-core (확장)'], ['Neural Engine', '32-core'], ['메모리 대역폭', '1.2 TB/s (1200 GB/s)'], ['메모리', 'Unified'], ['적용', 'Mac Studio']], { chip: 'M5 Ultra', memory_bandwidth_gbps: 1200 }, 'ultra');
addSilicon('silicon-m6', 'Apple M6', 'M6', '2026-09', 'silicon-m5', [['칩', 'M6'], ['CPU', '2 super + 4 performance + 6 efficiency'], ['GPU', '12-core'], ['Neural Engine', '16-core'], ['메모리 대역폭', '153 GB/s (기본) · 170 GB/s (확장)'], ['메모리', 'Unified'], ['적용', 'Mac · iPad']], { chip: 'M6', memory_bandwidth_gbps: 153 });

/* ── A 시리즈 (iPhone·iPad) ────────────────────────────────────────────── */
addSilicon('silicon-a13', 'Apple A13 Bionic', 'A13', '2019-09', null, [['칩', 'A13 Bionic'], ['CPU', '6-core (2 performance + 4 efficiency)'], ['GPU', '4-core'], ['Neural Engine', '8-core'], ['메모리', 'LPDDR4X'], ['적용', 'iPhone SE (2세대)']], { chip: 'A13 Bionic' }, 'base', 'a', 'https://support.apple.com/en-us/111882');
addSilicon('silicon-a14', 'Apple A14 Bionic', 'A14', '2020-10', 'silicon-a13', [['칩', 'A14 Bionic'], ['CPU', '6-core (2 performance + 4 efficiency)'], ['GPU', '4-core'], ['Neural Engine', '16-core'], ['메모리', 'LPDDR4X'], ['적용', 'iPhone 12 시리즈 · iPad Air (4세대)']], { chip: 'A14 Bionic' }, 'base', 'a', 'https://support.apple.com/en-us/111876');
addSilicon('silicon-a15', 'Apple A15 Bionic', 'A15', '2021-09', 'silicon-a14', [['칩', 'A15 Bionic'], ['CPU', '6-core (2 performance + 4 efficiency)'], ['GPU', '4-core (iPhone 13·SE 3세대) · 5-core (iPad mini 6)'], ['Neural Engine', '16-core'], ['메모리', 'LPDDR4X'], ['적용', 'iPhone 13 시리즈 · iPad mini (6세대) · iPhone SE (3세대)']], { chip: 'A15 Bionic' }, 'base', 'a', 'https://support.apple.com/en-us/111872');
addSilicon('silicon-a16', 'Apple A16 Bionic', 'A16', '2022-09', 'silicon-a15', [['칩', 'A16 Bionic'], ['CPU', '6-core (2 performance + 4 efficiency)'], ['GPU', '5-core (iPhone 14 Pro·iPad 11세대) · 4-core (iPhone 15·15 Plus)'], ['Neural Engine', '16-core'], ['메모리', 'LPDDR5'], ['적용', 'iPhone 14 Pro · iPhone 15 시리즈 · iPad (11세대)']], { chip: 'A16 Bionic' }, 'base', 'a', 'https://support.apple.com/en-us/111831');
addSilicon('silicon-a17-pro', 'Apple A17 Pro', 'A17', '2023-09', 'silicon-a16', [['칩', 'A17 Pro'], ['CPU', '6-core (2 performance + 4 efficiency)'], ['GPU', '6-core (iPhone 15 Pro) · 5-core (iPad mini A17 Pro)'], ['Neural Engine', '16-core'], ['메모리', 'LPDDR5'], ['적용', 'iPhone 15 Pro · iPad mini (A17 Pro)']], { chip: 'A17 Pro' }, 'pro', 'a', 'https://support.apple.com/en-us/111829');
addSilicon('silicon-a18', 'Apple A18', 'A18', '2024-09', 'silicon-a17-pro', [['칩', 'A18'], ['CPU', '6-core (2 performance + 4 efficiency)'], ['GPU', '5-core (iPhone 16·16 Plus) · 4-core (iPhone 16e)'], ['Neural Engine', '16-core'], ['메모리', 'LPDDR5X'], ['적용', 'iPhone 16 · 16 Plus · 16e']], { chip: 'A18' }, 'base', 'a', 'https://support.apple.com/en-us/121029');
addSilicon('silicon-a18-pro', 'Apple A18 Pro', 'A18', '2024-09', 'silicon-a18', [['칩', 'A18 Pro'], ['CPU', '6-core (2 performance + 4 efficiency)'], ['GPU', '6-core (iPhone 16 Pro) · 5-core (MacBook Neo)'], ['Neural Engine', '16-core'], ['메모리', 'LPDDR5X'], ['적용', 'iPhone 16 Pro · MacBook Neo']], { chip: 'A18 Pro' }, 'pro', 'a', 'https://support.apple.com/en-us/121031');
addSilicon('silicon-a19', 'Apple A19', 'A19', '2025-09', 'silicon-a18-pro', [['칩', 'A19'], ['CPU', '6-core (2 performance + 4 efficiency)'], ['GPU', '5-core'], ['Neural Engine', '16-core'], ['메모리 대역폭', '68.3 GB/s'], ['메모리', 'LPDDR5X'], ['적용', 'iPhone 17 · 17e · Apple TV 4K (4세대)']], { chip: 'A19', memory_bandwidth_gbps: 68.3 }, 'base', 'a', 'https://support.apple.com/en-us/125089');
addSilicon('silicon-a19-pro', 'Apple A19 Pro', 'A19', '2025-09', 'silicon-a19', [['칩', 'A19 Pro'], ['CPU', '6-core (2 performance + 4 efficiency)'], ['GPU', '6-core'], ['Neural Engine', '16-core'], ['메모리 대역폭', '76.8 GB/s'], ['메모리', 'LPDDR5X'], ['적용', 'iPhone Air · iPhone 17 Pro · 17 Pro Max']], { chip: 'A19 Pro', memory_bandwidth_gbps: 76.8 }, 'pro', 'a', 'https://support.apple.com/en-us/125090');
addSilicon('silicon-a20-pro', 'Apple A20 Pro', 'A20', '2026-09', 'silicon-a19-pro', [['칩', 'A20 Pro'], ['CPU', '6-core (2 super + 4 efficiency) · iPad mini 5-core (2 super + 3 efficiency)'], ['GPU', '7-core (iPhone)'], ['Neural Engine', 'Dual 16-core (iPhone) · 16-core (iPad mini)'], ['메모리', 'LPDDR5X'], ['적용', 'iPhone 18 Pro · iPhone Duo · iPad mini (A20 Pro)']], { chip: 'A20 Pro' }, 'pro', 'a', 'https://support.apple.com/en-us/148590');

/* ── S 시리즈 (Apple Watch SiP) ────────────────────────────────────────── */
addSilicon('silicon-s5', 'Apple S5 SiP', 'S5', '2019-09', null, [['칩', 'S5 SiP'], ['CPU', '듀얼 코어'], ['메모리', '1GB'], ['적용', 'Apple Watch SE (1세대)'], ['출시', '2019']], { chip: 'S5 SiP' }, 'base', 's', 'https://support.apple.com/en-us/111862');
addSilicon('silicon-s7', 'Apple S7 SiP', 'S7', '2021-09', 'silicon-s5', [['칩', 'S7 SiP'], ['CPU', '듀얼 코어'], ['메모리', '1GB'], ['적용', 'Apple Watch Series 7'], ['출시', '2021']], { chip: 'S7 SiP' }, 'base', 's', 'https://support.apple.com/en-us/111909');
addSilicon('silicon-s8', 'Apple S8 SiP', 'S8', '2022-09', 'silicon-s7', [['칩', 'S8 SiP'], ['CPU', '듀얼 코어'], ['메모리', '2GB'], ['적용', 'Apple Watch Series 8 · SE (2세대)'], ['출시', '2022']], { chip: 'S8 SiP' }, 'base', 's', 'https://www.apple.com/newsroom/2022/09/apple-reveals-apple-watch-series-8-and-the-new-apple-watch-se/');
addSilicon('silicon-s9', 'Apple S9 SiP', 'S9', '2023-09', 'silicon-s8', [['칩', 'S9 SiP'], ['CPU', '듀얼 코어'], ['메모리', '2GB'], ['적용', 'Apple Watch Series 9'], ['출시', '2023']], { chip: 'S9 SiP' }, 'base', 's', 'https://www.apple.com/newsroom/2023/09/apple-introduces-the-advanced-new-apple-watch-series-9/');
addSilicon('silicon-s10', 'Apple S10 SiP', 'S10', '2024-09', 'silicon-s9', [['칩', 'S10 SiP'], ['CPU', '듀얼 코어'], ['메모리', '2GB'], ['적용', 'Apple Watch Series 10'], ['출시', '2024']], { chip: 'S10 SiP' }, 'base', 's', 'https://www.apple.com/newsroom/2024/09/introducing-apple-watch-series-10/');
addSilicon('silicon-s11', 'Apple S11 SiP', 'S11', '2025-09', 'silicon-s10', [['칩', 'S11 SiP'], ['CPU', '듀얼 코어'], ['메모리', '2GB'], ['적용', 'Apple Watch Series 11'], ['출시', '2025']], { chip: 'S11 SiP' }, 'base', 's', 'https://www.apple.com/newsroom/2025/09/apple-debuts-apple-watch-series-11-featuring-groundbreaking-health-insights/');

/* ── 무선 칩 (연결·모뎀) ────────────────────────────────────────────────── */
addSilicon('silicon-w1', 'Apple W1', 'W1', '2016-09', null, [['칩', 'W1'], ['연결', 'Bluetooth 5.0'], ['적용', 'AirPods (1세대)'], ['출시', '2016'], ['세대', 'AirPods 전용 무선 칩의 첫 세대']], { chip: 'W1', connectivity: 'Bluetooth 5.0' }, 'base', 'wireless', 'https://www.apple.com/newsroom/2016/09/apple-reinvents-the-wireless-headphones-with-airpods/');
addSilicon('silicon-h1', 'Apple H1', 'H1', '2019-03', 'silicon-w1', [['칩', 'H1'], ['연결', 'Bluetooth 5.0'], ['적용', 'AirPods (2~3세대) · AirPods Max (1세대)'], ['출시', '2019'], ['세대', 'W1 후속']], { chip: 'H1', connectivity: 'Bluetooth 5.0' }, 'base', 'wireless', AIRPODS_COMPARE);
addSilicon('silicon-h2', 'Apple H2', 'H2', '2022-09', 'silicon-h1', [['칩', 'H2'], ['연결', 'Bluetooth 5.3'], ['적용', 'AirPods 4 · AirPods Pro (2~3세대) · AirPods Max (2세대)'], ['출시', '2022'], ['세대', 'H1 후속']], { chip: 'H2', connectivity: 'Bluetooth 5.3' }, 'base', 'wireless', 'https://www.apple.com/newsroom/2022/09/apple-announces-the-next-generation-of-airpods-pro/');
addSilicon('silicon-u1', 'Apple U1', 'U1', '2019-09', null, [['칩', 'U1'], ['연결', 'Ultra Wideband'], ['적용', 'AirTag · iPhone 11~14 시리즈 · HomePod mini'], ['출시', '2019'], ['세대', '방향·거리 인식용 UWB 칩']], { chip: 'U1', connectivity: 'Ultra Wideband' }, 'base', 'wireless', 'https://www.apple.com/newsroom/2021/04/apple-introduces-airtag/');
addSilicon('silicon-c1', 'Apple C1', 'C1', '2025-02', null, [['칩', 'C1'], ['연결', '5G (sub-6 GHz)'], ['적용', 'iPhone 16e'], ['출시', '2025'], ['세대', 'Apple 첫 자체 5G 모뎀']], { chip: 'C1', connectivity: '5G (sub-6 GHz)' }, 'base', 'wireless', 'https://www.apple.com/iphone-16e/specs');
addSilicon('silicon-c1x', 'Apple C1X', 'C1X', '2025-09', 'silicon-c1', [['칩', 'C1X'], ['연결', '5G'], ['적용', 'iPhone Air · iPhone 17e'], ['출시', '2025'], ['세대', 'C1 후속']], { chip: 'C1X', connectivity: '5G' }, 'base', 'wireless', 'https://www.apple.com/iphone-air/specs/');
addSilicon('silicon-c2', 'Apple C2', 'C2', '2026-09', 'silicon-c1x', [['칩', 'C2'], ['연결', '5G (sub-6 GHz 및 mmWave)'], ['적용', 'iPhone 18 Pro · iPhone Duo'], ['출시', '2026'], ['세대', 'C1X 후속']], { chip: 'C2', connectivity: '5G (sub-6 GHz 및 mmWave)' }, 'base', 'wireless', 'https://support.apple.com/en-us/148590');

export { source as catalogSource };

