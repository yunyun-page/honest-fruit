import type { SummaryItem } from '../../schemas/device-types';

/** imac 모델별 핵심 요약(공식 사양 사실만). */
export const imacSummaries: Record<string, SummaryItem[]> = {
  "imac-24-m6": [
    {
      "label": "칩",
      "value": "M6 · 2 super + 2 performance + 6 efficiency"
    },
    {
      "label": "GPU",
      "value": "10코어"
    },
    {
      "label": "메모리 대역폭",
      "value": "153GB/s"
    },
    {
      "label": "RAM",
      "value": "16GB ~ 24GB"
    },
    {
      "label": "SSD",
      "value": "256GB ~ 1000GB"
    },
    {
      "label": "디스플레이",
      "value": "IPS LCD 60Hz"
    },
    {
      "label": "배터리",
      "value": "데스크톱"
    },
    {
      "label": "Thunderbolt",
      "value": "TB4 ×2"
    }
  ],
  "imac-24-m4": [
    {
      "label": "칩",
      "value": "M4 · 4 performance + 4 efficiency"
    },
    {
      "label": "GPU",
      "value": "8코어"
    },
    {
      "label": "메모리 대역폭",
      "value": "120GB/s"
    },
    {
      "label": "RAM",
      "value": "16GB ~ 24GB"
    },
    {
      "label": "SSD",
      "value": "256GB ~ 1000GB"
    },
    {
      "label": "디스플레이",
      "value": "IPS LCD 60Hz"
    },
    {
      "label": "배터리",
      "value": "데스크톱"
    },
    {
      "label": "Thunderbolt",
      "value": "TB4 ×2"
    }
  ],
  "imac-24-m1": [
    {
      "label": "칩",
      "value": "M1 · 8-core"
    },
    {
      "label": "GPU",
      "value": "7코어"
    },
    {
      "label": "메모리 대역폭",
      "value": "68GB/s"
    },
    {
      "label": "RAM",
      "value": "8GB ~ 16GB"
    },
    {
      "label": "SSD",
      "value": "256GB ~ 2000GB"
    },
    {
      "label": "디스플레이",
      "value": "IPS LCD 60Hz"
    },
    {
      "label": "배터리",
      "value": "데스크톱"
    },
    {
      "label": "Thunderbolt",
      "value": "TB3 ×2"
    }
  ],
  "imac-24-m3": [
    {
      "label": "칩",
      "value": "M3 · 4 performance + 4 efficiency"
    },
    {
      "label": "GPU",
      "value": "8코어"
    },
    {
      "label": "메모리 대역폭",
      "value": "100GB/s"
    },
    {
      "label": "RAM",
      "value": "8GB ~ 24GB"
    },
    {
      "label": "SSD",
      "value": "256GB ~ 2000GB"
    },
    {
      "label": "디스플레이",
      "value": "IPS LCD 60Hz"
    },
    {
      "label": "배터리",
      "value": "데스크톱"
    },
    {
      "label": "Thunderbolt",
      "value": "TB3 ×2"
    }
  ]
};
