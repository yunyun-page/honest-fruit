import test from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readdirSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import productImageIds from '../src/data/image-ids.json';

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
