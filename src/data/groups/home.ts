import type { Device } from '../../schemas/device-types';
import { catalogDevice, catalogPrice, catalogSpec } from '../catalog-helpers';

export const homeModels: Device[] = [
  catalogDevice('homepod-mini-1st-gen', 'HomePod mini', 'home', 'mini', 'Apple S5', 'S5', '2020-11', 'https://www.apple.com/newsroom/2020/10/apple-introduces-homepod-mini-a-powerful-smart-speaker-with-amazing-sound/', catalogSpec('HomePod', [
    ['오디오', 'Full-range driver + dual passive radiators'], ['마이크', '3-mic far-field Siri'], ['Siri', 'Hey Siri'], ['AirPlay', 'Multiroom · stereo pair'],
    ['센서', 'temperature · humidity'], ['Bluetooth', 'Bluetooth 5.0'], ['무게', '335g'], ['크기', '3.9 × 3.3 inches'],
  ], { chip: 'Apple S5', audio: '360° sound field · Computational audio', connectivity: 'Wi-Fi 4 · Bluetooth 5.0 · Thread · Ultra Wideband', weight_g: 335, ports: '해당 없음', compatibility: 'Apple 기기 (AirPlay)' }), { prices: [catalogPrice(99, 'https://www.apple.com/newsroom/2020/10/apple-introduces-homepod-mini-a-powerful-smart-speaker-with-amazing-sound/')] }),
  catalogDevice('homepod-mini-2', 'HomePod mini (2nd generation)', 'home', 'mini', 'Apple S10', 'S10', '2026-10', 'https://www.apple.com/newsroom/2026/10/apple-announces-the-next-generation-of-homepod-mini/', catalogSpec('HomePod', [
    ['오디오', 'Full-range driver + dual passive radiators'], ['Siri', 'Siri AI (future software update)'], ['AirPlay', 'Multiroom · stereo pair · surround'], ['색상', 'White · Pink · Green · Blue · Midnight'],
    ['센서', 'temperature · humidity · sound recognition'], ['Bluetooth', 'Bluetooth 6'], ['무게', '335g'], ['가격', '$149'],
  ], { chip: 'Apple S10', audio: '360° sound field · Computational audio', connectivity: 'Wi-Fi 6E · Bluetooth 6 · Thread · Ultra Wideband', weight_g: 335, ports: '해당 없음', compatibility: 'Apple 기기 (AirPlay)' }), { predecessorId: 'homepod-mini-1st-gen', prices: [catalogPrice(149, 'https://www.apple.com/newsroom/2026/10/apple-announces-the-next-generation-of-homepod-mini/')] }),
  catalogDevice('homepod-1st-gen', 'HomePod', 'home', 'full', 'Apple A8', 'A8', '2018-02', 'https://www.apple.com/newsroom/2018/01/homepod-arrives-february-9-available-to-order-this-friday/', catalogSpec('HomePod', [
    ['오디오', 'High-excursion woofer + 7 beam-forming tweeters'], ['Siri', 'Siri'], ['AirPlay', 'Multiroom'], ['마이크', '6-mic array'],
    ['공간 인식', 'Room sensing'], ['Wi-Fi', 'Wi-Fi'], ['Bluetooth', 'Bluetooth 5.0'], ['출처', 'Apple Newsroom'],
  ], { chip: 'Apple A8', audio: 'Spatial Audio · room sensing', connectivity: 'Wi-Fi · Bluetooth · AirPlay', ports: '해당 없음', battery_hours: null, weight_g: 2500, compatibility: 'Apple 기기 (AirPlay)' })),
  catalogDevice('homepod-2nd-gen', 'HomePod (2nd generation)', 'home', 'full', 'Apple S7', 'S7', '2023-01', 'https://www.apple.com/newsroom/2023/01/apple-introduces-the-new-homepod-with-breakthrough-sound-and-intelligence/', catalogSpec('HomePod', [
    ['오디오', 'woofers + full-range drivers'], ['Siri', 'Siri'], ['AirPlay', 'Multiroom · stereo pair · surround'], ['마이크', '7-mic array'],
    ['센서', 'temperature · humidity'], ['Wi-Fi', 'Wi-Fi'], ['Bluetooth', 'Bluetooth'], ['가격', '$299'], ['색상', 'White · Midnight'],
  ], { chip: 'Apple S7 + U1', audio: 'Spatial Audio · Room sensing · Sound Recognition', connectivity: 'Wi-Fi 4 (802.11n) · Bluetooth 5.0 · Thread · Ultra Wideband', weight_g: 2300, ports: '해당 없음', compatibility: 'Apple 기기 (AirPlay)' }), { predecessorId: 'homepod-1st-gen', prices: [catalogPrice(299, 'https://www.apple.com/newsroom/2023/01/apple-introduces-the-new-homepod-with-breakthrough-sound-and-intelligence/')] }),
];
