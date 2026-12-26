import type { SummaryItem } from '../../schemas/device-types';

/** mac-pro 모델별 핵심 요약(공식 사양 사실만). */
export const macProSummaries: Record<string, SummaryItem[]> = {
  "mac-pro-m2-ultra": [
    {
      "label": "칩",
      "value": "M2 Ultra · 24-core"
    },
    {
      "label": "GPU",
      "value": "76코어"
    },
    {
      "label": "메모리 대역폭",
      "value": "800GB/s"
    },
    {
      "label": "RAM",
      "value": "64GB ~ 192GB"
    },
    {
      "label": "SSD",
      "value": "1000GB ~ 8000GB"
    },
    {
      "label": "디스플레이",
      "value": "데스크톱"
    },
    {
      "label": "배터리",
      "value": "데스크톱"
    },
    {
      "label": "Thunderbolt",
      "value": "TB4 ×8"
    }
  ]
};
