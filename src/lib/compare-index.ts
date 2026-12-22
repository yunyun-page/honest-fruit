import {
  COMPARISON_GROUPS,
  defaultPairForGroup,
  GROUP_LABEL,
  models,
  modelsInGroup,
  subLineupLabel,
} from '../data/models';
import productImageIds from '../data/image-ids.json';
import type { ComparisonGroup } from '../schemas/device';
import { shortName } from './format';
import { defaultNewestReleaseByGroup } from './spec-builders';

export { defaultNewestReleaseByGroup };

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

export const groupTabs: GroupTab[] = COMPARISON_GROUPS.map((group) => {
  const pair = defaultPairForGroup(group);
  return {
    group,
    label: GROUP_LABEL[group],
    count: modelsInGroup(group).length,
    href: pair ? `/compare/${pair[0].id}-vs-${pair[1].id}` : null,
  };
});

export const predecessorMapJson: string = JSON.stringify(
  Object.fromEntries(models.map((m) => [m.id, m.predecessor_id ?? ''])),
);

export const pickerGroupsByCategory = new Map<ComparisonGroup, PickerSection[]>(
  COMPARISON_GROUPS.map((group) => {
    const bySub = new Map<string, PickerOption[]>();
    for (const model of modelsInGroup(group)) {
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
    const sections: PickerSection[] = [...bySub.entries()].map(([sub, options]) => ({
      sub,
      label: subLineupLabel(group, sub),
      options,
    }));
    return [group, sections];
  }),
);
