import { WIFI_7 } from '../schemas/device-types';
import { formatStorage, sortByDifference, type ShareMetric } from './compare';

export interface Verdict {
  headline: string;
  points: string[];
  workload: string[];
}

export interface WorkloadFacts {
  name: string;
  maxRam: number | null;
  bandwidth: number | null;
  maxDisplays: number | null;
  wifi: string | null;
  baseSsd: number | null;
}

/**
 * 공식 사양 수치만으로 판정 문장을 만든다.
 * 주관적 점수·가중치를 만들지 않고, 우위 항목 개수와 차이만 나열한다.
 */
export function buildVerdict(aName: string, bName: string, metrics: ShareMetric[], workload: string[] = []): Verdict {
  const decided = metrics.filter((metric) => metric.winner === 'a' || metric.winner === 'b');
  const ties = metrics.filter((metric) => metric.winner === 'tie').length;
  const aWins = decided.filter((metric) => metric.winner === 'a').length;
  const bWins = decided.filter((metric) => metric.winner === 'b').length;

  let headline: string;
  if (decided.length === 0 && ties === 0) {
    headline = '비교 가능한 공식 수치가 아직 없습니다.';
  } else if (decided.length === 0) {
    headline = '비교 가능한 공식 수치가 모두 동일합니다.';
  } else {
    const parts: string[] = [];
    if (aWins > 0) parts.push(`${aName} 우위 ${aWins}개`);
    if (bWins > 0) parts.push(`${bName} 우위 ${bWins}개`);
    if (ties > 0) parts.push(`동일 ${ties}개`);
    headline = `공식 수치 기준 ${parts.join(' · ')}`;
  }

  const performance = sortByDifference(
    metrics.filter((metric) => (metric.winner === 'a' || metric.winner === 'b') && metric.format !== 'price'),
  ).slice(0, 3);

  const points = performance.map((metric) => {
    const winnerName = metric.winner === 'a' ? aName : bName;
    return `${metric.label}: ${metric.aText} vs ${metric.bText} — ${winnerName} ${metric.deltaText}`;
  });

  const price = metrics.find((metric) => metric.format === 'price' && (metric.winner === 'a' || metric.winner === 'b'));
  if (price) {
    const winnerName = price.winner === 'a' ? aName : bName;
    points.push(`${price.label}: ${price.aText} vs ${price.bText} — ${winnerName} 쪽이 ${price.deltaText}`);
  }

  return { headline, points, workload };
}

/**
 * 확인된 사양이 있는 항목만으로 용도별 판단 보조 문장을 만든다.
 * 한쪽이라도 미확인이면 해당 문장을 생성하지 않는다.
 */
export function buildWorkloadNotes(a: WorkloadFacts, b: WorkloadFacts): string[] {
  const notes: string[] = [];

  if (a.bandwidth != null && b.bandwidth != null && a.bandwidth !== b.bandwidth) {
    const winner = a.bandwidth > b.bandwidth ? a : b;
    const loser = winner === a ? b : a;
    // 대역폭 승자가 RAM도 같거나 클 때만 함께 언급한다. 반대면 오해를 만든다.
    const ramNote = winner.maxRam != null && loser.maxRam != null && winner.maxRam >= loser.maxRam && winner.maxRam !== loser.maxRam
      ? `, 최대 RAM ${winner.maxRam} GB`
      : '';
    notes.push(`로컬 LLM·대용량 모델: ${winner.name} 유리 (메모리 대역폭 ${winner.bandwidth} GB/s${ramNote})`);
  }

  if (a.maxDisplays != null && b.maxDisplays != null && a.maxDisplays !== b.maxDisplays && Math.max(a.maxDisplays, b.maxDisplays) >= 3) {
    const winner = a.maxDisplays > b.maxDisplays ? a : b;
    notes.push(`외장 디스플레이 3대 이상: ${winner.name} (최대 ${winner.maxDisplays}대)`);
  }

  const aWifi7 = a.wifi === WIFI_7;
  const bWifi7 = b.wifi === WIFI_7;
  if (aWifi7 !== bWifi7) {
    notes.push(`Wi-Fi 7: ${aWifi7 ? a.name : b.name}`);
  }

  if (a.baseSsd != null && b.baseSsd != null && a.baseSsd !== b.baseSsd) {
    const winner = a.baseSsd > b.baseSsd ? a : b;
    notes.push(`기본 저장공간: ${winner.name} (${formatStorage(Math.max(a.baseSsd, b.baseSsd))})`);
  }

  return notes;
}
