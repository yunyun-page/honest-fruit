import { formatMetric, isMacDevice, type Device, type Measurement } from '../schemas/device-types';

/** 모델의 실측성 항목(벤치마크·발열·배터리 등) 목록. spec-builders의 실측 행과 같은 필드를 열거한다. */
export interface DeviceMeasurement {
  label: string;
  measurement: Measurement;
}

const BENCHMARK_LABELS: [keyof Device['benchmarks'], string][] = [
  ['geekbench6_single', 'Geekbench 6 싱글'],
  ['geekbench6_multi', 'Geekbench 6 멀티'],
  ['geekbench6_metal', 'Geekbench 6 Metal'],
  ['cinebench_2024_single', 'Cinebench 2024 싱글'],
  ['cinebench_2024_multi_10min', 'Cinebench 2024 멀티 (10분)'],
];

export function deviceMeasurements(model: Device): DeviceMeasurement[] {
  const items: DeviceMeasurement[] = BENCHMARK_LABELS.map(([key, label]) => ({ label, measurement: model.benchmarks[key] }));
  if (isMacDevice(model)) {
    items.push(
      { label: '최대 팬 소음', measurement: model.thermals.max_fan_noise_dba },
      { label: '지속 부하 유지율', measurement: model.thermals.sustained_throttle_retention_pct },
      { label: 'LLM 토큰 생성 (8B Q4_K_M)', measurement: model.thermals.llm_token_gen_tps },
      { label: 'SoC 최대 소비전력', measurement: model.thermals.soc_max_power_w },
      { label: 'SSD 순차 읽기', measurement: model.storage.ssd_seq_read_mbps },
      { label: 'SSD 순차 쓰기', measurement: model.storage.ssd_seq_write_mbps },
      { label: '배터리 용량', measurement: model.battery.battery_capacity_wh },
      { label: '동봉 어댑터', measurement: model.battery.bundled_adapter_w },
      { label: '실측 Wi-Fi 배터리', measurement: model.battery.real_battery_wifi_hours },
    );
  } else if (model.comparison_group === 'iphone') {
    items.push(
      { label: '배터리 용량 (mAh)', measurement: model.battery_capacity_mah },
      { label: '실측 배터리 시간', measurement: model.real_battery_hours },
    );
  } else if (model.comparison_group === 'watch') {
    items.push({ label: '실측 배터리 시간', measurement: model.real_battery_hours });
  }
  return items;
}

/** 실측 보유 현황. not_applicable 항목은 분모에서 제외한다(해당 없음 ≠ 미측정). */
export function measuredCoverage(model: Device): { measured: number; total: number } {
  const applicable = deviceMeasurements(model).filter((item) => item.measurement.status !== 'not_applicable');
  return {
    measured: applicable.filter((item) => item.measurement.status === 'measured').length,
    total: applicable.length,
  };
}

export interface MeasurementLogEntry {
  date: string;
  modelName: string;
  label: string;
  valueText: string;
  sourceName: string;
  sourceUrl: string;
}

/** 측정일이 기록된 실측 항목만 최신순으로 모은 출처 검증 로그. */
export function recentMeasurementLog(models: Device[], limit = 12): MeasurementLogEntry[] {
  const entries: MeasurementLogEntry[] = [];
  for (const model of models) {
    for (const { label, measurement } of deviceMeasurements(model)) {
      if (measurement.status !== 'measured' || !measurement.measured_at) continue;
      entries.push({
        date: measurement.measured_at,
        modelName: model.name,
        label,
        valueText: formatMetric(measurement),
        sourceName: measurement.source_name,
        sourceUrl: measurement.source_url,
      });
    }
  }
  entries.sort((a, b) =>
    b.date.localeCompare(a.date) || a.modelName.localeCompare(b.modelName, 'ko') || a.label.localeCompare(b.label, 'ko'));
  /* 같은 모델의 항목이 로그를 독점하지 않게 모델당 최대 3건까지만 먼저 채운다. */
  const perModel = new Map<string, number>();
  const diverse: MeasurementLogEntry[] = [];
  for (const entry of entries) {
    const count = perModel.get(entry.modelName) ?? 0;
    if (count >= 3) continue;
    perModel.set(entry.modelName, count + 1);
    diverse.push(entry);
    if (diverse.length >= limit) break;
  }
  return diverse;
}
