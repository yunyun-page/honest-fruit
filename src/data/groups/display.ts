import type { Device } from '../../schemas/device-types';
import { catalogDevice, catalogPrice, catalogSource, catalogSpec } from '../catalog-helpers';

export const displayModels: Device[] = [
  catalogDevice('studio-display-2026', 'Studio Display', 'display', 'studio', '해당 없음', 'UNKNOWN', '2026-03', 'https://www.apple.com/studio-display/specs/', catalogSpec('Display', [
    ['패널', '27" 5K Retina'], ['해상도', '5120×2880 (218 ppi)'], ['밝기', '600 nits'], ['주사율', '60Hz'], ['포트', 'Thunderbolt 5 ×2 + USB-C ×2'],
    ['카메라', 'Center Stage 1080p FaceTime HD'], ['마이크', '3-mic + speaker'], ['가격', '스탠드 포함 $1,599'],
  ], { display: '27" 5K Retina', resolution: '5120×2880', brightness_nits: 600, refresh_hz: 60, ports: 'Thunderbolt 5 · USB-C · 96W', compatibility: 'Mac (Thunderbolt 3 이상)' }), {
    sources: [catalogSource('Apple Studio Display Tech Specs', 'https://www.apple.com/studio-display/specs/'), catalogSource('Apple Newsroom Studio Display 2026', 'https://www.apple.com/newsroom/2026/03/apple-unveils-new-studio-display-and-all-new-studio-display-xdr/')],
    prices: [catalogPrice(1599, 'https://www.apple.com/newsroom/2026/03/apple-unveils-new-studio-display-and-all-new-studio-display-xdr/')],
  }),
  catalogDevice('studio-display-xdr-2026', 'Studio Display XDR', 'display', 'pro', '해당 없음', 'UNKNOWN', '2026-03', 'https://www.apple.com/studio-display-xdr/specs/', catalogSpec('Display', [
    ['패널', '27" 5K Retina XDR'], ['해상도', '5120×2880 (218 ppi)'], ['밝기', 'SDR 1000 nits · HDR 2000 nits'], ['주사율', '120Hz · Adaptive Sync'],
    ['포트', 'Thunderbolt 5 ×2 + USB-C ×2'], ['스탠드', 'tilt + height · nano-texture 선택'], ['가격', '스탠드 포함 $3,299'], ['카메라', 'Center Stage'],
  ], { display: '27" 5K Retina XDR', resolution: '5120×2880', brightness_nits: 1000, refresh_hz: 120, ports: 'Thunderbolt 5 · USB-C · 140W', compatibility: 'Mac (Thunderbolt 3 이상)' }), {
    chipTier: 'pro',
    sources: [catalogSource('Apple Studio Display XDR Tech Specs', 'https://www.apple.com/studio-display-xdr/specs/'), catalogSource('Apple Newsroom Studio Display XDR', 'https://www.apple.com/newsroom/2026/03/apple-unveils-new-studio-display-and-all-new-studio-display-xdr/')],
    prices: [catalogPrice(3299, 'https://www.apple.com/newsroom/2026/03/apple-unveils-new-studio-display-and-all-new-studio-display-xdr/')],
  }),
  catalogDevice('studio-display-2022', 'Studio Display (2022)', 'display', 'studio', '해당 없음', 'UNKNOWN', '2022-03', 'https://www.apple.com/newsroom/2022/03/apple-unveils-all-new-mac-studio-and-studio-display/', catalogSpec('Display', [
    ['패널', '27" 5K Retina'], ['해상도', '5120×2880'], ['밝기', '600 nits'], ['주사율', '60Hz'], ['포트', 'Thunderbolt · USB-C · 96W'],
    ['출시', '2022-03'], ['후속', 'Studio Display (2026)'], ['출처', 'Apple 뉴스룸'],
  ], { display: '27" 5K', resolution: '5120×2880', brightness_nits: 600, refresh_hz: 60, ports: 'Thunderbolt · USB-C · 96W', compatibility: 'Mac (Thunderbolt 3 이상)' })),
  catalogDevice('pro-display-xdr', 'Pro Display XDR', 'display', 'pro', '해당 없음', 'UNKNOWN', '2019-12', 'https://www.apple.com/newsroom/2019/06/apple-unveils-powerful-all-new-mac-pro-and-groundbreaking-pro-display-xdr/', catalogSpec('Display', [
    ['패널', '32" Retina 6K XDR'], ['해상도', '6016×3384 (218 ppi)'], ['밝기', 'SDR 1000 nits · HDR 1600 nits'], ['대비', '1,000,000:1'],
    ['주사율', '60Hz'], ['가격', '$4,999 · 스탠드 별도'], ['출처', 'Apple Newsroom'], ['후속', 'Studio Display XDR (2026)'],
  ], { display: '32" 6K XDR', resolution: '6016×3384', brightness_nits: 1000, refresh_hz: 60, ports: 'USB-C · Thunderbolt', compatibility: 'Mac (Thunderbolt 3 이상)' }), {
    prices: [catalogPrice(4999, 'https://www.apple.com/newsroom/2019/06/apple-unveils-powerful-all-new-mac-pro-and-groundbreaking-pro-display-xdr/')],
    discontinuedDate: '2026-03',
  }),
];
