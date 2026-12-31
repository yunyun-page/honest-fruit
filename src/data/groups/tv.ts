import type { Device } from '../../schemas/device-types';
import { catalogDevice, catalogPrice, catalogSource, catalogSpec } from '../catalog-helpers';

const tvShared: [string, string][] = [
  ['해상도', '4K HDR'], ['비디오', 'Dolby Vision · HDR10 · HLG'], ['오디오', 'Dolby Atmos · FLAC · Dolby Digital Plus'],
  ['포트', 'Gigabit Ethernet · HDMI'], ['리모트', 'Siri Remote'], ['연결', 'Wi-Fi · Bluetooth · Thread'],
];

export const tvModels: Device[] = [
  catalogDevice('apple-tv-4k-4th-gen', 'Apple TV 4K (4th generation)', 'tv', '4k', 'Apple A19', 'A19', '2026-10', 'https://www.apple.com/apple-tv-4k/specs/', catalogSpec('TV', [
    ...tvShared, ['칩', 'Apple A19'], ['용량', '128GB'], ['Wi-Fi', 'Wi-Fi 7'], ['가격', '$299'],
  ], { chip: 'Apple A19', connectivity: 'Wi-Fi 7 · Gigabit Ethernet · Bluetooth 6 · Thread', display: '4K HDR', resolution: '4K HDR', audio: 'Dolby Atmos · FLAC · Dolby Digital Plus', ports: 'Gigabit Ethernet · HDMI 2.1', compatibility: 'TV (HDMI 입력)' }), {
    predecessorId: 'apple-tv-4k-3rd-gen',
    prices: [catalogPrice(299, 'https://www.apple.com/newsroom/2026/10/apple-unveils-the-new-apple-tv-4k/')],
    sources: [catalogSource('Apple TV 4K Tech Specs', 'https://www.apple.com/apple-tv-4k/specs/'), catalogSource('Apple Newsroom Apple TV 4K 2026', 'https://www.apple.com/newsroom/2026/10/apple-unveils-the-new-apple-tv-4k/')],
  }),
  catalogDevice('apple-tv-4k-3rd-gen', 'Apple TV 4K (3rd generation)', 'tv', '4k', 'Apple A15 Bionic', 'A15', '2022-10', 'https://www.apple.com/newsroom/2022/10/apple-introduces-the-powerful-next-generation-apple-tv-4k/', catalogSpec('TV', [
    ...tvShared, ['칩', 'A15 Bionic'], ['용량', '64GB / 128GB'], ['Wi-Fi', 'Wi-Fi + Ethernet'], ['가격(출시)', '$129'],
  ], { chip: 'Apple A15 Bionic', connectivity: 'Wi-Fi · Gigabit Ethernet · Bluetooth · Thread', display: '4K HDR', resolution: '4K HDR', audio: 'Dolby Atmos · FLAC · Dolby Digital Plus', ports: 'Gigabit Ethernet · HDMI 2.1', compatibility: 'TV (HDMI 입력)' }), { predecessorId: 'apple-tv-4k-2nd-gen', prices: [catalogPrice(129, 'https://www.apple.com/newsroom/2022/10/apple-introduces-the-powerful-next-generation-apple-tv-4k/')] }),
  catalogDevice('apple-tv-4k-2nd-gen', 'Apple TV 4K (2nd generation)', 'tv', '4k', 'Apple A12 Bionic', 'A12', '2021-04', 'https://www.apple.com/newsroom/2021/04/apple-unveils-the-next-generation-of-apple-tv-4k/', catalogSpec('TV', [
    ...tvShared, ['칩', 'A12 Bionic'], ['용량', '32GB / 64GB'], ['Wi-Fi', 'Wi-Fi 5 + Ethernet'], ['가격(출시)', '$179'],
  ], { chip: 'Apple A12 Bionic', connectivity: 'Wi-Fi 5 · Gigabit Ethernet · Bluetooth', display: '4K HDR', resolution: '4K HDR', audio: 'Dolby Atmos · FLAC · Dolby Digital Plus', ports: 'Gigabit Ethernet · HDMI', compatibility: 'TV (HDMI 입력)' }), { predecessorId: 'apple-tv-4k-1st-gen', prices: [catalogPrice(179, 'https://www.apple.com/newsroom/2021/04/apple-unveils-the-next-generation-of-apple-tv-4k/')] }),
  catalogDevice('apple-tv-4k-1st-gen', 'Apple TV 4K (1st generation)', 'tv', '4k', 'Apple A10 Fusion', 'A10', '2017-09', 'https://www.apple.com/apple-tv-4k/', catalogSpec('TV', [
    ...tvShared, ['칩', 'A10 Fusion'], ['용량', '32GB'], ['Wi-Fi', 'Wi-Fi 5 + Ethernet'], ['출시', '2017-09'],
  ], { chip: 'Apple A10 Fusion', connectivity: 'Wi-Fi 5 · Gigabit Ethernet · Bluetooth', display: '4K HDR', resolution: '4K HDR', audio: 'Dolby Atmos · FLAC · Dolby Digital Plus', ports: 'Gigabit Ethernet · HDMI', compatibility: 'TV (HDMI 입력)', weight_g: 425 }), { discontinuedDate: '2021-04' }),
  catalogDevice('apple-tv-hd', 'Apple TV HD', 'tv', 'hd', 'Apple A8', 'A8', '2015-10', 'https://www.apple.com/apple-tv-4k/', catalogSpec('TV', [
    ['해상도', '1080p'], ['비디오', 'H.264 · H.263'], ['오디오', 'Dolby Digital 5.1'], ['포트', 'HDMI · Ethernet'], ['Wi-Fi', 'Wi-Fi 4'],
    ['리모트', 'Siri Remote'], ['용량', '32GB'], ['출처', 'Apple 공식'],
  ], { chip: 'Apple A8', display: '1080p', resolution: '1080p', audio: 'Dolby Digital 5.1', ports: 'HDMI · Ethernet', connectivity: 'Wi-Fi 4 · Bluetooth · Ethernet', compatibility: 'TV (HDMI 입력)', weight_g: 425 }), { discontinuedDate: '2022-10' }),
];
// 가격 출처는 스펙 페이지가 아니라 가격을 명시한 Apple 뉴스룸 발표로 연결한다(생성 시점에 명시).
// Apple TV HD 출시 가격은 2021년 지원 문서가 아닌 Apple 뉴스룸 동시 발표 기준으로 분리 검증 중이라 등록하지 않는다.
