import { isCatalogDevice, type Device, type SummaryItem } from '../schemas/device-types';

/** 모델 목록에 요약(summary) 배열을 붙이고, 없는 카탈로그 기기는 facts 필드로 폴백한다. */
export function attachSummaries(rawModels: Device[], groupSummaries?: Record<string, SummaryItem[]>): Device[] {
  return rawModels.map((model) => ({
    ...model,
    summary: groupSummaries?.[model.id] ?? (isCatalogDevice(model) ? model.facts ?? [] : []),
  }));
}
