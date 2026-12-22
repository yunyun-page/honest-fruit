/**
 * 배포 버전 폴링. /version.json은 빌드 시 생성되는 정적 파일이라
 * 초기 버전은 서버가 HTML data-build-version 속성에 심어 내려주고,
 * 탭을 보고 있을 때만 주기 확인하며 숨겨지면 폴링을 멈춘다.
 */
const DEFAULT_VERSION_URL = '/version.json';
const DEFAULT_POLL_INTERVAL_MS = 60_000;
const DEFAULT_COOLDOWN_MS = 60_000;

export interface VersionToastDocument {
  visibilityState: DocumentVisibilityState;
  body: { appendChild: (node: Element) => unknown };
  querySelector: (selector: string) => { getAttribute: (name: string) => string | null } | null;
  createElement: (tagName: string) => HTMLElement;
  addEventListener: (type: 'visibilitychange', listener: () => void) => void;
  removeEventListener: (type: 'visibilitychange', listener: () => void) => void;
}

export interface VersionToastWindow {
  location: { reload: () => void };
  setInterval: (handler: () => void, timeout: number) => number;
  clearInterval: (id: number) => void;
  setTimeout: (handler: () => void, timeout: number) => number;
  requestAnimationFrame: (callback: FrameRequestCallback) => number;
  requestIdleCallback?: (callback: () => void) => number;
}

export type VersionFetch = (
  input: string,
  init?: RequestInit,
) => Promise<{ ok: boolean; json: () => Promise<unknown> }>;

export interface VersionToastOptions {
  versionUrl?: string;
  pollIntervalMs?: number;
  cooldownMs?: number;
  doc?: VersionToastDocument;
  win?: VersionToastWindow;
  fetchFn?: VersionFetch;
  now?: () => number;
}

export interface VersionToastController {
  checkVersion: (respectCooldown?: boolean) => Promise<void>;
  startPolling: () => void;
  stopPolling: () => void;
  destroy: () => void;
}

export const initVersionToast = (options: VersionToastOptions = {}): VersionToastController => {
  const versionUrl = options.versionUrl ?? DEFAULT_VERSION_URL;
  const pollIntervalMs = options.pollIntervalMs ?? DEFAULT_POLL_INTERVAL_MS;
  const cooldownMs = options.cooldownMs ?? DEFAULT_COOLDOWN_MS;
  const doc: VersionToastDocument = options.doc ?? document;
  const win: VersionToastWindow = options.win ?? window;
  const fetchFn: VersionFetch = options.fetchFn ?? ((input, init) => fetch(input, init));
  const now = options.now ?? (() => Date.now());

  const seeded = doc.querySelector('main[data-build-version]')?.getAttribute('data-build-version')?.trim() || null;
  let buildVersion: string | null = seeded;
  let lastCheckedAt: number | null = seeded !== null ? now() : null;
  let inFlight = false;
  let notified = false;
  let timer: number | undefined;

  const stopPolling = () => {
    if (timer !== undefined) {
      win.clearInterval(timer);
      timer = undefined;
    }
  };

  const showUpdateToast = () => {
    if (notified) return;
    notified = true;
    stopPolling();
    const toast = doc.createElement('div');
    toast.className = 'update-toast';
    toast.setAttribute('role', 'status');
    const message = doc.createElement('span');
    message.textContent = '새로운 데이터가 배포되었습니다.';
    const button = doc.createElement('button') as HTMLButtonElement;
    button.type = 'button';
    button.textContent = '새로고침';
    button.addEventListener('click', () => win.location.reload());
    const closeButton = doc.createElement('button') as HTMLButtonElement;
    closeButton.type = 'button';
    closeButton.className = 'toast-close';
    closeButton.textContent = '×';
    closeButton.setAttribute('aria-label', '업데이트 알림 닫기');
    closeButton.addEventListener('click', () => toast.remove());
    toast.append(message, button, closeButton);
    doc.body.appendChild(toast);
    win.requestAnimationFrame(() => toast.classList.add('show'));
  };

  const checkVersion = (respectCooldown = true): Promise<void> => {
    if (notified || inFlight) return Promise.resolve();
    if (respectCooldown && lastCheckedAt !== null && now() - lastCheckedAt < cooldownMs) {
      return Promise.resolve();
    }
    inFlight = true;
    return fetchFn(versionUrl, { cache: 'no-cache' })
      .then((res) => {
        if (!res.ok) return null;
        return res.json() as Promise<{ version?: unknown }>;
      })
      .then((data) => {
        if (typeof data?.version !== 'string') return;
        lastCheckedAt = now();
        if (buildVersion == null) buildVersion = data.version;
        else if (data.version !== buildVersion) showUpdateToast();
      })
      .catch(() => {})
      .finally(() => {
        inFlight = false;
      });
  };

  const startPolling = () => {
    if (notified) return;
    if (timer === undefined) timer = win.setInterval(() => { void checkVersion(false); }, pollIntervalMs);
  };

  const handleVisibilityChange = () => {
    if (doc.visibilityState === 'visible') {
      void checkVersion(true);
      startPolling();
    } else {
      stopPolling();
    }
  };

  if (buildVersion === null) {
    if (typeof win.requestIdleCallback === 'function') {
      win.requestIdleCallback(() => { void checkVersion(true); });
    } else {
      win.setTimeout(() => { void checkVersion(true); }, 0);
    }
  }

  if (doc.visibilityState === 'visible') startPolling();
  doc.addEventListener('visibilitychange', handleVisibilityChange);

  const destroy = () => {
    stopPolling();
    doc.removeEventListener('visibilitychange', handleVisibilityChange);
  };

  return { checkVersion, startPolling, stopPolling, destroy };
};

if (typeof document !== 'undefined' && typeof window !== 'undefined') {
  initVersionToast();
}
