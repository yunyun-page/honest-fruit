import type { Device } from '../../schemas/device-types';
import { catalogDevice, catalogPrice, catalogSpec } from '../catalog-helpers';

export const visionModels: Device[] = [
  catalogDevice('vision-pro-m3', 'Apple Vision Pro (M3)', 'vision', 'pro', 'Apple M3', 'M3', '2024-02', 'https://www.apple.com/apple-vision-pro/specs/', catalogSpec('Vision', [
    ['칩', 'Apple M3 + R1'], ['디스플레이', '3D micro-OLED'], ['주사율', '90 / 96 / 100 / 120Hz'], ['배터리', '최대 2.5h · 동영상 3h'],
    ['카메라', '12MP ×2'], ['센서', 'IMU · LiDAR · flicker · ambient light'], ['오디오', 'Spatial Audio'], ['가격', '$3,499'], ['기억용량', '256GB / 512GB / 1TB'],
  ], { chip: 'Apple M3 + R1', display: '3D', refresh_hz: 120, battery_hours: 2.5, weight_g: 600, audio: 'Spatial Audio with dynamic head tracking', connectivity: 'Wi-Fi 6E · Bluetooth 5.3', compatibility: 'Apple 기기' }), { chipTier: 'pro', prices: [catalogPrice(3499, 'https://www.apple.com/newsroom/2024/01/apple-vision-pro-available-in-the-us-on-february-2/')] }),
  catalogDevice('vision-pro-m5', 'Apple Vision Pro (M5)', 'vision', 'pro', 'Apple M5', 'M5', '2025-10', 'https://www.apple.com/newsroom/2025/10/apple-vision-pro-upgraded-with-the-m5-chip-and-dual-knit-band/', catalogSpec('Vision', [
    ['칩', 'Apple M5 + R1'], ['디스플레이', '3D'], ['배터리', '최대 2.5h · 동영상 3h'], ['밴드', 'Dual Knit Band'], ['가격', '$3,499'],
    ['기억용량', '256GB / 512GB / 1TB'], ['카메라', '12MP ×2'], ['센서', 'IMU · Optic ID · flicker · ambient light'],
  ], { chip: 'Apple M5 + R1', display: '3D', refresh_hz: 120, battery_hours: 2.5, weight_g: 600, audio: 'Spatial Audio', connectivity: 'Wi-Fi · Bluetooth', compatibility: 'Apple 기기' }), { chipTier: 'pro', predecessorId: 'vision-pro-m3', prices: [catalogPrice(3499, 'https://www.apple.com/newsroom/2025/10/apple-vision-pro-upgraded-with-the-m5-chip-and-dual-knit-band/')] }),
];
