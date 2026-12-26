import { subLineupLabel } from '../data/group-meta';
import productImageIds from '../data/image-ids.json';
import type { ComparisonGroup, Device } from '../schemas/device-types';
import { shortName } from './format';

export interface GroupTab {
  group: ComparisonGroup;
  label: string;
  count: number;
  href: string | null;
}

export interface PickerOption {
  id: string;
  name: string;
  shortName: string;
  predecessor: string;
}

export interface PickerSection {
  sub: string;
  label: string;
  options: PickerOption[];
}

export const productImageSet = new Set<string>(productImageIds);

/** 단일 그룹 모델 목록으로 비교 페이지 피커 섹션을 구성한다. */
export function buildPickerSections(group: ComparisonGroup, groupModels: Device[]): PickerSection[] {
  const bySub = new Map<string, PickerOption[]>();
  for (const model of groupModels) {
    let options = bySub.get(model.sub_lineup);
    if (!options) {
      options = [];
      bySub.set(model.sub_lineup, options);
    }
    options.push({
      id: model.id,
      name: model.name,
      shortName: shortName(model.name, group),
      predecessor: model.predecessor_id ?? '',
    });
  }
  return [...bySub.entries()].map(([sub, options]) => ({
    sub,
    label: subLineupLabel(group, sub),
    options,
  }));
}
