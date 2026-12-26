import type { Device } from '../schemas/device-types';
import { accessoriesModels } from './groups/accessories';
import { airpodsModels } from './groups/airpods';
import { airtagModels } from './groups/airtag';
import { displayModels } from './groups/display';
import { homeModels } from './groups/home';
import { siliconModels } from './groups/silicon';
import { tvModels } from './groups/tv';
import { visionModels } from './groups/vision';

export { catalogSource } from './catalog-helpers';

/** 신규 라인업(기존 Mac·iPhone·iPad·Watch 외) 공통 스펙 데이터. 원본 순서를 유지한다. */
export const catalogModels: Device[] = [
  ...airpodsModels,
  ...displayModels,
  ...tvModels,
  ...homeModels,
  ...visionModels,
  ...airtagModels,
  ...accessoriesModels,
  ...siliconModels,
];
