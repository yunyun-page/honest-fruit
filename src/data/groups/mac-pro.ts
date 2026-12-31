import type { Device } from '../../schemas/device';
import { URL, source, modelIds, cpu, bench, thermal, storage, desktopBattery, desktopDisplay, usLaunch } from '../model-helpers';

/** Mac Pro 모델 원본 데이터. models.ts의 조립 순서와 함께 유지된다. */
export const macProModels: Device[] = [

  // ── Mac Pro · M2 Ultra ────────────────────────────────────────────────
  {
    id: 'mac-pro-m2-ultra',
    name: 'Mac Pro · M2 Ultra',
    comparison_group: 'mac-pro',
    sub_lineup: 'pro',
    chip_name: 'M2 Ultra',
    chip_generation: 'M2',
    chip_tier: 'ultra',
    model_identifier: 'Mac14,8',
    model_identifiers: modelIds('Mac14,8', 'Mac Pro (2023)', 'https://support.apple.com/en-us/102887'),
    is_binned: false,
    release_date: '2023-06',
    discontinued_date: '2026-03',
    predecessor_id: null,
    sources: [
      source('Apple Mac Pro 모델 식별', 'https://support.apple.com/en-us/102887'),
      source('Apple Newsroom Mac Studio and Mac Pro (M2 Ultra)', URL.newsMacPro2023),
    ],
    benchmarks: bench(),
    soc: {
      process_node_nm: 5, process_node_label: 'TSMC 5nm (N5P)', transistor_count_billion: 134,
      ...cpu('24-core', 24, null, 16, 8, 3.49),
      gpu_cores: 76, hardware_ray_tracing: false, dynamic_caching: false,
      npu_cores: 32, npu_tops: null, video_encode_engines: 4, prores_engines: 4, av1_hardware_decode: false,
    },
    memory: { memory_type: 'LPDDR5', memory_bandwidth_gbps: 800, base_ram_gb: 64, max_ram_gb: 192, available_ram_options_gb: [64, 128, 192], max_wired_vram_pct: null, memory_note: 'M2 Ultra 800GB/s 대역폭입니다. PCIe 확장 슬롯 6개를 제공합니다.' },
    storage: storage(1000, 8000, null, '1TB 기본, 2TB·4TB·8TB 선택 가능. PCIe 슬롯 확장 카드와 함께 구성할 수 있습니다.'),
    thermals: thermal(true, null),
    screen_size_inch: null,
    finishes: ['Silver'],
    weight_g: 16860,
    dimensions: '52.9 × 21.8 × 45.0 cm',
    display: desktopDisplay,
    ports: { max_external_displays: 6, clamshell_required_for_max_displays: null, thunderbolt_version: 'TB4', thunderbolt_port_count: 8, hdmi_version: '2.1', has_sdxc_slot: true, has_magsafe: false, ethernet_spec: '10GbE', wifi_version: 'Wi-Fi 6E', bluetooth_version: '5.3' },
    battery: desktopBattery(),
    pricing: { prices: [usLaunch(6999, URL.newsMacPro2023)] },
    red_flags: [],
    marketing_debunks: [],
  },
];
