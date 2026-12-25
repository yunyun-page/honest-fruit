import type { Device } from '../../schemas/device-types';
import { catalogDevice, catalogPrice, catalogSpec } from '../catalog-helpers';

export const airtagModels: Device[] = [
  // AirTag(1세대) chip은 U1이 아니라 H1이다.
  catalogDevice('airtag-1st-gen', 'AirTag', 'airtag', 'base', 'Apple H1', 'H1', '2021-04', 'https://www.apple.com/newsroom/2021/04/apple-introduces-airtag/', catalogSpec('AirTag', [
    ['무게', '11.8g'], ['배터리', 'CR2032 · 일반 사용 1년+'], ['내구성', 'IP67 (1m·30min)'], ['범위', 'Find My 네트워크'],
    ['찾기', 'Precision Finding · Play Sound'], ['가격', '$29 · 4-pack $99'], ['Bluetooth', 'Bluetooth proximity'], ['UWB', 'Ultra Wideband'],
  ], { chip: 'Apple H1', audio: '내장 스피커', display: '해당 없음', resolution: '해당 없음', weight_g: 11.8, water_resistance: 'IP67', connectivity: 'Bluetooth · Ultra Wideband · Find My', ports: 'CR2032 교체', compatibility: 'Apple 기기' }), { prices: [catalogPrice(29, 'https://www.apple.com/newsroom/2021/04/apple-introduces-airtag/')] }),
  // 2세대 칩은 공식 사양에서 확인되지 않으면 추측하지 않는다. 현재 뉴스룸은 Ultra Wideband 향상을 밝힌다.
  catalogDevice('airtag-2nd-gen', 'AirTag (2nd generation)', 'airtag', 'base', '칩명 미공개', 'UNKNOWN', '2026-01', 'https://www.apple.com/newsroom/2026/01/apple-introduces-new-airtag-with-expanded-range-and-improved-findability/', catalogSpec('AirTag', [
    ['무게', '11.8g'], ['배터리', 'CR2032 · 일반 사양 약 1년+'], ['내구성', 'IP67 (1m·30min)'], ['범위', '확장된 Find My 범위'],
    ['찾기', '향상된 findability · Precision Finding'], ['가격', '$29 · 4-pack $99'], ['UWB', 'Ultra Wideband'], ['Bluetooth', 'Bluetooth proximity'],
  ], { chip: '칩명 미공개', audio: '내장 스피커', display: '해당 없음', resolution: '해당 없음', weight_g: 11.8, water_resistance: 'IP67', connectivity: 'Bluetooth · Ultra Wideband · Find My', ports: 'CR2032 교체', compatibility: 'Apple 기기' }), { predecessorId: 'airtag-1st-gen', prices: [catalogPrice(29, 'https://www.apple.com/newsroom/2026/01/apple-introduces-new-airtag-with-expanded-range-and-improved-findability/')] }),
];
