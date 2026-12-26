import type { SummaryItem } from '../../schemas/device-types';

/** macbook 모델별 핵심 요약(공식 사양 사실만). */
export const macbookSummaries: Record<string, SummaryItem[]> = {
  "mb-neo-a18-pro": [
    {
      "label": "칩",
      "value": "A18 Pro · 2 performance + 4 efficiency"
    },
    {
      "label": "GPU",
      "value": "5코어"
    },
    {
      "label": "메모리 대역폭",
      "value": "60GB/s"
    },
    {
      "label": "RAM",
      "value": "8GB"
    },
    {
      "label": "SSD",
      "value": "256GB / 512GB"
    },
    {
      "label": "디스플레이",
      "value": "IPS LCD 60Hz · 500nits"
    },
    {
      "label": "배터리",
      "value": "36.5Wh"
    },
    {
      "label": "포트",
      "value": "USB 3 ×1 · USB 2 ×1"
    }
  ],
  "mbp-14-m5": [
    {
      "label": "칩",
      "value": "M5 · 4 super + 6 efficiency"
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
      "value": "16GB ~ 32GB"
    },
    {
      "label": "SSD",
      "value": "512GB ~ 4000GB"
    },
    {
      "label": "디스플레이",
      "value": "Mini-LED 120Hz"
    },
    {
      "label": "배터리",
      "value": "72.4Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB4 ×3"
    }
  ],
  "mbp-14-m5-pro": [
    {
      "label": "칩",
      "value": "M5 Pro · 5 super + 10 performance"
    },
    {
      "label": "GPU",
      "value": "16코어"
    },
    {
      "label": "메모리 대역폭",
      "value": "307GB/s"
    },
    {
      "label": "RAM",
      "value": "24GB ~ 64GB"
    },
    {
      "label": "SSD",
      "value": "1000GB ~ 4000GB"
    },
    {
      "label": "디스플레이",
      "value": "Mini-LED 120Hz"
    },
    {
      "label": "배터리",
      "value": "72.4Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB5 ×3"
    }
  ],
  "mbp-14-m5-max": [
    {
      "label": "칩",
      "value": "M5 Max · 6 super + 12 performance"
    },
    {
      "label": "GPU",
      "value": "32코어"
    },
    {
      "label": "메모리 대역폭",
      "value": "460GB/s"
    },
    {
      "label": "RAM",
      "value": "36GB ~ 128GB"
    },
    {
      "label": "SSD",
      "value": "2000GB ~ 8000GB"
    },
    {
      "label": "디스플레이",
      "value": "Mini-LED 120Hz"
    },
    {
      "label": "배터리",
      "value": "72.4Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB5 ×3"
    }
  ],
  "mbp-14-m4": [
    {
      "label": "칩",
      "value": "M4 · 4 performance + 6 efficiency"
    },
    {
      "label": "GPU",
      "value": "10코어"
    },
    {
      "label": "메모리 대역폭",
      "value": "120GB/s"
    },
    {
      "label": "RAM",
      "value": "16GB ~ 32GB"
    },
    {
      "label": "SSD",
      "value": "512GB ~ 2000GB"
    },
    {
      "label": "디스플레이",
      "value": "Mini-LED 120Hz"
    },
    {
      "label": "배터리",
      "value": "72.4Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB4 ×3"
    }
  ],
  "mbp-14-m4-pro": [
    {
      "label": "칩",
      "value": "M4 Pro · 8 performance + 4 efficiency"
    },
    {
      "label": "GPU",
      "value": "16코어"
    },
    {
      "label": "메모리 대역폭",
      "value": "273GB/s"
    },
    {
      "label": "RAM",
      "value": "24GB ~ 48GB"
    },
    {
      "label": "SSD",
      "value": "512GB ~ 4000GB"
    },
    {
      "label": "디스플레이",
      "value": "Mini-LED 120Hz"
    },
    {
      "label": "배터리",
      "value": "72.4Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB5 ×3"
    }
  ],
  "mbp-14-m4-max": [
    {
      "label": "칩",
      "value": "M4 Max · 10 performance + 4 efficiency"
    },
    {
      "label": "GPU",
      "value": "32코어"
    },
    {
      "label": "메모리 대역폭",
      "value": "410GB/s"
    },
    {
      "label": "RAM",
      "value": "36GB ~ 128GB"
    },
    {
      "label": "SSD",
      "value": "1000GB ~ 8000GB"
    },
    {
      "label": "디스플레이",
      "value": "Mini-LED 120Hz"
    },
    {
      "label": "배터리",
      "value": "72.4Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB5 ×3"
    }
  ],
  "mba-13-m5": [
    {
      "label": "칩",
      "value": "M5 · 4 super + 6 efficiency"
    },
    {
      "label": "GPU",
      "value": "8코어"
    },
    {
      "label": "메모리 대역폭",
      "value": "153GB/s"
    },
    {
      "label": "RAM",
      "value": "16GB ~ 32GB"
    },
    {
      "label": "SSD",
      "value": "512GB ~ 4000GB"
    },
    {
      "label": "디스플레이",
      "value": "IPS LCD 60Hz"
    },
    {
      "label": "배터리",
      "value": "53.8Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB4 ×2"
    }
  ],
  "mba-13-m4": [
    {
      "label": "칩",
      "value": "M4 · 4 performance + 6 efficiency"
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
      "value": "16GB ~ 32GB"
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
      "value": "53.8Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB4 ×2"
    }
  ],
  "mba-15-m5": [
    {
      "label": "칩",
      "value": "M5 · 4 super + 6 efficiency"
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
      "value": "16GB ~ 32GB"
    },
    {
      "label": "SSD",
      "value": "512GB ~ 4000GB"
    },
    {
      "label": "디스플레이",
      "value": "IPS LCD 60Hz"
    },
    {
      "label": "배터리",
      "value": "66.5Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB4 ×2"
    }
  ],
  "mba-15-m4": [
    {
      "label": "칩",
      "value": "M4 · 4 performance + 6 efficiency"
    },
    {
      "label": "GPU",
      "value": "10코어"
    },
    {
      "label": "메모리 대역폭",
      "value": "120GB/s"
    },
    {
      "label": "RAM",
      "value": "16GB ~ 32GB"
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
      "value": "66.5Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB4 ×2"
    }
  ],
  "mba-13-m1": [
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
      "value": "49.9Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB3 ×2"
    }
  ],
  "mbp-13-m1": [
    {
      "label": "칩",
      "value": "M1 · 8-core"
    },
    {
      "label": "GPU",
      "value": "8코어"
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
      "value": "58.2Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB3 ×2"
    }
  ],
  "mba-13-m2": [
    {
      "label": "칩",
      "value": "M2 · 8-core"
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
      "value": "52.6Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB3 ×2"
    }
  ],
  "mba-15-m2": [
    {
      "label": "칩",
      "value": "M2 · 8-core"
    },
    {
      "label": "GPU",
      "value": "10코어"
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
      "value": "66.5Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB3 ×2"
    }
  ],
  "mbp-13-m2": [
    {
      "label": "칩",
      "value": "M2 · 8-core"
    },
    {
      "label": "GPU",
      "value": "10코어"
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
      "value": "58.2Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB3 ×2"
    }
  ],
  "mbp-14-m2-pro": [
    {
      "label": "칩",
      "value": "M2 Pro · 10-core"
    },
    {
      "label": "GPU",
      "value": "16코어"
    },
    {
      "label": "메모리 대역폭",
      "value": "200GB/s"
    },
    {
      "label": "RAM",
      "value": "16GB ~ 32GB"
    },
    {
      "label": "SSD",
      "value": "512GB ~ 8000GB"
    },
    {
      "label": "디스플레이",
      "value": "Mini-LED 120Hz"
    },
    {
      "label": "배터리",
      "value": "69.6Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB4 ×3"
    }
  ],
  "mbp-14-m2-max": [
    {
      "label": "칩",
      "value": "M2 Max · 12-core"
    },
    {
      "label": "GPU",
      "value": "30코어"
    },
    {
      "label": "메모리 대역폭",
      "value": "400GB/s"
    },
    {
      "label": "RAM",
      "value": "32GB ~ 96GB"
    },
    {
      "label": "SSD",
      "value": "1000GB ~ 8000GB"
    },
    {
      "label": "디스플레이",
      "value": "Mini-LED 120Hz"
    },
    {
      "label": "배터리",
      "value": "69.6Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB4 ×3"
    }
  ],
  "mbp-16-m2-pro": [
    {
      "label": "칩",
      "value": "M2 Pro · 12-core"
    },
    {
      "label": "GPU",
      "value": "19코어"
    },
    {
      "label": "메모리 대역폭",
      "value": "200GB/s"
    },
    {
      "label": "RAM",
      "value": "16GB ~ 32GB"
    },
    {
      "label": "SSD",
      "value": "512GB ~ 8000GB"
    },
    {
      "label": "디스플레이",
      "value": "Mini-LED 120Hz"
    },
    {
      "label": "배터리",
      "value": "99.6Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB4 ×3"
    }
  ],
  "mbp-16-m2-max": [
    {
      "label": "칩",
      "value": "M2 Max · 12-core"
    },
    {
      "label": "GPU",
      "value": "38코어"
    },
    {
      "label": "메모리 대역폭",
      "value": "400GB/s"
    },
    {
      "label": "RAM",
      "value": "32GB ~ 96GB"
    },
    {
      "label": "SSD",
      "value": "1000GB ~ 8000GB"
    },
    {
      "label": "디스플레이",
      "value": "Mini-LED 120Hz"
    },
    {
      "label": "배터리",
      "value": "99.6Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB4 ×3"
    }
  ],
  "mbp-14-m3": [
    {
      "label": "칩",
      "value": "M3 · 4 performance + 4 efficiency"
    },
    {
      "label": "GPU",
      "value": "10코어"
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
      "value": "512GB ~ 2000GB"
    },
    {
      "label": "디스플레이",
      "value": "Mini-LED 120Hz"
    },
    {
      "label": "배터리",
      "value": "70Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB3 ×2"
    }
  ],
  "mbp-14-m3-pro": [
    {
      "label": "칩",
      "value": "M3 Pro · 5 performance + 6 efficiency"
    },
    {
      "label": "GPU",
      "value": "14코어"
    },
    {
      "label": "메모리 대역폭",
      "value": "150GB/s"
    },
    {
      "label": "RAM",
      "value": "18GB ~ 36GB"
    },
    {
      "label": "SSD",
      "value": "512GB ~ 4000GB"
    },
    {
      "label": "디스플레이",
      "value": "Mini-LED 120Hz"
    },
    {
      "label": "배터리",
      "value": "72.4Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB4 ×3"
    }
  ],
  "mbp-14-m3-max": [
    {
      "label": "칩",
      "value": "M3 Max · 10 performance + 4 efficiency"
    },
    {
      "label": "GPU",
      "value": "30코어"
    },
    {
      "label": "메모리 대역폭",
      "value": "300GB/s"
    },
    {
      "label": "RAM",
      "value": "36GB ~ 128GB"
    },
    {
      "label": "SSD",
      "value": "1000GB ~ 8000GB"
    },
    {
      "label": "디스플레이",
      "value": "Mini-LED 120Hz"
    },
    {
      "label": "배터리",
      "value": "72.4Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB4 ×3"
    }
  ],
  "mbp-16-m3-pro": [
    {
      "label": "칩",
      "value": "M3 Pro · 6 performance + 6 efficiency"
    },
    {
      "label": "GPU",
      "value": "18코어"
    },
    {
      "label": "메모리 대역폭",
      "value": "150GB/s"
    },
    {
      "label": "RAM",
      "value": "18GB ~ 36GB"
    },
    {
      "label": "SSD",
      "value": "512GB ~ 4000GB"
    },
    {
      "label": "디스플레이",
      "value": "Mini-LED 120Hz"
    },
    {
      "label": "배터리",
      "value": "100Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB4 ×3"
    }
  ],
  "mbp-16-m3-max": [
    {
      "label": "칩",
      "value": "M3 Max · 10 performance + 4 efficiency"
    },
    {
      "label": "GPU",
      "value": "30코어"
    },
    {
      "label": "메모리 대역폭",
      "value": "300GB/s"
    },
    {
      "label": "RAM",
      "value": "36GB ~ 128GB"
    },
    {
      "label": "SSD",
      "value": "1000GB ~ 8000GB"
    },
    {
      "label": "디스플레이",
      "value": "Mini-LED 120Hz"
    },
    {
      "label": "배터리",
      "value": "100Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB4 ×3"
    }
  ],
  "mba-13-m3": [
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
      "value": "52.6Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB3 ×2"
    }
  ],
  "mba-15-m3": [
    {
      "label": "칩",
      "value": "M3 · 4 performance + 4 efficiency"
    },
    {
      "label": "GPU",
      "value": "10코어"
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
      "value": "66.5Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB3 ×2"
    }
  ],
  "mbp-14-m1-pro": [
    {
      "label": "칩",
      "value": "M1 Pro · 6 performance + 2 efficiency"
    },
    {
      "label": "GPU",
      "value": "14코어"
    },
    {
      "label": "메모리 대역폭",
      "value": "200GB/s"
    },
    {
      "label": "RAM",
      "value": "16GB ~ 32GB"
    },
    {
      "label": "SSD",
      "value": "512GB ~ 8000GB"
    },
    {
      "label": "디스플레이",
      "value": "Mini-LED 120Hz"
    },
    {
      "label": "배터리",
      "value": "70Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB4 ×3"
    }
  ],
  "mbp-14-m1-max": [
    {
      "label": "칩",
      "value": "M1 Max · 8 performance + 2 efficiency"
    },
    {
      "label": "GPU",
      "value": "24코어"
    },
    {
      "label": "메모리 대역폭",
      "value": "400GB/s"
    },
    {
      "label": "RAM",
      "value": "32GB ~ 64GB"
    },
    {
      "label": "SSD",
      "value": "1000GB ~ 8000GB"
    },
    {
      "label": "디스플레이",
      "value": "Mini-LED 120Hz"
    },
    {
      "label": "배터리",
      "value": "70Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB4 ×3"
    }
  ],
  "mbp-16-m1-pro": [
    {
      "label": "칩",
      "value": "M1 Pro · 8 performance + 2 efficiency"
    },
    {
      "label": "GPU",
      "value": "16코어"
    },
    {
      "label": "메모리 대역폭",
      "value": "200GB/s"
    },
    {
      "label": "RAM",
      "value": "16GB ~ 32GB"
    },
    {
      "label": "SSD",
      "value": "512GB ~ 8000GB"
    },
    {
      "label": "디스플레이",
      "value": "Mini-LED 120Hz"
    },
    {
      "label": "배터리",
      "value": "100Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB4 ×3"
    }
  ],
  "mbp-16-m1-max": [
    {
      "label": "칩",
      "value": "M1 Max · 8 performance + 2 efficiency"
    },
    {
      "label": "GPU",
      "value": "24코어"
    },
    {
      "label": "메모리 대역폭",
      "value": "400GB/s"
    },
    {
      "label": "RAM",
      "value": "32GB ~ 64GB"
    },
    {
      "label": "SSD",
      "value": "1000GB ~ 8000GB"
    },
    {
      "label": "디스플레이",
      "value": "Mini-LED 120Hz"
    },
    {
      "label": "배터리",
      "value": "100Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB4 ×3"
    }
  ],
  "mbp-14-m6": [
    {
      "label": "칩",
      "value": "M6 · 2 super + 4 performance + 6 efficiency"
    },
    {
      "label": "GPU",
      "value": "12코어"
    },
    {
      "label": "메모리 대역폭",
      "value": "153GB/s"
    },
    {
      "label": "RAM",
      "value": "16GB ~ 32GB"
    },
    {
      "label": "SSD",
      "value": "1000GB ~ 4000GB"
    },
    {
      "label": "디스플레이",
      "value": "Mini-LED 120Hz"
    },
    {
      "label": "배터리",
      "value": "72.4Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB4 ×3"
    }
  ],
  "mbp-16-m4-pro": [
    {
      "label": "칩",
      "value": "M4 Pro · 10 performance + 4 efficiency"
    },
    {
      "label": "GPU",
      "value": "20코어"
    },
    {
      "label": "메모리 대역폭",
      "value": "273GB/s"
    },
    {
      "label": "RAM",
      "value": "24GB ~ 48GB"
    },
    {
      "label": "SSD",
      "value": "512GB ~ 4000GB"
    },
    {
      "label": "디스플레이",
      "value": "Mini-LED 120Hz"
    },
    {
      "label": "배터리",
      "value": "100Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB5 ×3"
    }
  ],
  "mbp-16-m4-max": [
    {
      "label": "칩",
      "value": "M4 Max · 10 performance + 4 efficiency"
    },
    {
      "label": "GPU",
      "value": "32코어"
    },
    {
      "label": "메모리 대역폭",
      "value": "410GB/s"
    },
    {
      "label": "RAM",
      "value": "36GB ~ 128GB"
    },
    {
      "label": "SSD",
      "value": "1000GB ~ 8000GB"
    },
    {
      "label": "디스플레이",
      "value": "Mini-LED 120Hz"
    },
    {
      "label": "배터리",
      "value": "100Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB5 ×3"
    }
  ],
  "mbp-16-m5-pro": [
    {
      "label": "칩",
      "value": "M5 Pro · 6 super + 12 performance"
    },
    {
      "label": "GPU",
      "value": "20코어"
    },
    {
      "label": "메모리 대역폭",
      "value": "307GB/s"
    },
    {
      "label": "RAM",
      "value": "24GB ~ 64GB"
    },
    {
      "label": "SSD",
      "value": "1000GB ~ 4000GB"
    },
    {
      "label": "디스플레이",
      "value": "Mini-LED 120Hz"
    },
    {
      "label": "배터리",
      "value": "100Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB5 ×3"
    }
  ],
  "mbp-16-m5-max": [
    {
      "label": "칩",
      "value": "M5 Max · 6 super + 12 performance"
    },
    {
      "label": "GPU",
      "value": "32코어"
    },
    {
      "label": "메모리 대역폭",
      "value": "460GB/s"
    },
    {
      "label": "RAM",
      "value": "36GB ~ 128GB"
    },
    {
      "label": "SSD",
      "value": "2000GB ~ 8000GB"
    },
    {
      "label": "디스플레이",
      "value": "Mini-LED 120Hz"
    },
    {
      "label": "배터리",
      "value": "100Wh"
    },
    {
      "label": "Thunderbolt",
      "value": "TB5 ×3"
    }
  ]
};
