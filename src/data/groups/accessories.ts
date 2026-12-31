import type { CatalogSpec, Device } from '../../schemas/device-types';
import { catalogDevice, catalogPrice, catalogSpec, type CatalogSubFor } from '../catalog-helpers';

export const accessoriesModels: Device[] = [];

function addAccessory(
  id: string, name: string, subLineup: CatalogSubFor<'accessories'>, priceUsd: number, productUrl: string, rows: [string, string][], fields: Partial<CatalogSpec> = {}, releaseDate = 'unknown',
) {
  accessoriesModels.push(catalogDevice(id, name, 'accessories', subLineup, '해당 없음', 'UNKNOWN', releaseDate, productUrl, catalogSpec('액세서리', rows, fields), { prices: [catalogPrice(priceUsd, productUrl)] }));
}

const SHOP = 'https://www.apple.com/shop';
addAccessory('magic-keyboard', 'Magic Keyboard (USB-C)', 'keyboard', 99, `${SHOP}/product/mjlx4ll/a/magic-keyboard-usb-c-us-english`, [
  ['자판', '78(ANSI) / 79(ISO) 키'], ['연결', 'Bluetooth · USB-C · Wireless'], ['배터리', '약 1개월+ · USB-C 충전'], ['트랙패드', 'Multi-Touch'], ['크기', '10.98 × 4.52 in'],
  ['무게', '0.239kg'], ['호환', 'Mac · Apple Vision Pro'], ['가격', '$99'],
], { connectivity: 'Bluetooth · USB-C', ports: 'USB-C', weight_g: 239, compatibility: 'Mac · Apple Vision Pro' }, '2024-10');
addAccessory('magic-keyboard-touch-id', 'Magic Keyboard with Touch ID (USB-C)', 'keyboard', 149, `${SHOP}/product/mjly4ll/a/magic-keyboard-with-touch-id-for-mac-models-with-apple-silicon-usb-c-us-english`, [
  ['자판', '78(ANSI) / 79(ISO) 키'], ['생체 인증', 'Touch ID'], ['연결', 'Bluetooth · USB-C · Wireless'], ['배터리', '약 1개월+'], ['무게', '0.243kg'],
  ['트랙패드', 'Multi-Touch'], ['호환', 'Apple silicon Mac'], ['가격', '$149'],
], { connectivity: 'Bluetooth · USB-C', ports: 'USB-C', weight_g: 243, compatibility: 'Apple silicon Mac' }, '2024-10');
addAccessory('magic-keyboard-touch-id-numeric', 'Magic Keyboard with Touch ID and Numeric Keypad (USB-C)', 'keyboard', 179, `${SHOP}/product/mjm64ll/a/magic-keyboard-with-touch-id-and-numeric-keypad-for-mac-models-with-apple-silicon-usb-c-us-english-white-keys`, [
  ['자판', '확장 레이아웃 · 숫자패드 · full-size arrow'], ['생체 인증', 'Touch ID'], ['연결', 'Bluetooth · USB-C · Wireless'], ['배터리', '약 1개월+'], ['무게', '0.369kg'],
  ['트랙패드', 'Multi-Touch'], ['호환', 'Apple silicon Mac'], ['가격', '$179'],
], { connectivity: 'Bluetooth · USB-C', ports: 'USB-C', weight_g: 369, compatibility: 'Apple silicon Mac' }, '2024-10');
addAccessory('magic-trackpad', 'Magic Trackpad (USB-C)', 'trackpad', 129, `${SHOP}/product/mxk93am/a/magic-trackpad-usb%E2%80%91c-white-multi-touch-surface`, [
  ['표면', 'Multi-Touch surface'], ['연결', 'Bluetooth · USB-C · Wireless'], ['배터리', '약 1개월+'], ['무게', '0.230kg'], ['크기', '6.30 × 4.52 in'],
  ['자동 페어링', 'Mac 자동 페어링'], ['호환', 'Mac · Apple Vision Pro'], ['가격', '$129'],
], { connectivity: 'Bluetooth · USB-C', ports: 'USB-C', weight_g: 230, compatibility: 'Mac · Apple Vision Pro' }, '2024-10');
addAccessory('magic-mouse', 'Magic Mouse (USB-C)', 'mouse', 79, `${SHOP}/product/mxk53am/a/magic-mouse-usb%E2%80%91c-white-multi-touch-surface`, [
  ['센서', 'Multi-Touch surface'], ['연결', 'Bluetooth · USB-C · Wireless'], ['배터리', '약 1개월+'], ['무게', '0.099kg'], ['크기', '2.25 × 4.47 in'],
  ['자동 페어링', 'Mac 자동 페어링'], ['호환', 'Mac · Apple Vision Pro'], ['가격', '$79'],
], { connectivity: 'Bluetooth · USB-C', ports: 'USB-C', weight_g: 99, compatibility: 'Mac · Apple Vision Pro' }, '2024-10');
