import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { models } from '../src/data/models';
import { BUILD_VERSION } from '../src/lib/version';
import { DeviceSchema } from '../src/schemas/device';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const astroBin = path.join(rootDir, 'node_modules/astro/bin/astro.mjs');

function collectJsFiles(dir: string): string[] {
  const files: string[] = [];
  for (const entry of readdirSync(dir)) {
    const fullPath = path.join(dir, entry);
    if (statSync(fullPath).isDirectory()) {
      files.push(...collectJsFiles(fullPath));
    } else if (entry.endsWith('.mjs') || entry.endsWith('.js')) {
      files.push(fullPath);
    }
  }
  return files;
}

test('스키마 회귀: 모든 정적 모델이 DeviceSchema.safeParse를 통과하고 객체 형태가 동일하다', () => {
  assert.ok(models.length > 0, 'models must not be empty');
  for (const model of models) {
    const parsed = DeviceSchema.safeParse(model);
    assert.equal(
      parsed.success,
      true,
      `${model.id}: ${parsed.success ? '' : parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join(', ')}`,
    );
    if (parsed.success) {
      assert.deepEqual(parsed.data, model, `${model.id}: parsed output must match static model`);
    }
  }
});

test('서버 번들 회귀: 프로덕션 dist/server/ 청크에 zod 런타임 코드가 포함되지 않는다', () => {
  execFileSync(process.execPath, [astroBin, 'build'], {
    cwd: rootDir,
    stdio: 'pipe',
  });

  const serverDir = path.join(rootDir, 'dist/server');
  const jsFiles = collectJsFiles(serverDir);
  assert.ok(jsFiles.length > 0, 'dist/server/ must contain built JS chunks');

  const measuredChunks = jsFiles.filter((file) => /\/chunks\/measured_[^/]+\.mjs$/.test(file));
  assert.ok(measuredChunks.length > 0, 'dist/server/chunks/ must contain measured_*.mjs');

  const zodPattern = /\bzod\b|ZodError|\$Zod|zod\/v4|DeviceSchema/i;
  for (const file of jsFiles) {
    const content = readFileSync(file, 'utf8');
    const match = zodPattern.exec(content);
    assert.equal(
      match,
      null,
      `${path.relative(rootDir, file)} must not include zod/DeviceSchema runtime code (matched: ${match?.[0]})`,
    );
  }
});

test('서버 번들 회귀: dist/server/ 청크에 런타임 해싱 코드가 없고 _pair_ 청크와 version.json이 BUILD_VERSION과 일치한다', () => {
  execFileSync(process.execPath, [astroBin, 'build'], {
    cwd: rootDir,
    stdio: 'pipe',
  });

  const serverDir = path.join(rootDir, 'dist/server');
  const jsFiles = collectJsFiles(serverDir);
  assert.ok(jsFiles.length > 0, 'dist/server/ must contain built JS chunks');

  for (const file of jsFiles) {
    const content = readFileSync(file, 'utf8');
    assert.equal(
      content.includes('hashVersion'),
      false,
      `${path.relative(rootDir, file)} must not include hashVersion runtime code`,
    );
    assert.equal(
      content.includes('JSON.stringify(models)'),
      false,
      `${path.relative(rootDir, file)} must not include JSON.stringify(models)`,
    );
  }

  const versionJsonPath = path.join(rootDir, 'dist/client/version.json');
  const versionPayload = JSON.parse(readFileSync(versionJsonPath, 'utf8')) as { version: string };
  assert.equal(
    versionPayload.version,
    BUILD_VERSION,
    `dist/client/version.json (${versionPayload.version}) must match BUILD_VERSION (${BUILD_VERSION})`,
  );

  const pairChunks = jsFiles.filter((file) => /\/chunks\/_pair_[^/]+\.mjs$/.test(file));
  assert.ok(pairChunks.length > 0, 'dist/server/chunks/ must contain _pair_*.mjs');

  const pairContent = pairChunks.map((file) => readFileSync(file, 'utf8')).join('\n');
  const embeddedPattern = new RegExp(`BUILD_VERSION\\s*=\\s*["']${versionPayload.version}["']`);
  assert.match(
    pairContent,
    embeddedPattern,
    `_pair_ chunk must embed BUILD_VERSION literal (${versionPayload.version}) matching dist/client/version.json`,
  );
});
