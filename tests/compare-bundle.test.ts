import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import {
  COMPARISON_GROUPS,
  GROUP_LABEL,
  defaultPairForGroup,
  defaultPairForModel,
  models,
  modelsById,
  modelsInGroup,
} from '../src/data/models';
import {
  BUILD_VERSION,
  COMPARE_MODEL_INDEX,
  DEFAULT_NEWEST_RELEASE_BY_GROUP,
  DEFAULT_PAIR_HREF_BY_GROUP,
  GROUP_TABS,
  PREDECESSOR_NAMES,
  getDefaultPairIds,
  getModelGroup,
  getModelStatusLabel,
} from '../src/data/compare-routing-index';
import { loadGroupModels } from '../src/data/group-loader';
import { buildNewestReleaseByGroup, statusLabel } from '../src/lib/format';
import { hashVersion } from '../src/lib/hash-version';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const astroBin = path.join(rootDir, 'node_modules/astro/bin/astro.mjs');

test('정적 임포트 회귀: compare/[pair].astro, spec-builders.ts, version.ts, compare-picker.ts는 전체 models/modelsById를 정적 임포트하지 않는다', () => {
  const guardedFiles = [
    'src/pages/compare/[pair].astro',
    'src/lib/spec-builders.ts',
    'src/lib/version.ts',
    'src/lib/compare-picker.ts',
  ];

  const forbiddenImportPatterns = [
    /from\s+['"][^'"]*\/data\/models(?:\.ts)?['"]/,
    /from\s+['"][^'"]*\/lib\/compare-index(?:\.ts)?['"]/,
    /import\s*\{[^}]*\b(?:models|modelsById|modelsByGroup|modelsInGroup)\b[^}]*\}\s*from/,
  ];

  for (const relPath of guardedFiles) {
    const content = readFileSync(path.join(rootDir, relPath), 'utf8');
    for (const pattern of forbiddenImportPatterns) {
      assert.equal(
        pattern.test(content),
        false,
        `${relPath} must not statically import full models/modelsById/compare-index (matched ${pattern})`,
      );
    }
  }
});

test('정적 비교 라우팅 인덱스: compare-routing-index.ts가 최신 models 데이터와 100% 일치한다', () => {
  assert.equal(BUILD_VERSION, hashVersion(JSON.stringify(models)));

  const freshNewest = buildNewestReleaseByGroup(models);
  assert.deepEqual(DEFAULT_NEWEST_RELEASE_BY_GROUP, Object.fromEntries(freshNewest.entries()));

  for (const group of COMPARISON_GROUPS) {
    const pair = defaultPairForGroup(group);
    const expectedHref = pair ? `/compare/${pair[0].id}-vs-${pair[1].id}` : null;
    assert.equal(DEFAULT_PAIR_HREF_BY_GROUP[group], expectedHref, group);
  }

  const expectedTabs = COMPARISON_GROUPS.map((group) => {
    const pair = defaultPairForGroup(group);
    return {
      group,
      label: GROUP_LABEL[group],
      count: modelsInGroup(group).length,
      href: pair ? `/compare/${pair[0].id}-vs-${pair[1].id}` : null,
    };
  });
  assert.deepEqual(GROUP_TABS, expectedTabs);

  assert.equal(Object.keys(COMPARE_MODEL_INDEX).length, models.length);
  for (const model of models) {
    const entry = COMPARE_MODEL_INDEX[model.id];
    assert.ok(entry, `missing index entry for ${model.id}`);
    assert.equal(getModelGroup(entry), model.comparison_group, model.id);
    assert.equal(getModelStatusLabel(entry), statusLabel(model, models, freshNewest), model.id);
    assert.equal(entry[3], model.release_date, model.id);

    const pair = defaultPairForModel(model);
    assert.deepEqual(
      getDefaultPairIds(model.id),
      pair ? [pair[0].id, pair[1].id] : null,
      model.id,
    );

    if (model.predecessor_id) {
      assert.equal(
        PREDECESSOR_NAMES[model.predecessor_id],
        modelsById.get(model.predecessor_id)?.name,
        model.id,
      );
    }
  }
});

test('동적 그룹 로더: loadGroupModels(group)는 16개 전 그룹에서 modelsInGroup(group)과 동일한 결과를 반환한다', async () => {
  for (const group of COMPARISON_GROUPS) {
    const loaded = await loadGroupModels(group);
    assert.deepEqual(loaded, modelsInGroup(group), group);
  }
});

test('청크 분리 회귀: 프로덕션 빌드에서 compare 엔트리는 100 KiB 미만이고 16개 그룹이 별도 동적 청크로 분리된다', () => {
  const chunksDir = path.join(rootDir, 'dist/server/chunks');
  if (!existsSync(chunksDir)) {
    execFileSync(process.execPath, [astroBin, 'build'], {
      cwd: rootDir,
      stdio: 'pipe',
    });
  }

  const chunkFiles = readdirSync(chunksDir).filter((file) => file.endsWith('.mjs'));
  const pairChunkName = chunkFiles.find((file) => /^_pair__[^/]+\.mjs$/.test(file));
  assert.ok(pairChunkName, 'dist/server/chunks/ must contain _pair__*.mjs');

  const pairChunkPath = path.join(chunksDir, pairChunkName);
  const pairChunkSize = statSync(pairChunkPath).size;
  assert.ok(
    pairChunkSize < 102_400,
    `compare entry chunk ${pairChunkName} must be under 100 KiB (actual: ${pairChunkSize} bytes)`,
  );

  const pairContent = readFileSync(pairChunkPath, 'utf8');
  for (const group of COMPARISON_GROUPS) {
    const groupChunks = chunkFiles.filter((file) => file.startsWith(`${group}_`) && file.endsWith('.mjs'));
    assert.ok(
      groupChunks.length > 0,
      `dist/server/chunks/ must emit a separate chunk for group "${group}"`,
    );
    const hasDynamicImport = groupChunks.some((chunkFile) =>
      pairContent.includes(`import("./${chunkFile}")`) || pairContent.includes(`import('./${chunkFile}')`),
    );
    assert.ok(
      hasDynamicImport,
      `${pairChunkName} must dynamically import chunk for group "${group}" (${groupChunks.join(', ')})`,
    );
  }

  // 전체 기기 데이터 배열이 _pair__ 엔트리 청크에 인라인되지 않았는지 확인한다.
  for (const forbiddenSymbol of ['macbookModels', 'iphoneModels', 'ipadModels', 'siliconModels', 'catalogModels']) {
    assert.equal(
      pairContent.includes(`const ${forbiddenSymbol}`),
      false,
      `${pairChunkName} must not inline ${forbiddenSymbol}`,
    );
  }
});
