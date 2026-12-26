import { COMPARISON_GROUPS, modelsInGroup } from '../data/models';
import { GROUP_TABS } from '../data/compare-routing-index';
import type { ComparisonGroup } from '../schemas/device-types';
import {
  buildPickerSections,
  productImageSet,
  type GroupTab,
  type PickerOption,
  type PickerSection,
} from './compare-picker';
import { defaultNewestReleaseByGroup } from './spec-builders';

export {
  buildPickerSections,
  defaultNewestReleaseByGroup,
  productImageSet,
  type GroupTab,
  type PickerOption,
  type PickerSection,
};

export const groupTabs: GroupTab[] = GROUP_TABS;

export const pickerGroupsByCategory = new Map<ComparisonGroup, PickerSection[]>(
  COMPARISON_GROUPS.map((group) => [group, buildPickerSections(group, modelsInGroup(group))]),
);
