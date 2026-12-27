import { existsSync } from 'node:fs';
import { mkdir, writeFile } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import { models } from '../src/data/models';

const force = process.argv.includes('--force');
const dir = fileURLToPath(new URL('../public/images', import.meta.url));
await mkdir(dir, { recursive: true });

const ogImage = (html: string): string | null =>
  (html.match(/<meta[^>]+property=["']og:image["'][^>]*content=["']([^"']+)["']/i) ?? [])[1]
  ?? (html.match(/<meta[^>]+content=["']([^"']+)["'][^>]*property=["']og:image["']/i) ?? [])[1]
  ?? null;

// 동일 Newsroom 페이지·OG 이미지 URL 반복 다운로드를 막기 위해 Promise 단위로 메모이제이션한다.
const ogUrlCache = new Map<string, Promise<string | null>>();
const imageBufferCache = new Map<string, Promise<Buffer>>();

const resolveOgUrl = (newsUrl: string): Promise<string | null> => {
  let pending = ogUrlCache.get(newsUrl);
  if (!pending) {
    pending = fetch(newsUrl, { redirect: 'follow' })
      .then((res) => res.text())
      .then((html) => ogImage(html));
    ogUrlCache.set(newsUrl, pending);
  }
  return pending;
};

const fetchWebpBuffer = (imgUrl: string): Promise<Buffer> => {
  let pending = imageBufferCache.get(imgUrl);
  if (!pending) {
    pending = fetch(imgUrl, { redirect: 'follow' }).then(async (res) => {
      if (!res.ok) throw new Error(`IMG_${res.status}`);
      const raw = Buffer.from(await res.arrayBuffer());
      // 표시 크기(데스크톱 112px, 모바일 84px CSS)의 2~3x 레티나 대응을 위해 최대폭 256px WebP로 저장한다.
      return sharp(raw).rotate().resize({ width: 256, withoutEnlargement: true }).webp({ quality: 82 }).toBuffer();
    });
    imageBufferCache.set(imgUrl, pending);
  }
  return pending;
};

const CONCURRENCY = 8;
const results = new Array<string>(models.length);
let cursor = 0;

const worker = async () => {
  while (cursor < models.length) {
    const index = cursor;
    cursor += 1;
    const model = models[index];
    const outPath = `${dir}/${model.id}.webp`;
    if (!force && existsSync(outPath)) {
      results[index] = `${model.id}\tSKIP_EXISTS`;
      continue;
    }
    const news = model.sources.find((s) => s.url.includes('apple.com/newsroom'));
    if (!news) {
      results[index] = `${model.id}\tNO_NEWSROOM`;
      continue;
    }
    try {
      const og = await resolveOgUrl(news.url);
      if (!og) {
        results[index] = `${model.id}\tNO_OG`;
        continue;
      }
      const processed = await fetchWebpBuffer(og);
      await writeFile(outPath, processed);
      results[index] = `${model.id}\tOK\t${processed.length}`;
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      results[index] = `${model.id}\tERR\t${message}`;
    }
  }
};

await Promise.all(Array.from({ length: Math.min(CONCURRENCY, models.length) }, () => worker()));
console.log(results.join('\n'));
