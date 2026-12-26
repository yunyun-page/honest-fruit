import type { CatalogSpec, Device } from '../../schemas/device-types';
import { catalogDevice, catalogPrice, catalogSpec, type CatalogSubFor } from '../catalog-helpers';

const AIRPODS_COMPARE = 'https://www.apple.com/airpods/compare/';

export const airpodsModels: Device[] = [];

function addAirPods(
  id: string, name: string, subLineup: CatalogSubFor<'airpods'>, chipName: string, chipGeneration: string, releaseDate: string,
  predecessorId: string | null, sourceUrl: string, rows: [string, string][], fields: Partial<CatalogSpec> = {},
  chipTier: Device['chip_tier'] = 'base', priceUsd?: number, priceSourceUrl?: string,
) {
  airpodsModels.push(catalogDevice(id, name, 'airpods', subLineup, chipName, chipGeneration, releaseDate, sourceUrl,
    catalogSpec('AirPods', rows, fields), { predecessorId, chipTier, prices: priceUsd ? [catalogPrice(priceUsd, priceSourceUrl ?? sourceUrl)] : [] }));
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
