/**
 * 배포 버전 확인. /version.json은 빌드 시 생성되는 정적 파일이라
 * 초기 버전은 서버가 HTML data-build-version 속성에 심어 내려주고,
 * 무한 주기 폴링 대신 탭 복귀(visibilitychange) 시 30분 쿨다운과 탭 간
 * localStorage 타임스탬프 공유로 불필요한 재검증 요청을 최소화한다.
 */
const DEFAULT_VERSION_URL = '/version.json';
const DEFAULT_COOLDOWN_MS = 30 * 60_000;
const STORAGE_KEY = 'honestfruit-version-checked-at';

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
  setTimeout: (handler: () => void, timeout: number) => number;
  requestAnimationFrame: (callback: FrameRequestCallback) => number;
  requestIdleCallback?: (callback: () => void) => number;
  localStorage?: Pick<Storage, 'getItem' | 'setItem'>;
}

export type VersionFetch = (
  input: string,
  init?: RequestInit,
) => Promise<{ ok: boolean; json: () => Promise<unknown> }>;

export interface VersionToastOptions {
  versionUrl?: string;
  cooldownMs?: number;
  doc?: VersionToastDocument;
  win?: VersionToastWindow;
  fetchFn?: VersionFetch;
  storage?: Pick<Storage, 'getItem' | 'setItem'> | null;
  now?: () => number;
}

export interface VersionToastController {
  checkVersion: (respectCooldown?: boolean) => Promise<void>;
  destroy: () => void;
}

export const initVersionToast = (options: VersionToastOptions = {}): VersionToastController => {
  const versionUrl = options.versionUrl ?? DEFAULT_VERSION_URL;
  const cooldownMs = options.cooldownMs ?? DEFAULT_COOLDOWN_MS;
  const doc: VersionToastDocument = options.doc ?? document;
  const win: VersionToastWindow = options.win ?? window;
  const fetchFn: VersionFetch = options.fetchFn ?? ((input, init) => fetch(input, init));
  const now = options.now ?? (() => Date.now());
  const storage = options.storage !== undefined ? options.storage : (() => {
    try {
      return win.localStorage ?? null;
    } catch {
      return null;
    }
  })();

  const readSharedCheckedAt = (): number | null => {
    if (!storage) return null;
    try {
      const raw = storage.getItem(STORAGE_KEY);
      if (raw === null) return null;
      const parsed = Number(raw);
      return Number.isFinite(parsed) ? parsed : null;
    } catch {
      return null;
    }
  };

  const writeSharedCheckedAt = (ts: number): void => {
    if (!storage) return;
    try {
      storage.setItem(STORAGE_KEY, String(ts));
    } catch {
      // ignore storage quota/privacy errors
    }
  };

  const seeded = doc.querySelector('main[data-build-version]')?.getAttribute('data-build-version')?.trim() || null;
  let buildVersion: string | null = seeded;
  let lastCheckedAt: number | null = seeded !== null ? now() : null;
  let inFlight = false;
  let notified = false;

  const showUpdateToast = () => {
    if (notified) return;
    notified = true;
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
    if (respectCooldown) {
      const latest = Math.max(lastCheckedAt ?? -Infinity, readSharedCheckedAt() ?? -Infinity);
      if (Number.isFinite(latest) && now() - latest < cooldownMs) {
        return Promise.resolve();
      }
    }
    inFlight = true;
    return fetchFn(versionUrl, { cache: 'no-cache' })
      .then((res) => {
        if (!res.ok) return null;
        return res.json() as Promise<{ version?: unknown }>;
      })
      .then((data) => {
        if (typeof data?.version !== 'string') return;
        const checkedAt = now();
        lastCheckedAt = checkedAt;
        writeSharedCheckedAt(checkedAt);
        if (buildVersion == null) buildVersion = data.version;
        else if (data.version !== buildVersion) showUpdateToast();
      })
      .catch(() => {})
      .finally(() => {
        inFlight = false;
      });
  };

  const handleVisibilityChange = () => {
    if (doc.visibilityState === 'visible') {
      void checkVersion(true);
    }
  };

  if (buildVersion === null) {
    if (typeof win.requestIdleCallback === 'function') {
      win.requestIdleCallback(() => { void checkVersion(true); });
    } else {
      win.setTimeout(() => { void checkVersion(true); }, 0);
    }
  }

  doc.addEventListener('visibilitychange', handleVisibilityChange);

  const destroy = () => {
    doc.removeEventListener('visibilitychange', handleVisibilityChange);
  };

  return { checkVersion, destroy };
};

if (typeof document !== 'undefined' && typeof window !== 'undefined') {
  initVersionToast();
}
