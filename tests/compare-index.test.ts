import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import {
  COMPARISON_GROUPS,
  defaultPairForGroup,
  GROUP_LABEL,
  models,
  modelsById,
  subLineupLabel,
} from '../src/data/models';
import productImageIds from '../src/data/image-ids.json';
import { buildNewestReleaseByGroup, shortName } from '../src/lib/format';
import {
  defaultNewestReleaseByGroup,
  groupTabs,
  pickerGroupsByCategory,
  productImageSet,
} from '../src/lib/compare-index';

test('defaultNewestReleaseByGroup는 buildNewestReleaseByGroup(models)와 일치한다', () => {
  const fresh = buildNewestReleaseByGroup(models);
  assert.deepEqual([...defaultNewestReleaseByGroup.entries()], [...fresh.entries()]);
});

test('productImageSet은 image-ids.json의 모든 id를 포함한다', () => {
  const fresh = new Set<string>(productImageIds);
  assert.equal(productImageSet.size, fresh.size);
  for (const id of fresh) {
    assert.ok(productImageSet.has(id), id);
  }
});

test('public/images에는 .jpg가 없고 image-ids.json의 모든 id가 256px 이하 WebP로 존재한다', async () => {
  const imageDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public/images');
  const files = readdirSync(imageDir);
  const jpgFiles = files.filter((name) => name.endsWith('.jpg'));
  assert.deepEqual(jpgFiles, [], `남아있는 .jpg 파일: ${jpgFiles.join(', ')}`);

  assert.ok(productImageIds.length > 0, 'image-ids.json이 비어 있지 않아야 한다');
  for (const id of productImageIds) {
    const webpPath = path.join(imageDir, `${id}.webp`);
    assert.ok(existsSync(webpPath), `누락된 WebP 파일: ${webpPath}`);
    const meta = await sharp(webpPath).metadata();
    assert.equal(meta.format, 'webp', `${id}.webp 포맷 불일치: ${meta.format}`);
    assert.ok(meta.width != null && meta.width <= 256, `${id}.webp 너비 초과: ${meta.width}`);
  }
});

test('groupTabs는 전 그룹의 라벨·개수·기본쌍 링크가 미캐시 계산과 일치한다', () => {
  const expected = COMPARISON_GROUPS.map((group) => {
    const pair = defaultPairForGroup(group);
    return {
      group,
      label: GROUP_LABEL[group],
      count: models.filter((m) => m.comparison_group === group).length,
      href: pair ? `/compare/${pair[0].id}-vs-${pair[1].id}` : null,
    };
  });
  assert.deepEqual(groupTabs, expected);
});

test('pickerGroupsByCategory는 전 그룹의 sub_lineup 순서·라벨·옵션 순서가 미캐시 계산과 일치한다', () => {
  assert.equal(pickerGroupsByCategory.size, COMPARISON_GROUPS.length);

  for (const group of COMPARISON_GROUPS) {
    const groupModels = models
      .filter((m) => m.comparison_group === group)
      .map((m) => ({
        id: m.id,
        name: m.name,
        sub: m.sub_lineup,
        predecessor: m.predecessor_id ?? '',
      }));
    const subOrder = [...new Set(groupModels.map((m) => m.sub))];
    const expectedSections = subOrder.map((sub) => ({
      sub,
      label: subLineupLabel(group, sub),
      options: groupModels
        .filter((m) => m.sub === sub)
        .map((m) => ({
          id: m.id,
          name: m.name,
          shortName: shortName(m.name, group),
          predecessor: m.predecessor,
        })),
    }));

    assert.deepEqual(pickerGroupsByCategory.get(group), expectedSections, group);
  }
});

test('교차 그룹 허용쌍(Mac Pro ↔ Mac Studio)에서도 deviceA 그룹 키로 피커를 조회한다', () => {
  const macPro = modelsById.get('mac-pro-m2-ultra')!;
  const sections = pickerGroupsByCategory.get(macPro.comparison_group);
  assert.ok(sections && sections.length > 0);
  assert.deepEqual(
    sections.flatMap((s) => s.options.map((o) => o.id)),
    ['mac-pro-m2-ultra'],
  );
});
