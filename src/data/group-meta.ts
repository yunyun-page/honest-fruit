import type { ComparisonGroup } from '../schemas/device-types';

export const COMPARISON_GROUPS = [
  'macbook',
  'mac-mini',
  'mac-studio',
  'mac-pro',
  'imac',
  'iphone',
  'ipad',
  'watch',
  'airpods',
  'display',
  'tv',
  'home',
  'vision',
  'airtag',
  'accessories',
  'silicon',
] as const;

export const GROUP_LABEL: Record<ComparisonGroup, string> = {
  macbook: 'MacBook',
  'mac-mini': 'Mac mini',
  'mac-studio': 'Mac Studio',
  'mac-pro': 'Mac Pro',
  imac: 'iMac',
  iphone: 'iPhone',
  ipad: 'iPad',
  watch: 'Watch',
  airpods: 'AirPods',
  display: 'Display',
  tv: 'TV',
  home: 'Home',
  vision: 'Vision',
  airtag: 'AirTag',
  accessories: '액세서리',
  silicon: 'Silicon',
};

export const SUB_LINEUP_LABEL: Record<string, string> = {
  pro: 'Pro',
  air: 'Air',
  neo: 'Neo',
  mini: 'Mini',
  studio: 'Studio',
  max: 'Max',
  imac: 'iMac',
  base: '기본형',
  e: 'e',
  ultra: 'Ultra',
  series: 'Series',
  se: 'SE',
  full: 'HomePod',
  '4k': '4K',
  hd: 'HD',
  keyboard: '키보드',
  trackpad: '트랙패드',
  mouse: '마우스',
  wireless: '무선',
  duo: 'Duo',
  m: 'Mac',
  a: 'Apple Silicon',
  s: 'Watch SiP',
  // Display uses pro/studio; AirPods uses pro/base/max; Vision uses pro/air.
};

/** 그룹별로 같은 sub_lineup 키가 다른 제품을 뜻할 때 표시명을 보정한다. */
export function subLineupLabel(group: ComparisonGroup, sub: string): string {
  if (group === 'mac-mini' && sub === 'mini') return 'Mac mini';
  if (group === 'mac-studio' && sub === 'studio') return 'Mac Studio';
  if (group === 'home' && sub === 'mini') return 'HomePod mini';
  if (group === 'home' && sub === 'full') return 'HomePod';
  if (group === 'display' && sub === 'studio') return 'Studio Display';
  if (group === 'display' && sub === 'pro') return 'Pro Display';
  if (group === 'accessories' && sub === 'keyboard') return '키보드';
  if (group === 'accessories' && sub === 'trackpad') return '트랙패드';
  if (group === 'accessories' && sub === 'mouse') return '마우스';
  return SUB_LINEUP_LABEL[sub] ?? sub;
}
