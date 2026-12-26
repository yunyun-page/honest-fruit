/**
 * 정적 브랜드 자산 재생성.
 * - public/apple-touch-icon.png: public/favicon.svg를 180x180으로 래스터화
 * - public/og-default.png: 기본 OG 이미지(1200x630)를 Halftone Mono 템플릿으로 렌더링
 * 색상은 src/styles/base.css의 Halftone Mono 토큰과 맞춘다(다크 캔버스 #111111 기준).
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import sharp from 'sharp';

const rootDir = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const faviconPath = path.join(rootDir, 'public/favicon.svg');
const appleTouchIconPath = path.join(rootDir, 'public/apple-touch-icon.png');
const ogDefaultPath = path.join(rootDir, 'public/og-default.png');

const DARK_CANVAS = '#111111';

function ogDefaultSvg(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" viewBox="0 0 1200 630">
  <defs>
    <pattern id="halftone" width="10" height="10" patternUnits="userSpaceOnUse">
      <circle cx="2" cy="2" r="1.4" fill="#3D3D3D" opacity="0.55" />
    </pattern>
    <linearGradient id="fade" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#111111" stop-opacity="0" />
      <stop offset="0.65" stop-color="#111111" stop-opacity="0.92" />
      <stop offset="1" stop-color="#111111" stop-opacity="1" />
    </linearGradient>
  </defs>
  <rect width="1200" height="630" fill="${DARK_CANVAS}"/>
  <rect width="1200" height="320" fill="url(#halftone)"/>
  <rect width="1200" height="320" fill="url(#fade)"/>
  <rect x="72" y="92" width="56" height="8" rx="4" fill="#F7F5F1"/>
  <text x="148" y="106" fill="#ECE9E3" font-family="Arial, Helvetica, sans-serif" font-size="30" font-weight="700" letter-spacing="3">HONESTFRUIT</text>
  <text x="72" y="215" fill="#F7F5F1" font-family="Arial, Helvetica, sans-serif" font-size="82" font-weight="700">Apple specs,</text>
  <text x="72" y="308" fill="#ECE9E3" font-family="Arial, Helvetica, sans-serif" font-size="82" font-weight="700">honestly compared.</text>
  <text x="72" y="392" fill="#9A9A9A" font-family="Arial, Helvetica, sans-serif" font-size="29">Official specs only. Unmeasured stays unmeasured.</text>
  <line x1="72" y1="478" x2="1128" y2="478" stroke="#3D3D3D" stroke-width="2"/>
  <text x="72" y="538" fill="#9A9A9A" font-family="Arial, Helvetica, sans-serif" font-size="26">honestfruit.yunyun.page</text>
</svg>`;
}

const faviconSvg = readFileSync(faviconPath);
await sharp(faviconSvg)
  .resize(180, 180)
  .flatten({ background: DARK_CANVAS })
  .png({ compressionLevel: 9 })
  .toBuffer()
  .then((buffer) => writeFileSync(appleTouchIconPath, buffer));

await sharp(Buffer.from(ogDefaultSvg()))
  .png({ compressionLevel: 9 })
  .toBuffer()
  .then((buffer) => writeFileSync(ogDefaultPath, buffer));

console.log('✓ 브랜드 자산 재생성: public/apple-touch-icon.png (180x180), public/og-default.png (1200x630)');
