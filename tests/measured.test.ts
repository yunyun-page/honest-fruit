import test from 'node:test';
import assert from 'node:assert/strict';
import { models, modelsById } from '../src/data/models';
import { deviceMeasurements, measuredCoverage, recentMeasurementLog } from '../src/lib/measured';

test('measuredCoverage: not_applicable 항목은 분모에서 제외하고 measured/total을 정확히 센다', () => {
  const m = (status: 'measured' | 'unmeasured' | 'not_applicable') =>
    status === 'measured'
      ? { status, value: 100, unit: 'pts', source_name: 'Src', source_url: 'https://example.com' }
      : { status, value: null, unit: 'pts', reason: 'test' };

  const synthetic = {
    comparison_group: 'iphone',
    benchmarks: {
      geekbench6_single: m('measured'),
      geekbench6_multi: m('unmeasured'),
      geekbench6_metal: m('not_applicable'),
      cinebench_2024_single: m('not_applicable'),
      cinebench_2024_multi_10min: m('not_applicable'),
    },
    battery_capacity_mah: m('measured'),
    real_battery_hours: m('unmeasured'),
  } as unknown as Parameters<typeof measuredCoverage>[0];

  assert.deepEqual(measuredCoverage(synthetic), { measured: 2, total: 4 });

  for (const model of models) {
    const { measured, total } = measuredCoverage(model);
    assert.ok(total > 0, `${model.id} total`);
    assert.ok(measured >= 0 && measured <= total, `${model.id} measured`);
  }
});

test('deviceMeasurements: MacBook Pro 14 M5는 벤치마크 5종을 포함한다', () => {
  const model = modelsById.get('mbp-14-m5');
  assert.ok(model);
  const labels = deviceMeasurements(model).map((item) => item.label);
  assert.ok(labels.includes('Geekbench 6 싱글'));
  assert.ok(labels.includes('SSD 순차 읽기'));
  assert.ok(labels.includes('실측 Wi-Fi 배터리'));
});

test('recentMeasurementLog: 측정일 내림차순이고 출처 URL을 포함한다', () => {
  const entries = recentMeasurementLog(models, 12);
  assert.ok(entries.length > 0);
  for (let i = 1; i < entries.length; i += 1) {
    assert.ok(entries[i - 1].date >= entries[i].date, 'date desc');
  }
  for (const entry of entries) {
    assert.ok(entry.sourceUrl.startsWith('https://'));
    assert.ok(entry.valueText.length > 0);
  }
});
