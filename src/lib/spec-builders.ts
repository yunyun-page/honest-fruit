import { GROUP_LABEL, subLineupLabel } from '../data/group-meta';
import {
  COMPARE_MODEL_INDEX,
  DEFAULT_NEWEST_RELEASE_BY_GROUP,
  PREDECESSOR_NAMES,
  getModelStatusLabel,
} from '../data/compare-routing-index';
import { bool, chipLabel, displaySummary, finishesText, knownDate, monthIndex, num, priceLabel, storageOpts, text, weightText, yesNo } from './format';
import { formatMetric, isCatalogDevice, isMacDevice, type Device, type MacDevice, type Measurement } from '../schemas/device-types';
import type { ShareRow } from './compare';

export type Row = { label: string; a: string; b: string };
export type SpecGroup = { title: string; eyebrow: string; rows: Row[] };
export type MetricGroup = { title: string; eyebrow: string; rows: { label: string; a: Measurement; b: Measurement }[] };
export interface CompareSpecs {
  specGroups: SpecGroup[];
  metricGroups: MetricGroup[];
  shareRows: ShareRow[];
  keyRows: Row[];
}

type IphoneDevice = Extract<Device, { comparison_group: 'iphone' }>;
type IpadDevice = Extract<Device, { comparison_group: 'ipad' }>;
type WatchDevice = Extract<Device, { comparison_group: 'watch' }>;
type CatalogDevice = Extract<Device, { category_label: string }>;

const DESKTOP_GROUPS = new Set(['mac-mini', 'mac-studio', 'mac-pro', 'imac']);

export const defaultNewestReleaseByGroup: Map<string, string> = new Map(
  Object.entries(DEFAULT_NEWEST_RELEASE_BY_GROUP),
);

const monthIndexOrNull = (value: string | undefined): number | null =>
  value && value !== 'unknown' ? monthIndex(value) : null;

const resolveStatusLabel = (device: Device, newestReleaseByGroup: Map<string, string>): string => {
  if (device.discontinued_date) return device.discontinued_date;
  if (device.release_date === 'unknown') return '단종 여부 미확인';

  const indexed = COMPARE_MODEL_INDEX[device.id];
  if (
    newestReleaseByGroup === defaultNewestReleaseByGroup
    && indexed
    && indexed[3] === device.release_date
  ) {
    return getModelStatusLabel(indexed);
  }

  const newerInSlot = indexed && indexed[3] === device.release_date
    ? indexed[2] === 1
    : false;
  const newest = newestReleaseByGroup.get(device.comparison_group) ?? device.release_date;
  const recent = (monthIndexOrNull(newest) ?? monthIndex(device.release_date)) - monthIndex(device.release_date) <= 24;
  if (!newerInSlot && recent) return '현행';
  return device.discontinued_date == null && !recent ? '단종 여부 미확인' : '미확인';
};

const resolvePredecessorName = (device: Device): string => {
  if (!device.predecessor_id) return '미지정';
  return PREDECESSOR_NAMES[device.predecessor_id] ?? device.predecessor_id;
};

/** 선택적 공식 사양 문자열. 누락 시 '미측정 + 사유'를 표시하고 0·빈값으로 대체하지 않는다. */
const specOrUnmeasured = (value: string | undefined, reason: string): string =>
  value ?? `미측정 (${reason})`;

/** 선택적 공식 사양 무게(g). 누락 시 '미측정 + 사유'를 표시한다. */
const weightOrUnmeasured = (value: number | undefined, reason: string): string =>
  value != null ? `${value.toLocaleString('ko-KR')} g` : `미측정 (${reason})`;

/** 선택적 공식 사양 마감 목록. 누락 시 '미측정 + 사유'를 표시한다. */
const finishesOrUnmeasured = (value: string[] | undefined, reason: string): string =>
  value ? value.join(', ') : `미측정 (${reason})`;

const identityRows = (a: Device, b: Device, newestReleaseByGroup: Map<string, string>): Row[] => [
  { label: '모델 식별자', a: a.model_identifier, b: b.model_identifier },
  { label: '폼팩터', a: `${GROUP_LABEL[a.comparison_group]} ${subLineupLabel(a.comparison_group, a.sub_lineup)}`, b: `${GROUP_LABEL[b.comparison_group]} ${subLineupLabel(b.comparison_group, b.sub_lineup)}` },
  { label: '칩', a: `${chipLabel(a)}`, b: `${chipLabel(b)}` },
  { label: '컷칩(빈닝)', a: yesNo(a.is_binned), b: yesNo(b.is_binned) },
  { label: '출시', a: knownDate(a.release_date), b: knownDate(b.release_date) },
  { label: '단종', a: resolveStatusLabel(a, newestReleaseByGroup), b: resolveStatusLabel(b, newestReleaseByGroup) },
  { label: '직전 모델', a: resolvePredecessorName(a), b: resolvePredecessorName(b) },
];

const benchmarkRows = (a: Device, b: Device): { label: string; a: Measurement; b: Measurement }[] => [
  { label: 'Geekbench 6 싱글', a: a.benchmarks.geekbench6_single, b: b.benchmarks.geekbench6_single },
  { label: 'Geekbench 6 멀티', a: a.benchmarks.geekbench6_multi, b: b.benchmarks.geekbench6_multi },
  { label: 'Geekbench 6 Metal', a: a.benchmarks.geekbench6_metal, b: b.benchmarks.geekbench6_metal },
  { label: 'Cinebench 2024 싱글', a: a.benchmarks.cinebench_2024_single, b: b.benchmarks.cinebench_2024_single },
  { label: 'Cinebench 2024 멀티 (10분)', a: a.benchmarks.cinebench_2024_multi_10min, b: b.benchmarks.cinebench_2024_multi_10min },
];

/** 핵심 비교 행은 스펙표 행에서 파생해 중복 입력을 없앤다. 라벨이 없으면 프로그래밍 오류로 본다. */
const specRow = (groups: SpecGroup[], label: string): Row => {
  const row = groups.flatMap((g) => g.rows).find((r) => r.label === label);
  if (!row) throw new Error(`스펙 행을 찾을 수 없습니다: ${label}`);
  return row;
};
const metricRow = (groups: MetricGroup[], label: string): Row => {
  const row = groups.flatMap((g) => g.rows).find((r) => r.label === label);
  if (!row) throw new Error(`실측 행을 찾을 수 없습니다: ${label}`);
  return { label, a: formatMetric(row.a), b: formatMetric(row.b) };
};
const renamedRow = (row: Row, label: string): Row => ({ label, a: row.a, b: row.b });
const combinedRow = (label: string, first: Row, second: Row, joiner: string): Row => ({
  label,
  a: `${first.a} ${joiner} ${second.a}`,
  b: `${first.b} ${joiner} ${second.b}`,
});

function buildMacSpecs(A: MacDevice, B: MacDevice, newestReleaseByGroup: Map<string, string>): CompareSpecs {
  const specGroups: SpecGroup[] = [];
  const metricGroups: MetricGroup[] = [];
  let shareRows: ShareRow[] = [];
  let keyRows: Row[] = [];
  const row = (label: string, fn: (m: MacDevice) => string): Row => ({ label, a: fn(A), b: fn(B) });
  specGroups.push(
    { title: '기본 식별', eyebrow: '01 / IDENTITY', rows: [
      ...identityRows(A, B, newestReleaseByGroup),
      { label: '화면 크기', a: A.screen_size_inch == null ? '데스크톱' : `${A.screen_size_inch}"`, b: B.screen_size_inch == null ? '데스크톱' : `${B.screen_size_inch}"` },
      { label: '크기', a: specOrUnmeasured(A.dimensions, '크기 정보 미수록'), b: specOrUnmeasured(B.dimensions, '크기 정보 미수록') },
      { label: '무게', a: weightOrUnmeasured(A.weight_g, '무게 정보 미수록'), b: weightOrUnmeasured(B.weight_g, '무게 정보 미수록') },
      { label: '마감', a: finishesOrUnmeasured(A.finishes, '마감 정보 미수록'), b: finishesOrUnmeasured(B.finishes, '마감 정보 미수록') },
      { label: '방수', a: '해당 없음', b: '해당 없음' },
    ] },
    { title: '칩셋 & 아키텍처', eyebrow: '02 / SoC', rows: [
      row('제조 공정', (m) => text(m.soc.process_node_label)),
      row('CPU 구성', (m) => `${m.soc.cpu_cores_label} · ${m.soc.cpu_cores_total}코어`),
      row('최대 부스트', (m) => num(m.soc.cpu_boost_clock_ghz, 'GHz')),
      row('GPU 코어', (m) => num(m.soc.gpu_cores, '코어')),
      row('하드웨어 레이트레이싱', (m) => bool(m.soc.hardware_ray_tracing)),
      row('Neural Engine', (m) => `${num(m.soc.npu_cores, '코어')}${m.soc.npu_tops == null ? '' : ` · ${m.soc.npu_tops} TOPS`}${m.soc.npu_note ? ` · ${m.soc.npu_note}` : ''}`),
      row('미디어 엔진', (m) => `인코더 ${m.soc.video_encode_engines} · ProRes ${m.soc.prores_engines}`),
      row('AV1 하드웨어 디코드', (m) => bool(m.soc.av1_hardware_decode)),
    ] },
    { title: '통합 메모리', eyebrow: '03 / MEMORY', rows: [
      row('메모리 규격', (m) => text(m.memory.memory_type)),
      row('메모리 대역폭', (m) => num(m.memory.memory_bandwidth_gbps, 'GB/s')),
      row('기본 RAM', (m) => num(m.memory.base_ram_gb, 'GB')),
      row('최대 RAM', (m) => num(m.memory.max_ram_gb, 'GB')),
      row('RAM 선택지', (m) => m.memory.available_ram_options_gb.map((g) => `${g}GB`).join(' / ')),
      row('메모리 구성 유의', (m) => m.memory.memory_note ?? '—'),
      row('최대 wired VRAM 비율', (m) => num(m.memory.max_wired_vram_pct, '%')),
    ] },
    { title: '스토리지 & 낸드', eyebrow: '04 / STORAGE', rows: [
      row('기본 SSD', (m) => num(m.storage.base_ssd_gb, 'GB')),
      row('최대 SSD', (m) => num(m.storage.max_ssd_gb, 'GB')),
      row('기본 모델 NAND 칩 수', (m) => num(m.storage.base_ssd_nand_count, '개')),
      row('사용자 교체', (m) => m.storage.is_user_replaceable == null ? '미확인' : bool(m.storage.is_user_replaceable)),
      row('스토리지 유의', (m) => m.storage.storage_note ?? '—'),
    ] },
    { title: '디스플레이', eyebrow: '05 / DISPLAY', rows: [
      row('패널', (m) => m.display.panel_type ?? (DESKTOP_GROUPS.has(m.comparison_group) && m.screen_size_inch == null ? '해당 없음' : '미확인')),
      row('해상도', (m) => text(m.display.resolution_px)),
      row('픽셀 밀도', (m) => num(m.display.ppi, 'ppi')),
      row('주사율', (m) => num(m.display.refresh_rate_hz, 'Hz')),
      row('SDR 최대 밝기', (m) => num(m.display.sdr_max_nits, 'nits')),
      row('HDR 피크 밝기', (m) => num(m.display.hdr_peak_nits, 'nits')),
      row('PWM 플리커', (m) => m.display.has_pwm_flicker == null ? '미확인' : m.display.has_pwm_flicker ? '있음' : '없음'),
      row('나노 텍스처 옵션', (m) => m.display.nano_texture_option.available ? `지원${m.display.nano_texture_option.add_price_usd ? ` (+US$${m.display.nano_texture_option.add_price_usd})` : ''}` : '미지원'),
    ] },
    { title: '포트 & 확장성', eyebrow: '06 / PORTS', rows: [
      row('최대 외장 디스플레이', (m) => num(m.ports.max_external_displays, '대')),
      row('최대 대수에 클램쉘 필요', (m) => DESKTOP_GROUPS.has(m.comparison_group) ? '해당 없음' : m.ports.clamshell_required_for_max_displays == null ? '미확인' : yesNo(m.ports.clamshell_required_for_max_displays)),
      row('Thunderbolt', (m) => m.ports.thunderbolt_version ? `${m.ports.thunderbolt_version} · ${m.ports.thunderbolt_port_count}포트` : '미확인'),
      row('HDMI', (m) => text(m.ports.hdmi_version)),
      row('SDXC 슬롯', (m) => bool(m.ports.has_sdxc_slot)),
      row('MagSafe', (m) => bool(m.ports.has_magsafe)),
      row('이더넷', (m) => m.comparison_group === 'macbook' && m.ports.ethernet_spec == null ? '해당 없음' : text(m.ports.ethernet_spec)),
      row('Wi-Fi', (m) => text(m.ports.wifi_version)),
      row('Bluetooth', (m) => text(m.ports.bluetooth_version)),
    ] },
  );
  metricGroups.push(
    { title: '발열 · 지속 성능 · SSD', eyebrow: '07 / COOLING & STORAGE', rows: [
      { label: '최대 팬 소음', a: A.thermals.max_fan_noise_dba, b: B.thermals.max_fan_noise_dba },
      ...benchmarkRows(A, B),
      { label: '지속 부하 유지율', a: A.thermals.sustained_throttle_retention_pct, b: B.thermals.sustained_throttle_retention_pct },
      { label: 'LLM 토큰 생성 (8B Q4_K_M)', a: A.thermals.llm_token_gen_tps, b: B.thermals.llm_token_gen_tps },
      { label: 'SoC 최대 소비전력', a: A.thermals.soc_max_power_w, b: B.thermals.soc_max_power_w },
      { label: 'SSD 순차 읽기', a: A.storage.ssd_seq_read_mbps, b: B.storage.ssd_seq_read_mbps },
      { label: 'SSD 순차 쓰기', a: A.storage.ssd_seq_write_mbps, b: B.storage.ssd_seq_write_mbps },
    ] },
    { title: '배터리 & 전원', eyebrow: '08 / BATTERY', rows: [
      { label: '배터리 용량', a: A.battery.battery_capacity_wh, b: B.battery.battery_capacity_wh },
      { label: '동봉 어댑터', a: A.battery.bundled_adapter_w, b: B.battery.bundled_adapter_w },
      { label: '실측 Wi-Fi 배터리', a: A.battery.real_battery_wifi_hours, b: B.battery.real_battery_wifi_hours },
    ] },
  );
  const bwA = A.memory.memory_bandwidth_gbps, bwB = B.memory.memory_bandwidth_gbps;
  shareRows = [
    { label: 'CPU 코어', a: A.soc.cpu_cores_total, b: B.soc.cpu_cores_total, unit: '코어', polarity: 'higher' },
    { label: 'GPU 코어', a: A.soc.gpu_cores, b: B.soc.gpu_cores, unit: '코어', polarity: 'higher' },
    { label: '메모리 대역폭', a: bwA, b: bwB, unit: 'GB/s', polarity: 'higher' },
    { label: '최대 RAM', a: A.memory.max_ram_gb, b: B.memory.max_ram_gb, unit: 'GB', polarity: 'higher' },
    { label: '기본 SSD', a: A.storage.base_ssd_gb, b: B.storage.base_ssd_gb, unit: 'GB', polarity: 'higher', format: 'storage' },
  ];
  keyRows = [
    { label: '출시가', a: priceLabel(A), b: priceLabel(B) },
    specRow(specGroups, '칩'),
    renamedRow(specRow(specGroups, 'CPU 구성'), 'CPU'),
    renamedRow(specRow(specGroups, 'GPU 코어'), 'GPU'),
    specRow(specGroups, '메모리 대역폭'),
    combinedRow('RAM', specRow(specGroups, '기본 RAM'), specRow(specGroups, '최대 RAM'), '/ 최대'),
    combinedRow('SSD', specRow(specGroups, '기본 SSD'), specRow(specGroups, '최대 SSD'), '/ 최대'),
    { label: '디스플레이', a: displaySummary(A), b: displaySummary(B) },
    renamedRow(metricRow(metricGroups, '배터리 용량'), '배터리'),
    specRow(specGroups, '무게'),
    specRow(specGroups, '마감'),
    specRow(specGroups, '최대 외장 디스플레이'),
    specRow(specGroups, 'Thunderbolt'),
    renamedRow(metricRow(metricGroups, '지속 부하 유지율'), '지속 성능 유지율'),
  ];
  return { specGroups, metricGroups, shareRows, keyRows };
}

function buildIphoneSpecs(A: IphoneDevice, B: IphoneDevice, newestReleaseByGroup: Map<string, string>): CompareSpecs {
  const specGroups: SpecGroup[] = [];
  const metricGroups: MetricGroup[] = [];
  let shareRows: ShareRow[] = [];
  let keyRows: Row[] = [];
  specGroups.push(
    { title: '기본 식별', eyebrow: '01 / IDENTITY', rows: [
      ...identityRows(A, B, newestReleaseByGroup),
      { label: '화면 크기', a: `${A.screen_size_inch}"`, b: `${B.screen_size_inch}"` },
      { label: '크기', a: text(A.dimensions), b: text(B.dimensions) },
      { label: '무게', a: weightText(A), b: weightText(B) },
      { label: '방수', a: text(A.water_resistance), b: text(B.water_resistance) },
      { label: '마감', a: finishesText(A), b: finishesText(B) },
    ] },
    { title: '디스플레이 & 카메라', eyebrow: '02 / DISPLAY & CAMERA', rows: [
      { label: '주사율', a: num(A.refresh_rate_hz, 'Hz'), b: num(B.refresh_rate_hz, 'Hz') },
      { label: '망원 카메라', a: A.telephoto.available ? `${num(A.telephoto.optical_zoom_x, 'x')} 광학 줌` : '미탑재', b: B.telephoto.available ? `${num(B.telephoto.optical_zoom_x, 'x')} 광학 줌` : '미탑재' },
      { label: 'ProRes 녹화', a: A.prores_recording, b: B.prores_recording },
    ] },
    { title: '메모리 & 연결', eyebrow: '03 / MEMORY & PORTS', rows: [
      { label: 'RAM', a: num(A.ram_gb, 'GB'), b: num(B.ram_gb, 'GB') },
      { label: '저장공간', a: storageOpts(A), b: storageOpts(B) },
      { label: 'USB-C 속도', a: text(A.usb_c_speed), b: text(B.usb_c_speed) },
      { label: '모뎀', a: A.modem, b: B.modem },
    ] },
  );
  metricGroups.push(
    { title: '벤치마크 & 배터리', eyebrow: '04 / MEASURED', rows: [
      ...benchmarkRows(A, B),
      { label: '배터리 용량 (mAh)', a: A.battery_capacity_mah, b: B.battery_capacity_mah },
      { label: '실측 배터리 시간', a: A.real_battery_hours, b: B.real_battery_hours },
    ] },
  );
  shareRows = [
    { label: 'RAM', a: A.ram_gb, b: B.ram_gb, unit: 'GB', polarity: 'higher' },
    { label: '주사율', a: A.refresh_rate_hz, b: B.refresh_rate_hz, unit: 'Hz', polarity: 'higher' },
    { label: '망원 줌', a: A.telephoto.optical_zoom_x, b: B.telephoto.optical_zoom_x, unit: 'x', polarity: 'higher' },
  ];
  keyRows = [
    { label: '출시가', a: priceLabel(A), b: priceLabel(B) },
    specRow(specGroups, '칩'),
    specRow(specGroups, 'RAM'),
    specRow(specGroups, '저장공간'),
    specRow(specGroups, '주사율'),
    specRow(specGroups, '무게'),
    specRow(specGroups, '방수'),
    specRow(specGroups, '마감'),
    specRow(specGroups, '망원 카메라'),
    specRow(specGroups, 'USB-C 속도'),
    specRow(specGroups, '모뎀'),
    renamedRow(metricRow(metricGroups, '배터리 용량 (mAh)'), '배터리 용량'),
    metricRow(metricGroups, '실측 배터리 시간'),
  ];
  return { specGroups, metricGroups, shareRows, keyRows };
}

function buildIpadSpecs(A: IpadDevice, B: IpadDevice, newestReleaseByGroup: Map<string, string>): CompareSpecs {
  const specGroups: SpecGroup[] = [];
  const metricGroups: MetricGroup[] = [];
  let shareRows: ShareRow[] = [];
  let keyRows: Row[] = [];
  specGroups.push(
    { title: '기본 식별', eyebrow: '01 / IDENTITY', rows: [
      ...identityRows(A, B, newestReleaseByGroup),
      { label: '화면 크기', a: `${A.screen_size_inch}"`, b: `${B.screen_size_inch}"` },
      { label: '크기', a: text(A.dimensions), b: text(B.dimensions) },
      { label: '무게', a: weightText(A), b: weightText(B) },
      { label: '마감', a: finishesText(A), b: finishesText(B) },
    ] },
    { title: '디스플레이', eyebrow: '02 / DISPLAY', rows: [
      { label: '패널', a: A.panel_type, b: B.panel_type },
      { label: '주사율', a: num(A.refresh_rate_hz, 'Hz'), b: num(B.refresh_rate_hz, 'Hz') },
      { label: 'SDR 최대 밝기', a: num(A.sdr_max_nits, 'nits'), b: num(B.sdr_max_nits, 'nits') },
    ] },
    { title: '성능 & 확장', eyebrow: '03 / PERFORMANCE & PORTS', rows: [
      { label: 'RAM', a: num(A.ram_gb, 'GB'), b: num(B.ram_gb, 'GB') },
      { label: '저장공간', a: storageOpts(A), b: storageOpts(B) },
      { label: 'CPU 컷칩(용량별)', a: A.cpu_binning, b: B.cpu_binning },
      { label: '커넥터', a: A.connector, b: B.connector },
      { label: '생체 인증', a: A.biometric, b: B.biometric },
      { label: 'Apple Pencil', a: A.apple_pencil, b: B.apple_pencil },
    ] },
  );
  metricGroups.push({ title: '벤치마크', eyebrow: '04 / MEASURED', rows: benchmarkRows(A, B) });
  shareRows = [
    { label: 'RAM', a: A.ram_gb, b: B.ram_gb, unit: 'GB', polarity: 'higher' },
    { label: '주사율', a: A.refresh_rate_hz, b: B.refresh_rate_hz, unit: 'Hz', polarity: 'higher' },
    { label: 'SDR 밝기', a: A.sdr_max_nits, b: B.sdr_max_nits, unit: 'nits', polarity: 'higher' },
  ];
  keyRows = [
    { label: '출시가', a: priceLabel(A), b: priceLabel(B) },
    specRow(specGroups, '칩'),
    specRow(specGroups, 'RAM'),
    specRow(specGroups, '저장공간'),
    specRow(specGroups, '무게'),
    specRow(specGroups, '마감'),
    specRow(specGroups, '패널'),
    specRow(specGroups, '주사율'),
    specRow(specGroups, 'SDR 최대 밝기'),
    specRow(specGroups, 'CPU 컷칩(용량별)'),
    specRow(specGroups, '커넥터'),
    specRow(specGroups, '생체 인증'),
    specRow(specGroups, 'Apple Pencil'),
  ];
  return { specGroups, metricGroups, shareRows, keyRows };
}

function buildWatchSpecs(A: WatchDevice, B: WatchDevice, newestReleaseByGroup: Map<string, string>): CompareSpecs {
  const specGroups: SpecGroup[] = [];
  const metricGroups: MetricGroup[] = [];
  let shareRows: ShareRow[] = [];
  let keyRows: Row[] = [];
  specGroups.push(
    { title: '기본 식별', eyebrow: '01 / IDENTITY', rows: identityRows(A, B, newestReleaseByGroup) },
    { title: '디스플레이 & 케이스', eyebrow: '02 / DISPLAY & CASE', rows: [
      { label: 'SiP', a: A.sip_chip, b: B.sip_chip },
      { label: '케이스 소재', a: A.case_materials.join(' / '), b: B.case_materials.join(' / ') },
      { label: '케이스 크기', a: A.case_sizes_mm.map((s) => `${s}mm`).join(' / '), b: B.case_sizes_mm.map((s) => `${s}mm`).join(' / ') },
      { label: 'LTPO 주사율', a: num(A.ltpO_refresh_hz, 'Hz'), b: num(B.ltpO_refresh_hz, 'Hz') },
      { label: '최대 밝기', a: num(A.max_brightness_nits, 'nits'), b: num(B.max_brightness_nits, 'nits') },
      { label: '고속 충전', a: bool(A.fast_charge_supported), b: bool(B.fast_charge_supported) },
      { label: '센서 삭감', a: A.sensor_cuts.length ? A.sensor_cuts.join(', ') : '없음', b: B.sensor_cuts.length ? B.sensor_cuts.join(', ') : '없음' },
    ] },
  );
  metricGroups.push({ title: '벤치마크 & 배터리', eyebrow: '03 / MEASURED', rows: [
    ...benchmarkRows(A, B),
    { label: '실측 배터리 시간', a: A.real_battery_hours, b: B.real_battery_hours },
  ] });
  shareRows = [
    { label: '최대 밝기', a: A.max_brightness_nits, b: B.max_brightness_nits, unit: 'nits', polarity: 'higher' },
    { label: '주사율', a: A.ltpO_refresh_hz, b: B.ltpO_refresh_hz, unit: 'Hz', polarity: 'higher' },
  ];
  keyRows = [
    { label: '출시가', a: priceLabel(A), b: priceLabel(B) },
    specRow(specGroups, 'SiP'),
    specRow(specGroups, '케이스 소재'),
    specRow(specGroups, '케이스 크기'),
    specRow(specGroups, 'LTPO 주사율'),
    specRow(specGroups, '최대 밝기'),
    specRow(specGroups, '고속 충전'),
    specRow(specGroups, '센서 삭감'),
    metricRow(metricGroups, '실측 배터리 시간'),
  ];
  return { specGroups, metricGroups, shareRows, keyRows };
}

function buildCatalogSpecs(A: CatalogDevice, B: CatalogDevice, newestReleaseByGroup: Map<string, string>): CompareSpecs {
  const specGroups: SpecGroup[] = [];
  const metricGroups: MetricGroup[] = [];
  let shareRows: ShareRow[] = [];
  let keyRows: Row[] = [];
  const val = (value: string | number | null | undefined) => value == null || value === '' ? '미확인' : String(value);
  const numUnit = (value: number | null, unit: string) => value == null ? '미확인' : `${value.toLocaleString('ko-KR')} ${unit}`;
  const catalogRows: Row[] = [
    { label: '카테고리', a: A.category_label, b: B.category_label },
    { label: '칩', a: val(A.chip), b: val(B.chip) },
    { label: '연결', a: val(A.connectivity), b: val(B.connectivity) },
    { label: '오디오/미디어', a: val(A.audio), b: val(B.audio) },
    { label: '디스플레이', a: val(A.display), b: val(B.display) },
    { label: '해상도', a: val(A.resolution), b: val(B.resolution) },
    { label: '밝기', a: numUnit(A.brightness_nits, 'nits'), b: numUnit(B.brightness_nits, 'nits') },
    { label: '주사율', a: numUnit(A.refresh_hz, 'Hz'), b: numUnit(B.refresh_hz, 'Hz') },
    { label: '배터리/청취', a: numUnit(A.battery_hours, 'h'), b: numUnit(B.battery_hours, 'h') },
    { label: '무게', a: numUnit(A.weight_g, 'g'), b: numUnit(B.weight_g, 'g') },
    { label: '메모리 대역폭', a: numUnit(A.memory_bandwidth_gbps, 'GB/s'), b: numUnit(B.memory_bandwidth_gbps, 'GB/s') },
    { label: '포트', a: val(A.ports), b: val(B.ports) },
    { label: '내구성', a: val(A.water_resistance), b: val(B.water_resistance) },
    { label: '호환성', a: val(A.compatibility), b: val(B.compatibility) },
  ];
  specGroups.push(
    { title: '기본 식별', eyebrow: '01 / IDENTITY', rows: identityRows(A, B, newestReleaseByGroup) },
    { title: '핵심 사양', eyebrow: '02 / SPECS', rows: catalogRows },
  );
  metricGroups.push({ title: '벤치마크', eyebrow: '03 / MEASURED', rows: benchmarkRows(A, B) });
  shareRows = [];
  if (A.brightness_nits != null || B.brightness_nits != null) shareRows.push({ label: '최대 밝기', a: A.brightness_nits, b: B.brightness_nits, unit: 'nits', polarity: 'higher' });
  if (A.refresh_hz != null || B.refresh_hz != null) shareRows.push({ label: '주사율', a: A.refresh_hz, b: B.refresh_hz, unit: 'Hz', polarity: 'higher' });
  if (A.battery_hours != null || B.battery_hours != null) shareRows.push({ label: '배터리/청취', a: A.battery_hours, b: B.battery_hours, unit: 'h', polarity: 'higher' });
  if (A.weight_g != null || B.weight_g != null) shareRows.push({ label: '무게', a: A.weight_g, b: B.weight_g, unit: 'g', polarity: 'lower' });
  if (A.memory_bandwidth_gbps != null || B.memory_bandwidth_gbps != null) shareRows.push({ label: '메모리 대역폭', a: A.memory_bandwidth_gbps, b: B.memory_bandwidth_gbps, unit: 'GB/s', polarity: 'higher' });
  keyRows = [];
  return { specGroups, metricGroups, shareRows, keyRows };
}

/** 비교 모델 패밀리에 맞는 스펙 행 묶음을 만든다. 대응 패밀리가 없으면 빈 묶음을 반환한다. */
export function buildCompareSpecs(deviceA: Device, deviceB: Device, newestReleaseByGroup: Map<string, string>): CompareSpecs {
  if (isMacDevice(deviceA) && isMacDevice(deviceB)) return buildMacSpecs(deviceA, deviceB, newestReleaseByGroup);
  if (deviceA.comparison_group === 'iphone' && deviceB.comparison_group === 'iphone') return buildIphoneSpecs(deviceA, deviceB, newestReleaseByGroup);
  if (deviceA.comparison_group === 'ipad' && deviceB.comparison_group === 'ipad') return buildIpadSpecs(deviceA, deviceB, newestReleaseByGroup);
  if (deviceA.comparison_group === 'watch' && deviceB.comparison_group === 'watch') return buildWatchSpecs(deviceA, deviceB, newestReleaseByGroup);
  if (isCatalogDevice(deviceA) && isCatalogDevice(deviceB)) return buildCatalogSpecs(deviceA, deviceB, newestReleaseByGroup);
  return { specGroups: [], metricGroups: [], shareRows: [], keyRows: [] };
}
