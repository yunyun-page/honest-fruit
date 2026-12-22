import { DeviceSchema, isMacDevice, type ComparisonGroup, type Device, type SummaryItem } from '../schemas/device';
import { catalogModels } from './catalog';
import { imacModels } from './groups/imac';
import { ipadModels } from './groups/ipad';
import { iphoneModels } from './groups/iphone';
import { macMiniModels } from './groups/mac-mini';
import { macProModels } from './groups/mac-pro';
import { macStudioModels } from './groups/mac-studio';
import { macbookModels } from './groups/macbook';
import { watchModels } from './groups/watch';
import { summaries } from './summaries';

/**
 * 전체 모델 데이터셋 조립 + 조회(기본쌍) 로직.
 * 원본 데이터는 groups/(Mac·iPhone·iPad·Watch)와 catalog.ts(나머지 그룹),
 * 생성 헬퍼는 model-helpers.ts에 있다.
 * 아래 조립 순서는 분리 전 sourceModels 배열 순서를 그대로 유지한다(세대 코호트별 배치).
 */
const sourceModels: Device[] = [
  ...macbookModels.slice(0, 12),
  ...macMiniModels.slice(0, 4),
  ...macProModels,
  ...macStudioModels.slice(0, 4),
  ...imacModels.slice(0, 2),
  ...iphoneModels,
  ...ipadModels.slice(0, 16),
  ...watchModels.slice(0, 6),
  ...macbookModels.slice(12, 14),
  ...macMiniModels.slice(4, 5),
  ...imacModels.slice(2, 3),
  ...macStudioModels.slice(4, 6),
  ...macbookModels.slice(14, 25),
  ...macMiniModels.slice(5, 7),
  ...macStudioModels.slice(6, 8),
  ...macbookModels.slice(25, 34),
  ...imacModels.slice(3, 4),
  ...macbookModels.slice(34, 36),
  ...ipadModels.slice(16, 22),
  ...watchModels.slice(6, 11),
  ...catalogModels,
];

export const models = sourceModels.map((model) => DeviceSchema.parse({
  ...model,
  summary: summaries[model.id] ?? (('facts' in model) ? (model as { facts?: SummaryItem[] }).facts ?? [] : []),
}));
export const modelsById = new Map(models.map((model) => [model.id, model]));
export const modelsByGroup = new Map<ComparisonGroup, Device[]>();
for (const model of models) {
  let list = modelsByGroup.get(model.comparison_group);
  if (!list) {
    list = [];
    modelsByGroup.set(model.comparison_group, list);
  }
  list.push(model);
}

export const COMPARISON_GROUPS = ['macbook', 'mac-mini', 'mac-studio', 'mac-pro', 'imac', 'iphone', 'ipad', 'watch', 'airpods', 'display', 'tv', 'home', 'vision', 'airtag', 'accessories', 'silicon'] as const;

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

export function modelsInGroup(group: ComparisonGroup): Device[] {
  return modelsByGroup.get(group) ?? [];
}

/** 동률일 때 우선할 라인업·등급. 숫자가 작을수록 주력. */
const SUB_LINEUP_PRIORITY: Record<string, number> = {
  pro: 0, ultra: 0, air: 1, series: 1, studio: 1, imac: 1,
  mini: 2, base: 3, neo: 3, e: 4, se: 4,
};
const CHIP_TIER_PRIORITY: Record<string, number> = { pro: 0, max: 1, ultra: 2, base: 3, se: 4 };
/** 칩 세대 파싱. 계열(A/M/S/H…)이 다르면 세대 숫자를 서로 비교하지 않는다(A18 vs M5). */
const generationOf = (model: Device) => {
  const match = /^([A-Z]+)(\d+)$/.exec(model.chip_generation);
  return match ? { family: match[1], number: Number(match[2]) } : null;
};

/**
 * 같은 슬롯 판별: 그룹·서브라인업·칩 등급이 같고, Mac은 화면 크기까지 같은 모델만
 * 직전/다음 세대로 취급한다. 슬롯이 다르면 세대 숫자만으로 비교쌍을 만들지 않는다.
 */
const isSameSlot = (a: Device, b: Device): boolean => {
  if (a.comparison_group !== b.comparison_group || a.sub_lineup !== b.sub_lineup || a.chip_tier !== b.chip_tier) return false;
  if (isMacDevice(a) && isMacDevice(b)) return a.screen_size_inch === b.screen_size_inch;
  return true;
};

/** 같은 슬롯에서 세대 숫자 기준 offset 세대 떨어진 모델(직전 세대 등). */
const slotRelative = (model: Device, offset: number): Device | undefined => {
  const generation = generationOf(model);
  if (!generation) return undefined;
  return models.find((candidate) => candidate.id !== model.id
    && isSameSlot(model, candidate)
    && generationOf(candidate)?.family === generation.family
    && generationOf(candidate)?.number === generation.number + offset);
};

/**
 * 모델 하나의 기본 비교쌍.
 * 1) 명시된 직전 세대(N-1) → 2) 같은 슬롯의 직전 세대 → 3) 같은 슬롯의 다음 세대(최초 세대용) →
 * 4) 칩 세대가 없는 카탈로그 제품끼리 같은 서브라인업의 다른 모델 → 그 외에는 쌍을 만들지 않는다.
 * 임의의 다른 모델과 비교쌍을 만들면 홈 링크·사이트맵·OG 이미지에 의미 없는 조합이 노출된다.
 */
type DefaultPair = [Device, Device];
/** 데이터셋은 모듈 로드 후 불변이므로 기본쌍 계산 결과를 모델 id 기준으로 메모이제이션한다. */
const defaultPairCache = new Map<string, DefaultPair | undefined>();

function computeDefaultPairForModel(model: Device): DefaultPair | undefined {
  const predecessor = matchPredecessor(model);
  if (predecessor) return [model, predecessor];
  const successor = slotRelative(model, 1);
  if (successor) return [model, successor];
  // 명시된 직전 세대 체인에서 이 모델을 가리키는 후속 모델이 있으면 그 모델과 비교한다(세대가 건너뛴 경우).
  const chainSuccessor = models.find((candidate) => candidate.predecessor_id === model.id && candidate.comparison_group === model.comparison_group);
  if (chainSuccessor) return [model, chainSuccessor];
  if (!generationOf(model)) {
    const sibling = modelsInGroup(model.comparison_group)
      .filter((candidate) => candidate.id !== model.id && candidate.sub_lineup === model.sub_lineup && !generationOf(candidate))
      .sort((a, b) => b.release_date.localeCompare(a.release_date) || a.id.localeCompare(b.id))[0];
    if (sibling) return [model, sibling];
  }
  // 그룹에 모델이 1개뿐이면 같은 칩 세대·등급의 다른 그룹 모델과 비교한다(예: Mac Pro ↔ Mac Studio).
  // 비교 페이지는 이 기본쌍에 한해 그룹 간 조합을 허용한다.
  if (modelsInGroup(model.comparison_group).length === 1) {
    const counterpart = models.find((candidate) => candidate.id !== model.id
      && candidate.chip_generation === model.chip_generation
      && candidate.chip_tier === model.chip_tier);
    if (counterpart) return [model, counterpart];
  }
  return undefined;
}

export function defaultPairForModel(model: Device): DefaultPair | undefined {
  if (!defaultPairCache.has(model.id)) defaultPairCache.set(model.id, computeDefaultPairForModel(model));
  return defaultPairCache.get(model.id);
}

const defaultPairForGroupCache = new Map<ComparisonGroup, DefaultPair | undefined>();

/** 그룹별 기본 비교쌍(최신 모델부터 탐색해 쌍이 만들어지는 첫 모델 → 동일 슬롯 N-1). */
export function defaultPairForGroup(group: ComparisonGroup): DefaultPair | undefined {
  if (defaultPairForGroupCache.has(group)) return defaultPairForGroupCache.get(group);
  const sorted = [...modelsInGroup(group)].sort((a, b) =>
    b.release_date.localeCompare(a.release_date)
    || ((generationOf(b)?.family === generationOf(a)?.family)
      ? (generationOf(b)?.number ?? 0) - (generationOf(a)?.number ?? 0)
      : 0)
    || (SUB_LINEUP_PRIORITY[a.sub_lineup] ?? 9) - (SUB_LINEUP_PRIORITY[b.sub_lineup] ?? 9)
    || (CHIP_TIER_PRIORITY[a.chip_tier] ?? 9) - (CHIP_TIER_PRIORITY[b.chip_tier] ?? 9)
    || a.id.localeCompare(b.id),
  );
  let result: DefaultPair | undefined;
  for (const candidate of sorted) {
    const pair = defaultPairForModel(candidate);
    if (pair) { result = pair; break; }
  }
  defaultPairForGroupCache.set(group, result);
  return result;
}

export function matchPredecessor(model: Device): Device | undefined {
  if (model.predecessor_id) return modelsById.get(model.predecessor_id);
  return slotRelative(model, -1);
}