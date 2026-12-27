import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

/** SSR 통합 테스트용 dev 서버 포트. */
export const BASE_URL = 'http://127.0.0.1:4399';

const astroBin = fileURLToPath(new URL('../../node_modules/astro/bin/astro.mjs', import.meta.url));

async function waitForServer(): Promise<void> {
  const deadline = Date.now() + 120_000;
  while (Date.now() < deadline) {
    try {
      const response = await fetch(`${BASE_URL}/`);
      if (response.ok) return;
    } catch {
      // 서버 기동 대기.
    }
    await new Promise((resolve) => setTimeout(resolve, 200));
  }
  throw new Error(`dev server가 준비되지 않았습니다: ${BASE_URL}`);
}

/** AGENTS.md 규칙대로 background 모드로 dev 서버를 띄운다. */
export async function setup(): Promise<void> {
  execFileSync(process.execPath, [astroBin, 'dev', '--background', '--port', '4399', '--host', '127.0.0.1'], {
    stdio: 'inherit',
  });
  await waitForServer();
}

export function teardown(): void {
  try {
    execFileSync(process.execPath, [astroBin, 'dev', 'stop'], { stdio: 'inherit' });
  } catch {
    // 이미 종료된 경우 무시.
  }
}
