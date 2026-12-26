import type { ComparisonGroup, Device, SummaryItem } from '../schemas/device-types';

function attachSummaries(rawModels: Device[], groupSummaries?: Record<string, SummaryItem[]>): Device[] {
  return rawModels.map((model) => ({
    ...model,
    summary: groupSummaries?.[model.id] ?? (('facts' in model) ? (model as { facts?: SummaryItem[] }).facts ?? [] : []),
  }));
}

async function fetchGroupModels(group: ComparisonGroup): Promise<Device[]> {
  switch (group) {
    case 'macbook': {
      const [{ macbookModels }, { macbookSummaries }] = await Promise.all([
        import('./groups/macbook'),
        import('./summaries/macbook'),
      ]);
      return attachSummaries(macbookModels, macbookSummaries);
    }
    case 'mac-mini': {
      const [{ macMiniModels }, { macMiniSummaries }] = await Promise.all([
        import('./groups/mac-mini'),
        import('./summaries/mac-mini'),
      ]);
      return attachSummaries(macMiniModels, macMiniSummaries);
    }
    case 'mac-studio': {
      const [{ macStudioModels }, { macStudioSummaries }] = await Promise.all([
        import('./groups/mac-studio'),
        import('./summaries/mac-studio'),
      ]);
      return attachSummaries(macStudioModels, macStudioSummaries);
    }
    case 'mac-pro': {
      const [{ macProModels }, { macProSummaries }] = await Promise.all([
        import('./groups/mac-pro'),
        import('./summaries/mac-pro'),
      ]);
      return attachSummaries(macProModels, macProSummaries);
    }
    case 'imac': {
      const [{ imacModels }, { imacSummaries }] = await Promise.all([
        import('./groups/imac'),
        import('./summaries/imac'),
      ]);
      return attachSummaries(imacModels, imacSummaries);
    }
    case 'iphone': {
      const [{ iphoneModels }, { iphoneSummaries }] = await Promise.all([
        import('./groups/iphone'),
        import('./summaries/iphone'),
      ]);
      return attachSummaries(iphoneModels, iphoneSummaries);
    }
    case 'ipad': {
      const [{ ipadModels }, { ipadSummaries }] = await Promise.all([
        import('./groups/ipad'),
        import('./summaries/ipad'),
      ]);
      return attachSummaries(ipadModels, ipadSummaries);
    }
    case 'watch': {
      const [{ watchModels }, { watchSummaries }] = await Promise.all([
        import('./groups/watch'),
        import('./summaries/watch'),
      ]);
      return attachSummaries(watchModels, watchSummaries);
    }
    case 'airpods': {
      const { airpodsModels } = await import('./groups/airpods');
      return attachSummaries(airpodsModels);
    }
    case 'display': {
      const { displayModels } = await import('./groups/display');
      return attachSummaries(displayModels);
    }
    case 'tv': {
      const { tvModels } = await import('./groups/tv');
      return attachSummaries(tvModels);
    }
    case 'home': {
      const { homeModels } = await import('./groups/home');
      return attachSummaries(homeModels);
    }
    case 'vision': {
      const { visionModels } = await import('./groups/vision');
      return attachSummaries(visionModels);
    }
    case 'airtag': {
      const { airtagModels } = await import('./groups/airtag');
      return attachSummaries(airtagModels);
    }
    case 'accessories': {
      const { accessoriesModels } = await import('./groups/accessories');
      return attachSummaries(accessoriesModels);
    }
    case 'silicon': {
      const { siliconModels } = await import('./groups/silicon');
      return attachSummaries(siliconModels);
    }
  }
}

const groupModelsCache = new Map<ComparisonGroup, Promise<Device[]>>();

/**
 * 지정한 ComparisonGroup의 모델 데이터(요약 포함)만 동적으로 로드한다.
 * 각 분기가 정적 문자열 import()를 사용하므로 Vite/Rollup이 그룹별 서버 청크로 분리한다.
 */
export function loadGroupModels(group: ComparisonGroup): Promise<Device[]> {
  let pending = groupModelsCache.get(group);
  if (!pending) {
    pending = fetchGroupModels(group).catch((error) => {
      groupModelsCache.delete(group);
      throw error;
    });
    groupModelsCache.set(group, pending);
  }
  return pending;
}
