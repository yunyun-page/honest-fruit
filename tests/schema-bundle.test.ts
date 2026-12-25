import test from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { models } from '../src/data/models';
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

  const serverContents = jsFiles.map((file) => ({
    file,
    content: readFileSync(file, 'utf8'),
  }));
  const hasBundledModels = serverContents.some(
    ({ file, content }) =>
      /\/chunks\/measured_[^/]+\.mjs$/.test(file) || content.includes(models[0].id),
  );
  assert.ok(
    hasBundledModels,
    'dist/server/ chunks must include bundled model data (measured_*.mjs or inlined SSR route chunk)',
  );

  const zodPattern = /\bzod\b|ZodError|\$Zod|zod\/v4|DeviceSchema/i;
  for (const { file, content } of serverContents) {
    const match = zodPattern.exec(content);
    assert.equal(
      match,
      null,
      `${path.relative(rootDir, file)} must not include zod/DeviceSchema runtime code (matched: ${match?.[0]})`,
    );
  }
});
