import test from 'node:test';
import assert from 'node:assert/strict';
import { COMPARISON_GROUPS, modelsInGroup, subLineupLabel } from '../src/data/models';
import { buildPickerSections } from '../src/lib/compare-picker';
import { shortName } from '../src/lib/format';

test('buildPickerSections는 전 그룹의 sub_lineup 순서·라벨·옵션·predecessor 매핑을 유지한다', () => {
  for (const group of COMPARISON_GROUPS) {
    const groupModels = modelsInGroup(group);
    const sections = buildPickerSections(group, groupModels);

    const expectedSubs: string[] = [];
    for (const model of groupModels) {
      if (!expectedSubs.includes(model.sub_lineup)) expectedSubs.push(model.sub_lineup);
    }

    assert.deepEqual(sections.map((s) => s.sub), expectedSubs, group);

    for (const section of sections) {
      assert.equal(section.label, subLineupLabel(group, section.sub), `${group}/${section.sub}`);
      const expectedModels = groupModels.filter((m) => m.sub_lineup === section.sub);
      assert.deepEqual(
        section.options,
        expectedModels.map((model) => ({
          id: model.id,
          name: model.name,
          shortName: shortName(model.name, group),
          predecessor: model.predecessor_id ?? '',
        })),
        `${group}/${section.sub} options`,
      );
    }
  }
});
