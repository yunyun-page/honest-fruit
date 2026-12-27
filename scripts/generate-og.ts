/**
 * 기본 비교쌍별 Open Graph 이미지를 빌드 타임에 생성한다.
 * 소셜 크롤러는 JS를 실행하지 않으므로 클라이언트 캔버스 대신 서버에서 PNG를 만든다.
 * 생성 결과는 public/og/pairs/ 에 저장되고, 해당하지 않는 조합은 og-default.png 로 폴백한다.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readFileSync, readdirSync, unlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';
import { models, defaultPairForModel } from '../src/data/models';
import { isMacDevice, type Device } from '../src/schemas/device';

const writeIfChanged = (filePath: string, content: string): void => {
  const prev = existsSync(filePath) ? readFileSync(filePath, 'utf8') : null;
  if (prev !== content) writeFileSync(filePath, content, 'utf8');
};

const outDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public/og/pairs');
const escapeXml = (value: string) => value.replace(/[&<>"']/g, (char) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[char]!));

function wrap(text: string, maxChars = 22, maxLines = 2): string[] {
  const lines: string[] = [];
  let current = '';
  for (const word of text.split(' ')) {
    const next = current ? `${current} ${word}` : word;
    if (next.length > maxChars && current) {
      lines.push(current);
      current = word;
    } else {
      current = next;
    }
  }
  if (current) lines.push(current);
  if (lines.length <= maxLines) return lines;
  const kept = lines.slice(0, maxLines);
  kept[maxLines - 1] = `${kept[maxLines - 1].slice(0, maxChars - 1)}…`;
  return kept;
}

function specRows(model: Device): [string, string][] {
  if (isMacDevice(model)) {
    return [
      ['CHIP', model.chip_name],
      ['GPU CORES', `${model.soc.gpu_cores}`],
      ['MEMORY BW', model.memory.memory_bandwidth_gbps == null ? 'UNKNOWN' : `${model.memory.memory_bandwidth_gbps} GB/s`],
    ];
  }
  if (model.comparison_group === 'watch') {
    return [
      ['SiP', model.sip_chip],
      ['BRIGHTNESS', `${model.max_brightness_nits} nits`],
      ['REFRESH', `${model.ltpO_refresh_hz} Hz`],
    ];
  }
  if (model.comparison_group === 'iphone' || model.comparison_group === 'ipad') {
    return [
      ['CHIP', model.chip_name],
      ['RAM', `${model.ram_gb} GB`],
      ['REFRESH', `${model.refresh_rate_hz} Hz`],
    ];
  }
  return [
    ['CHIP', model.chip_name],
    ['CONNECTIVITY', model.connectivity ?? 'UNMEASURED'],
    ['BATTERY', model.battery_hours == null ? 'UNMEASURED' : `${model.battery_hours} h`],
  ];
}

function nameBlock(name: string, x: number): string {
  return wrap(name).map((line, index) =>
    `<text x="${x}" y="${178 + index * 58}" fill="#F7F5F1" font-family="Arial, Helvetica, sans-serif" font-size="44" font-weight="700">${escapeXml(line)}</text>`,
  ).join('\n');
}

function specBlock(model: Device, x: number): string {
  return specRows(model).map(([, value], index) =>
    `<text x="${x}" y="${392 + index * 84}" fill="#F7F5F1" font-family="Arial, Helvetica, sans-serif" font-size="28" font-weight="600">${escapeXml(value)}</text>`,
  ).join('\n');
}

function svgFor(a: Device, b: Device): string {
  const labels = specRows(a).map(([label], index) =>
    `<text x="72" y="${356 + index * 84}" fill="#9A9A9A" font-family="Arial, Helvetica, sans-serif" font-size="17" font-weight="700" letter-spacing="2">${escapeXml(label)}</text>`,
  ).join('\n');
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <pattern id="halftone" width="10" height="10" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1.4" fill="#3D3D3D" opacity="0.55" />
    </pattern>
    <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#111111" stop-opacity="0" />
      <stop offset="0.7" stop-color="#111111" stop-opacity="0.92" />
      <stop offset="1" stop-color="#111111" stop-opacity="1" />
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="#111111"/>
  <rect width="1200" height="240" fill="url(#halftone)"/>
  <rect width="1200" height="240" fill="url(#fade)"/>
  <text x="72" y="76" fill="#ECE9E3" font-family="Arial, Helvetica, sans-serif" font-size="29" font-weight="700" letter-spacing="4">HONESTFRUIT</text>
  <text x="1128" y="76" text-anchor="end" fill="#9A9A9A" font-family="Arial, Helvetica, sans-serif" font-size="17" letter-spacing="2">OFFICIAL SPECS</text>
  <line x1="72" y1="104" x2="1128" y2="104" stroke="#3D3D3D" stroke-width="2"/>
  ${nameBlock(a.name, 72)}
  ${nameBlock(b.name, 628)}
  <text x="600" y="196" text-anchor="middle" fill="#ECE9E3" font-family="Arial, Helvetica, sans-serif" font-size="26" font-weight="800" letter-spacing="4">VS</text>
  <line x1="72" y1="312" x2="1128" y2="312" stroke="#3D3D3D" stroke-width="2"/>
  ${labels}
  ${specBlock(a, 72)}
  ${specBlock(b, 628)}
  <text x="72" y="606" fill="#9A9A9A" font-family="Arial, Helvetica, sans-serif" font-size="17">OFFICIAL SPECS ONLY · UNMEASURED VALUES ARE NOT FILLED WITH ZERO</text>
</svg>`;
}

// 제품 이미지 보유 목록(누락 이미지는 <img> 자체를 렌더링하지 않기 위해).
const imageDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../public/images');
const imageIds = readdirSync(imageDir)
  .filter((name) => name.endsWith('.webp'))
  .map((name) => name.slice(0, -'.webp'.length))
  .sort();
const imageIdsPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../src/data/image-ids.json');
writeIfChanged(imageIdsPath, `${JSON.stringify(imageIds, null, 2)}\n`);

mkdirSync(outDir, { recursive: true });
const pairs = new Map<string, [Device, Device]>();
for (const model of models) {
  const pair = defaultPairForModel(model);
  if (pair) pairs.set(`${pair[0].id}-vs-${pair[1].id}`, pair);
}

// 이전 데이터셋에서 생성됐으나 더 이상 기본쌍이 아닌 PNG를 정리한다(파일 누적 방지).
for (const name of readdirSync(outDir)) {
  if (name.endsWith('.png') && !pairs.has(name.slice(0, -'.png'.length))) {
    unlinkSync(path.join(outDir, name));
  }
}

// 증분 생성: 쌍별 SVG 해시를 매니페스트에 기록해 내용이 같은 PNG는 다시 만들지 않는다.
// pairs 디렉터리는 gitignore 대상이라 CI에서는 actions/cache로 재사용한다(deploy.yml 참조).
const manifestPath = path.resolve(path.dirname(fileURLToPath(import.meta.url)), './og-manifest.json');
const loadManifest = (): Record<string, string> => {
  try {
    return JSON.parse(readFileSync(manifestPath, 'utf8')) as Record<string, string>;
  } catch {
    return {};
  }
};
const manifest = loadManifest();
const startedAt = Date.now();
const entries = [...pairs.entries()];
const concurrency = Math.max(1, Math.min(8, os.availableParallelism()));
let cursor = 0;
let generated = 0;
let skipped = 0;

const worker = async () => {
  while (cursor < entries.length) {
    const index = cursor;
    cursor += 1;
    const [key, [a, b]] = entries[index];
    const svg = svgFor(a, b);
    const hash = createHash('sha256').update('palette32-c6:').update(svg).digest('hex');
    const outPath = path.join(outDir, `${key}.png`);
    if (manifest[key] === hash && existsSync(outPath)) {
      skipped += 1;
      continue;
    }
    await sharp(Buffer.from(svg)).png({ palette: true, colours: 32, compressionLevel: 6 }).toFile(outPath);
    manifest[key] = hash;
    generated += 1;
  }
};

await Promise.all(Array.from({ length: Math.min(concurrency, entries.length) }, () => worker()));
for (const key of Object.keys(manifest)) {
  if (!pairs.has(key)) delete manifest[key];
}
const sortedManifest = Object.fromEntries(Object.entries(manifest).sort(([x], [y]) => x.localeCompare(y)));
writeIfChanged(manifestPath, `${JSON.stringify(sortedManifest, null, 2)}\n`);

console.log(`✓ OG 이미지 ${generated}개 생성, ${skipped}개 건너뜀 (${Date.now() - startedAt}ms): public/og/pairs/`);
