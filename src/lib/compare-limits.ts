/** 비교 선택 최대 개수. 2대는 기존 1:1 비교 URL, 3~4대는 다중 비교 URL을 사용한다. */
export const MAX_COMPARE_ITEMS = 4;

export const DEVICE_BADGE_LABELS = ['기기 A', '기기 B', '기기 C', '기기 D'] as const;

export const deviceBadgeLabel = (index: number): string =>
  DEVICE_BADGE_LABELS[index] ?? `기기 ${index + 1}`;

/**
 * 선택한 기기 ID 목록에 맞는 비교 URL을 만든다.
 * - 2대: 기존 1:1 SEO 페이지 `/compare/[pair]` 유지
 * - 3~4대: 다중 비교 페이지 `/compare/multi?ids=...`
 */
export function buildCompareHref(ids: readonly string[]): string | null {
  if (ids.length < 2 || ids.length > MAX_COMPARE_ITEMS) return null;
  if (ids.length === 2) return `/compare/${ids[0]}-vs-${ids[1]}`;
  return `/compare/multi?ids=${ids.join(',')}`;
}
