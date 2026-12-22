import { UNMEASURED_LABEL, type Device } from '../schemas/device-types';

export type Polarity = 'higher' | 'lower' | 'neutral';
export type Winner = 'a' | 'b' | 'tie';

export interface ShareRow {
  label: string;
  a: number | null;
  b: number | null;
  unit: string;
  polarity: Polarity;
  /** 저장공간은 GB→TB, 가격은 통화 기호를 붙여 표시한다. */
  format?: 'storage' | 'price';
}

export interface ShareMetric extends ShareRow {
  aText: string;
  bText: string;
  aRatio: number;
  bRatio: number;
  winner: Winner | null;
  deltaText: string;
  /** 단위에 좌우되지 않는 상대 차이 크기(log 비율). 카드 정렬용. */
  score: number;
}

type PriceEntry = Device['pricing']['prices'][number];

const numberText = (value: number) => value.toLocaleString('ko-KR');

export function formatStorage(valueGb: number): string {
  if (valueGb >= 1000) {
    const tb = valueGb / 1000;
    return `${Number.isInteger(tb) ? tb : tb.toFixed(1)} TB`;
  }
  return `${numberText(valueGb)} GB`;
}

export function priceTypeLabel(price: PriceEntry): string {
  if (price.price_type === 'launch_msrp') return '출시가';
  if (price.price_type === 'current_msrp') return '현재가';
  return '교육가';
}

export function moneySymbol(currency: string): string {
  return currency === 'USD' ? 'US$' : '₩';
}

export function formatMoney(value: number, currency: string): string {
  return `${moneySymbol(currency)}${numberText(value)}`;
}

export function formatAsOf(date: string): string {
  return date.replaceAll('-', '.');
}

/**
 * 표시·비교에 쓸 가격 엔트리를 고른다.
 * 이 프로젝트는 USD 가격만 다루므로(데이터셋 가격 전량 US/USD) USD 엔트리만 고른다:
 * 현재가 → 출시가 → 교육가 순. USD 엔트리가 없으면 다른 통화 가격으로 대체하지 않는다.
 */
export function pickPrice(device: Device): PriceEntry | undefined {
  const usdPrices = device.pricing.prices.filter((price) => price.currency === 'USD');
  const order: ((price: PriceEntry) => boolean)[] = [
    (price) => price.price_type === 'current_msrp',
    (price) => price.price_type === 'launch_msrp',
    (price) => price.price_type === 'edu_msrp',
  ];
  for (const predicate of order) {
    const found = usdPrices.find(predicate);
    if (found) return found;
  }
  return usdPrices[0];
}

/**
 * 두 기기의 통화·지역·가격 종류가 모두 같을 때만 가격 비교 행을 만든다.
 * 다른 기준의 가격을 같은 행에 놓으면 라벨이 없어도 오해할 수 있으므로 제외한다.
 */
export function makePriceRow(a: Device, b: Device): ShareRow | null {
  const priceA = pickPrice(a);
  const priceB = pickPrice(b);
  if (!canComparePrices(priceA, priceB)) return null;
  return {
    label: priceTypeLabel(priceA!), a: priceA!.base_price, b: priceB!.base_price,
    unit: priceA!.currency, polarity: 'lower', format: 'price',
  };
}

/** 가격 비교가 가능한지와, 불가능하다면 그 이유를 반환한다. */
export function priceCompareIssue(a: Device, b: Device): string | null {
  const priceA = pickPrice(a);
  const priceB = pickPrice(b);
  if (!priceA || !priceB) return '한쪽 또는 양쪽의 USD 공식 가격 출처가 없어 비교하지 않습니다.';
  if (priceA.currency !== priceB.currency) return '통화가 달러와 원화로 섞여 있어 환율 없이 비교하지 않습니다.';
  if (priceA.region !== priceB.region || priceA.price_type !== priceB.price_type) {
    return `가격 기준이 서로 달라 비교하지 않습니다. (${priceA.region} ${priceTypeLabel(priceA)} / ${priceB.region} ${priceTypeLabel(priceB)})`;
  }
  return null;
}

function canComparePrices(a: PriceEntry | undefined, b: PriceEntry | undefined): boolean {
  return !!a && !!b && a.currency === b.currency && a.region === b.region && a.price_type === b.price_type;
}

export function formatValue(row: ShareRow, value: number | null): string {
  if (value == null) return UNMEASURED_LABEL;
  if (row.format === 'storage') return formatStorage(value);
  if (row.format === 'price') return formatMoney(value, row.unit);
  return `${numberText(value)} ${row.unit}`;
}

export function winnerOf(a: number | null, b: number | null, polarity: Polarity): Winner | null {
  if (a == null || b == null || polarity === 'neutral') return null;
  if (a === b) return 'tie';
  if (polarity === 'higher') return a > b ? 'a' : 'b';
  return a < b ? 'a' : 'b';
}

/**
 * 막대 길이(0~1). 우위인 쪽이 1에 가깝다.
 * lower(가격 등)는 작은 값이 긴 막대를 갖도록 뒤집는다.
 */
export function advantageRatio(value: number | null, other: number | null, polarity: Polarity): number {
  if (value == null || value <= 0 || other == null) return 0;
  if (polarity === 'lower') {
    const values = [value, other].filter((v): v is number => v != null && v > 0);
    const best = Math.min(...values);
    return best / value;
  }
  return value / Math.max(value, other ?? 0, 1);
}

function relativeText(loser: number, winner: number): string {
  if (loser <= 0 || winner <= 0) return '';
  const ratio = winner / loser;
  for (const factor of [2, 3, 4, 5, 8, 10]) {
    if (ratio >= factor * 0.95 && ratio <= factor * 1.05) return `약 ${factor}배`;
  }
  return `+${Math.round((ratio - 1) * 100)}%`;
}

/** 단위에 무관한 상대 차이. 0(동일)~1(10배 이상) 사이로 정규화한다. */
function relativeDifference(a: number | null, b: number | null): number {
  if (a == null || b == null) return 0;
  const x = Math.abs(a), y = Math.abs(b);
  if (x === y) return 0;
  if (x <= 0 || y <= 0) return 1;
  return Math.min(1, Math.abs(Math.log(Math.max(x, y) / Math.min(x, y))) / Math.log(10));
}

/** 비교 가능한 항목을 차이가 큰 순으로 정렬한다. 카드와 판정이 같은 순서를 쓴다. */
export function sortByDifference(metrics: ShareMetric[]): ShareMetric[] {
  return [...metrics].sort((x, y) => y.score - x.score);
}

export function buildShareMetrics(rows: ShareRow[]): ShareMetric[] {
  return rows.map((row) => {
    const winner = winnerOf(row.a, row.b, row.polarity);
    const aRatio = advantageRatio(row.a, row.b, row.polarity);
    const bRatio = advantageRatio(row.b, row.a, row.polarity);
    const comparable = row.a != null && row.b != null;
    const score = relativeDifference(row.a, row.b);

    let deltaText = '';
    if (comparable && winner === 'tie') {
      deltaText = '동일';
    } else if (comparable && winner) {
      const winnerValue = winner === 'a' ? row.a! : row.b!;
      const loserValue = winner === 'a' ? row.b! : row.a!;
      deltaText = row.format === 'price'
        ? `${formatMoney(Math.abs(winnerValue - loserValue), row.unit)} 저렴`
        : relativeText(loserValue, winnerValue);
    }

    return {
      ...row,
      aText: formatValue(row, row.a),
      bText: formatValue(row, row.b),
      aRatio,
      bRatio,
      winner,
      deltaText,
      score,
    };
  });
}

/** CPU 코어 명칭 체계(super/performance/efficiency)가 달라졌는지 판별한다. */
export function hasCpuArchitectureChange(a: string, b: string): boolean {
  const tokens = (label: string) => {
    const lower = label.toLowerCase();
    return ['super', 'performance', 'efficiency'].filter((token) => lower.includes(token)).sort().join('|');
  };
  return tokens(a) !== tokens(b);
}
