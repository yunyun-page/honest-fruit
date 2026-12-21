/**
 * 비교 페이지 클라이언트 동작: 차이만 보기, 디바이스 픽커, 링크 복사, PNG 카드, 진행률.
 * 페이지 마크업의 data-* 속성(dataset)에 실어 보낸 데이터만 읽는다.
 */

interface ShareCardData {
  a: string;
  b: string;
  rows: { label: string; aText: string; bText: string; aRatio: number; bRatio: number; winner: 'a' | 'b' | 'tie' | null; deltaText: string }[];
}

const parseJson = <T,>(raw: string | undefined, fallback: T): T => {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
};

// 차이점만/실측만 보기: data-diff·data-measured 속성으로만 판정한다(행 숨김은 CSS, 섹션 숨김은 여기서).
const diffToggle = document.querySelector<HTMLButtonElement>('#diff-toggle');
const measuredToggle = document.querySelector<HTMLButtonElement>('#measured-toggle');
const rowVisible = (el: HTMLElement): boolean => {
  if (document.body.classList.contains('diff-only') && el.getAttribute('data-diff') === 'false') return false;
  if (document.body.classList.contains('measured-only') && el.getAttribute('data-measured') === 'false') return false;
  return true;
};
const refreshSectionVisibility = () => {
  // 스펙 하위 섹션(공식 스펙표·실측 아코디언)부터 행 가시성으로 숨긴다. 두 토글 조합에도 맞는다.
  let specsVisible = false;
  document.querySelectorAll<HTMLElement>('.spec-subsection').forEach((sub) => {
    const rows = [...sub.querySelectorAll<HTMLElement>('tbody tr')];
    const anyVisible = rows.length === 0 || rows.some(rowVisible);
    sub.style.display = anyVisible ? '' : 'none';
    if (anyVisible) specsVisible = true;
  });
  const specsSection = document.querySelector<HTMLElement>('#specs');
  if (specsSection) specsSection.style.display = specsVisible ? '' : 'none';

  const metricsSection = document.querySelector<HTMLElement>('#metrics');
  if (metricsSection) {
    const cards = [...metricsSection.querySelectorAll<HTMLElement>('.metric-card')];
    metricsSection.style.display = cards.length === 0 || cards.some(rowVisible) ? '' : 'none';
  }

  const summarySection = document.querySelector<HTMLElement>('#summary');
  if (summarySection) {
    const rows = [...summarySection.querySelectorAll<HTMLElement>('.summary-row')];
    const anyVisible = document.body.classList.contains('diff-only')
      ? rows.some((row) => row.classList.contains('diff'))
      : rows.length > 0;
    summarySection.style.display = anyVisible ? '' : 'none';
  }
};
const bindFilterToggle = (btn: HTMLButtonElement | null, bodyClass: string) => {
  btn?.addEventListener('click', () => {
    const active = document.body.classList.toggle(bodyClass);
    btn.setAttribute('aria-pressed', String(active));
    refreshSectionVisibility();
  });
};
bindFilterToggle(diffToggle, 'diff-only');
bindFilterToggle(measuredToggle, 'measured-only');

const selectA = document.querySelector<HTMLSelectElement>('#device-a');
const selectB = document.querySelector<HTMLSelectElement>('#device-b');
const predecessors = parseJson<Record<string, string>>(
  document.querySelector<HTMLElement>('.compare-shell')?.dataset.predecessors,
  {},
);
let lastB = selectB?.value ?? '';
const goToPair = () => {
  if (!selectA?.value || !selectB?.value) return;
  if (selectA.value === selectB.value) {
    // 자기 자신 비교는 의미가 없으므로 이전 B 또는 다른 모델로 되돌린다.
    const alternative = lastB && lastB !== selectA.value
      ? lastB
      : [...(selectB.options ?? [])].find((option) => option.value !== selectA.value)?.value;
    if (!alternative) return;
    selectB.value = alternative;
  }
  lastB = selectB.value;
  window.location.assign(`/compare/${selectA.value}-vs-${selectB.value}`);
};
/* 기준 A 고정: 켜져 있으면 기기 A를 바꿔도 기기 B를 유지한다. 꺼져 있으면 직전 세대로 맞춘다. */
const baselineToggle = document.querySelector<HTMLButtonElement>('#baseline-toggle');
let baselineFixed = baselineToggle?.getAttribute('aria-pressed') === 'true';
try {
  const stored = window.sessionStorage.getItem('honestfruit-baseline-fixed');
  if (stored === 'true' || stored === 'false') baselineFixed = stored === 'true';
} catch { /* 저장소 사용 불가 시 기본값 유지 */ }
const syncBaselineToggle = () => {
  baselineToggle?.setAttribute('aria-pressed', String(baselineFixed));
  const state = baselineToggle?.querySelector<HTMLElement>('[data-baseline-label]');
  if (state) state.textContent = baselineFixed ? '기준 A 고정' : '기준 A 해제';
};
syncBaselineToggle();
baselineToggle?.addEventListener('click', () => {
  baselineFixed = !baselineFixed;
  try {
    window.sessionStorage.setItem('honestfruit-baseline-fixed', String(baselineFixed));
  } catch { /* 저장 실패해도 현재 화면 상태는 유지 */ }
  syncBaselineToggle();
});
selectA?.addEventListener('change', () => {
  if (!baselineFixed) {
    const next = predecessors[selectA.value];
    if (next && selectB && [...selectB.options].some((o) => o.value === next)) selectB.value = next;
  }
  goToPair();
});
selectB?.addEventListener('change', goToPair);

/* 구성(메모리) 선택은 표시용 상태만 갱신한다. 조합별 가격은 출처가 없어 지어내지 않는다. */
const configStatus = document.querySelector<HTMLElement>('#config-status');
const bindConfigStatus = (configId: string, deviceSelect: HTMLSelectElement | null, deviceLabel: string) => {
  const configSelect = document.querySelector<HTMLSelectElement>(`#${configId}`);
  configSelect?.addEventListener('change', () => {
    if (!configStatus) return;
    const deviceName = deviceSelect?.selectedOptions[0]?.textContent?.trim() ?? deviceLabel;
    configStatus.textContent = `${deviceName} ${configSelect.value}GB 구성 선택 · 가격은 기본 구성 기준이며 조합별 가격은 미확인입니다.`;
  });
};
bindConfigStatus('config-a', selectA, '기기 A');
bindConfigStatus('config-b', selectB, '기기 B');
document.querySelector<HTMLButtonElement>('#share')?.addEventListener('click', async (event) => {
  const button = event.currentTarget as HTMLButtonElement;
  const status = document.querySelector<HTMLElement>('#share-status');
  try {
    await navigator.clipboard.writeText(window.location.href);
    button.textContent = '복사 완료';
    if (status) status.textContent = '링크를 클립보드에 복사했습니다.';
    window.setTimeout(() => { button.textContent = '링크 복사'; }, 1800);
  } catch {
    button.textContent = '주소창에서 복사';
    if (status) status.textContent = '자동 복사에 실패했습니다. 주소창에서 복사하세요.';
  }
});
document.querySelector<HTMLButtonElement>('#download-card')?.addEventListener('click', () => {
  const shell = document.querySelector<HTMLElement>('.compare-shell');
  if (!shell?.dataset.share) return;
  const data = parseJson<ShareCardData | null>(shell.dataset.share, null);
  if (!data) {
    const status = document.querySelector<HTMLElement>('#share-status');
    if (status) status.textContent = '카드 데이터를 읽지 못했습니다.';
    return;
  }
  const canvas = document.createElement('canvas');
  canvas.width = 1200;
  canvas.height = 675;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  // 캔버스 색도 CSS 토큰에서 읽어 테마/토큰 변경과 어긋나지 않게 한다.
  const rootStyle = getComputedStyle(document.documentElement);
  const token = (name: string, fallback: string) => rootStyle.getPropertyValue(name).trim() || fallback;
  const color = {
    canvas: token('--color-canvas', '#F7F5F1'),
    accent: token('--color-accent-strong', '#3D3D3D'),
    ink: token('--color-ink', '#111111'),
    muted: token('--color-ink-subtle', '#5C5C5C'),
    line: token('--color-line-strong', '#3D3D3D'),
    track: token('--color-bar-track', '#ECE9E3'),
    win: token('--color-bar-win-to', '#111111'),
    lose: token('--color-bar-lose-to', '#9A9A9A'),
  };
  ctx.fillStyle = color.canvas; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = color.accent; ctx.font = '700 22px sans-serif'; ctx.fillText('HONESTFRUIT', 72, 68);
  ctx.fillStyle = color.ink; ctx.font = '700 34px sans-serif';
  ctx.fillText(data.a, 72, 138, 500); ctx.fillText(data.b, 628, 138, 500);
  ctx.fillStyle = color.muted; ctx.font = '700 20px sans-serif'; ctx.fillText('VS', 578, 138);
  ctx.strokeStyle = color.line; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(72, 170); ctx.lineTo(1128, 170); ctx.stroke();
  let y = 220;
  for (const row of data.rows) {
    ctx.fillStyle = color.accent; ctx.font = '700 16px sans-serif'; ctx.fillText(row.label, 72, y);
    ctx.fillStyle = color.track; ctx.fillRect(72, y + 14, 500, 8); ctx.fillRect(628, y + 14, 500, 8);
    ctx.fillStyle = row.winner === 'b' ? color.lose : color.win;
    ctx.fillRect(72, y + 14, Math.max(1, row.aRatio * 500), 8);
    ctx.fillStyle = row.winner === 'a' ? color.lose : color.win;
    ctx.fillRect(628, y + 14, Math.max(1, row.bRatio * 500), 8);
    ctx.fillStyle = color.ink; ctx.font = '600 17px sans-serif';
    ctx.fillText(row.aText, 72, y + 44); ctx.fillText(row.bText, 628, y + 44);
    y += 68;
  }
  ctx.fillStyle = color.muted; ctx.font = '13px sans-serif';
  ctx.fillText('공식 사양 기준 · 미측정 값은 0으로 표시하지 않습니다.', 72, 630, 1056);
  const slug = (value: string) => value.toLowerCase().replace(/[^a-z0-9가-힣]+/g, '-').replace(/^-+|-+$/g, '');
  const fileName = slug(data.a) && slug(data.b) ? `${slug(data.a)}-vs-${slug(data.b)}.png` : 'honestfruit-fact-check.png';
  const link = document.createElement('a'); link.download = fileName; link.href = canvas.toDataURL('image/png'); link.click();
});

// 누락된 제품 이미지는 조용히 숨기고 이름 텍스트만 남긴다(인라인 핸들러 미사용).
document.querySelectorAll<HTMLImageElement>('.key-device img').forEach((img) => {
  const hide = () => { img.style.display = 'none'; };
  img.addEventListener('error', hide, { once: true });
  if (img.complete && img.naturalWidth === 0) hide();
});
