import type { SummaryItem } from '../schemas/device-types';
import { imacSummaries } from './summaries/imac';
import { ipadSummaries } from './summaries/ipad';
import { iphoneSummaries } from './summaries/iphone';
import { macMiniSummaries } from './summaries/mac-mini';
import { macProSummaries } from './summaries/mac-pro';
import { macStudioSummaries } from './summaries/mac-studio';
import { macbookSummaries } from './summaries/macbook';
import { watchSummaries } from './summaries/watch';

/** 모델별 핵심 요약(공식 사양 사실만). 그룹별 모듈을 합쳐 기존 export를 유지한다. */
export const summaries: Record<string, SummaryItem[]> = {
  ...macbookSummaries,
  ...macMiniSummaries,
  ...macStudioSummaries,
  ...macProSummaries,
  ...imacSummaries,
  ...iphoneSummaries,
  ...ipadSummaries,
  ...watchSummaries,
};
