import test from 'node:test';
import assert from 'node:assert/strict';
import {
  initVersionToast,
  type VersionFetch,
  type VersionToastDocument,
  type VersionToastWindow,
} from '../src/scripts/version-toast';

const COOLDOWN_MS = 30 * 60_000;

interface FakeElement {
  tagName: string;
  className: string;
  textContent: string;
  type?: string;
  attributes: Record<string, string>;
  children: FakeElement[];
  classes: Set<string>;
  removed: boolean;
  listeners: Record<string, (() => void)[]>;
  setAttribute: (name: string, value: string) => void;
  getAttribute: (name: string) => string | null;
  addEventListener: (type: string, cb: () => void) => void;
  append: (...nodes: FakeElement[]) => void;
  remove: () => void;
  classList: { add: (cls: string) => void; contains: (cls: string) => boolean };
}

const createFakeElement = (tagName: string): FakeElement => {
  const classes = new Set<string>();
  const attributes: Record<string, string> = {};
  const listeners: Record<string, (() => void)[]> = {};
  return {
    tagName,
    className: '',
    textContent: '',
    attributes,
    children: [],
    classes,
    removed: false,
    listeners,
    setAttribute(name, value) {
      attributes[name] = value;
    },
    getAttribute(name) {
      return name in attributes ? attributes[name] : null;
    },
    addEventListener(type, cb) {
      listeners[type] ??= [];
      listeners[type].push(cb);
    },
    append(...nodes) {
      this.children.push(...nodes);
    },
    remove() {
      this.removed = true;
    },
    classList: {
      add(cls) {
        classes.add(cls);
      },
      contains(cls) {
        return classes.has(cls);
      },
    },
  };
};

const createFakeStorage = () => {
  const store = new Map<string, string>();
  return {
    getItem: (key: string) => store.get(key) ?? null,
    setItem: (key: string, value: string) => {
      store.set(key, value);
    },
  };
};

interface Harness {
  doc: VersionToastDocument;
  win: VersionToastWindow;
  appended: FakeElement[];
  timeouts: { cb: () => void; ms: number }[];
  idleCallbacks: (() => void)[];
  reloaded: () => number;
  setVisibility: (state: DocumentVisibilityState) => void;
  fireVisibilityChange: () => void;
  advanceTime: (ms: number) => void;
  now: () => number;
}

const createHarness = (opts: {
  buildVersion?: string | null;
  visibilityState?: DocumentVisibilityState;
  withIdleCallback?: boolean;
  startTime?: number;
  nowFn?: () => number;
} = {}): Harness => {
  let currentTime = opts.startTime ?? 10_000;
  let visibilityState: DocumentVisibilityState = opts.visibilityState ?? 'visible';
  const visibilityListeners = new Set<() => void>();
  const appended: FakeElement[] = [];
  const timeouts: { cb: () => void; ms: number }[] = [];
  const idleCallbacks: (() => void)[] = [];
  let nextTimerId = 1;
  let reloadCount = 0;

  const doc: VersionToastDocument = {
    get visibilityState() {
      return visibilityState;
    },
    body: {
      appendChild(node) {
        appended.push(node as unknown as FakeElement);
        return node;
      },
    },
    querySelector(selector) {
      if (selector === 'main[data-build-version]' && opts.buildVersion != null) {
        return {
          getAttribute: (name) => (name === 'data-build-version' ? opts.buildVersion! : null),
        };
      }
      return null;
    },
    createElement(tagName) {
      return createFakeElement(tagName) as unknown as HTMLElement;
    },
    addEventListener(_type, listener) {
      visibilityListeners.add(listener);
    },
    removeEventListener(_type, listener) {
      visibilityListeners.delete(listener);
    },
  };

  const win: VersionToastWindow = {
    location: {
      reload() {
        reloadCount += 1;
      },
    },
    setTimeout(cb, ms) {
      timeouts.push({ cb, ms });
      return nextTimerId++;
    },
    requestAnimationFrame(cb) {
      cb(0);
      return nextTimerId++;
    },
    ...(opts.withIdleCallback !== false
      ? {
          requestIdleCallback(cb: () => void) {
            idleCallbacks.push(cb);
            return nextTimerId++;
          },
        }
      : {}),
  };

  return {
    doc,
    win,
    appended,
    timeouts,
    idleCallbacks,
    reloaded: () => reloadCount,
    setVisibility(state) {
      visibilityState = state;
    },
    fireVisibilityChange() {
      for (const listener of visibilityListeners) listener();
    },
    advanceTime(ms) {
      currentTime += ms;
    },
    now: opts.nowFn ?? (() => currentTime),
  };
};

test('HTML에 data-build-version이 있으면 초기 로드 시 /version.json을 요청하지 않고 주기 폴링 타이머도 만들지 않는다', () => {
  const harness = createHarness({ buildVersion: 'abc12345' });
  let fetchCount = 0;
  const fetchFn: VersionFetch = async () => {
    fetchCount += 1;
    return { ok: true, json: async () => ({ version: 'abc12345' }) };
  };

  const controller = initVersionToast({
    doc: harness.doc,
    win: harness.win,
    fetchFn,
    storage: createFakeStorage(),
    now: harness.now,
  });

  assert.equal(fetchCount, 0);
  assert.equal(harness.idleCallbacks.length, 0);
  assert.equal(harness.timeouts.length, 0);
  assert.equal('setInterval' in harness.win, false);
  controller.destroy();
});

test('data-build-version이 비어 있거나 없으면 requestIdleCallback 또는 setTimeout으로 초기 확인을 지연 예약한다', async () => {
  const h1 = createHarness({ buildVersion: null, withIdleCallback: true });
  const calls1: { url: string; cache?: RequestCache }[] = [];
  const fetch1: VersionFetch = async (url, init) => {
    calls1.push({ url, cache: init?.cache });
    return { ok: true, json: async () => ({ version: 'v1' }) };
  };
  const c1 = initVersionToast({ doc: h1.doc, win: h1.win, fetchFn: fetch1, storage: createFakeStorage(), now: h1.now });
  assert.equal(calls1.length, 0);
  assert.equal(h1.idleCallbacks.length, 1);
  h1.idleCallbacks[0]();
  await Promise.resolve();
  assert.equal(calls1.length, 1);
  assert.equal(calls1[0].url, '/version.json');
  assert.equal(calls1[0].cache, 'no-cache');
  c1.destroy();

  const h2 = createHarness({ buildVersion: '   ', withIdleCallback: false });
  let calls2 = 0;
  const fetch2: VersionFetch = async () => {
    calls2 += 1;
    return { ok: true, json: async () => ({ version: 'v1' }) };
  };
  const c2 = initVersionToast({ doc: h2.doc, win: h2.win, fetchFn: fetch2, storage: createFakeStorage(), now: h2.now });
  assert.equal(calls2, 0);
  assert.equal(h2.timeouts.length, 1);
  h2.timeouts[0].cb();
  await Promise.resolve();
  assert.equal(calls2, 1);
  c2.destroy();
});

test('visibilitychange가 30분 쿨다운 내에 반복돼도 중복 요청하지 않고, 30분 후에만 요청한다', async () => {
  const harness = createHarness({ buildVersion: 'abc12345' });
  const calls: { url: string; cache?: RequestCache }[] = [];
  const fetchFn: VersionFetch = async (url, init) => {
    calls.push({ url, cache: init?.cache });
    return { ok: true, json: async () => ({ version: 'abc12345' }) };
  };

  const controller = initVersionToast({
    doc: harness.doc,
    win: harness.win,
    fetchFn,
    storage: createFakeStorage(),
    now: harness.now,
  });

  // 29분간 여러 번 탭 전환 -> 0 요청
  for (let i = 0; i < 5; i += 1) {
    harness.advanceTime(60_000);
    harness.setVisibility('hidden');
    harness.fireVisibilityChange();
    harness.setVisibility('visible');
    harness.fireVisibilityChange();
  }
  await Promise.resolve();
  assert.equal(calls.length, 0);

  // 30분 경과 후 탭 복귀 -> 1회 요청
  harness.advanceTime(COOLDOWN_MS);
  harness.setVisibility('hidden');
  harness.fireVisibilityChange();
  harness.setVisibility('visible');
  harness.fireVisibilityChange();
  await Promise.resolve();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].cache, 'no-cache');

  // 직후 다시 탭 복귀 -> 쿨다운으로 스킵
  harness.advanceTime(60_000);
  harness.setVisibility('hidden');
  harness.fireVisibilityChange();
  harness.setVisibility('visible');
  harness.fireVisibilityChange();
  await Promise.resolve();
  assert.equal(calls.length, 1);

  controller.destroy();
});

test('공유 localStorage 타임스탬프로 다른 탭의 최근 확인 이후 30분 내에는 중복 요청하지 않는다', async () => {
  let currentTime = 1_000_000;
  const nowFn = () => currentTime;
  const sharedStorage = createFakeStorage();

  const tab1 = createHarness({ buildVersion: 'abc12345', nowFn });
  const tab2 = createHarness({ buildVersion: 'abc12345', nowFn });

  let fetchCount = 0;
  const fetchFn: VersionFetch = async () => {
    fetchCount += 1;
    return { ok: true, json: async () => ({ version: 'abc12345' }) };
  };

  const c1 = initVersionToast({ doc: tab1.doc, win: tab1.win, fetchFn, storage: sharedStorage, now: nowFn });
  const c2 = initVersionToast({ doc: tab2.doc, win: tab2.win, fetchFn, storage: sharedStorage, now: nowFn });

  // 30분 경과 후 탭 1 확인 성공 -> 타임스탬프 공유
  currentTime += COOLDOWN_MS;
  await c1.checkVersion(true);
  assert.equal(fetchCount, 1);

  // 탭 2가 5분 뒤 복귀 -> 공유 타임스탬프로 스킵
  currentTime += 5 * 60_000;
  tab2.setVisibility('visible');
  tab2.fireVisibilityChange();
  await Promise.resolve();
  assert.equal(fetchCount, 1);

  // 마지막 확인에서 30분 경과 -> 탭 2가 1회 확인
  currentTime += COOLDOWN_MS;
  await c2.checkVersion(true);
  assert.equal(fetchCount, 2);

  c1.destroy();
  c2.destroy();
});

test('요청이 진행 중일 때(inFlight) 중복 호출을 건너뛴다', async () => {
  const harness = createHarness({ buildVersion: 'abc12345' });
  let resolveFetch!: () => void;
  let fetchCount = 0;
  const fetchFn: VersionFetch = () => {
    fetchCount += 1;
    return new Promise((resolve) => {
      resolveFetch = () => resolve({ ok: true, json: async () => ({ version: 'abc12345' }) });
    });
  };

  const controller = initVersionToast({
    doc: harness.doc,
    win: harness.win,
    fetchFn,
    storage: createFakeStorage(),
    now: harness.now,
  });

  harness.advanceTime(COOLDOWN_MS);
  const p1 = controller.checkVersion(true);
  const p2 = controller.checkVersion(false);
  assert.equal(fetchCount, 1);

  resolveFetch();
  await Promise.all([p1, p2]);

  harness.advanceTime(COOLDOWN_MS);
  const p3 = controller.checkVersion(true);
  assert.equal(fetchCount, 2);
  resolveFetch();
  await p3;

  controller.destroy();
});

test('오프라인/네트워크 실패 시 inFlight를 해제하고 lastCheckedAt을 유지해 다음 확인에서 재시도한다', async () => {
  const harness = createHarness({ buildVersion: 'abc12345' });
  let attempt = 0;
  const fetchFn: VersionFetch = async () => {
    attempt += 1;
    if (attempt === 1) throw new Error('offline');
    return { ok: true, json: async () => ({ version: 'abc12345' }) };
  };

  const controller = initVersionToast({
    doc: harness.doc,
    win: harness.win,
    fetchFn,
    storage: createFakeStorage(),
    now: harness.now,
  });

  harness.advanceTime(COOLDOWN_MS);
  await controller.checkVersion(true);
  assert.equal(attempt, 1);

  harness.advanceTime(1_000);
  await controller.checkVersion(true);
  assert.equal(attempt, 2);

  harness.advanceTime(1_000);
  await controller.checkVersion(true);
  assert.equal(attempt, 2);

  controller.destroy();
});

test('버전이 바뀌면 업데이트 토스트를 띄우고 이후 탭 복귀·확인을 건너뛴다', async () => {
  const harness = createHarness({ buildVersion: 'old-hash' });
  let fetchCount = 0;
  const fetchFn: VersionFetch = async () => {
    fetchCount += 1;
    return { ok: true, json: async () => ({ version: 'new-hash' }) };
  };

  const controller = initVersionToast({
    doc: harness.doc,
    win: harness.win,
    fetchFn,
    storage: createFakeStorage(),
    now: harness.now,
  });

  harness.advanceTime(COOLDOWN_MS);
  harness.fireVisibilityChange();
  await new Promise((resolve) => setTimeout(resolve, 0));

  assert.equal(fetchCount, 1);
  assert.equal(harness.appended.length, 1);

  const toast = harness.appended[0];
  assert.equal(toast.className, 'update-toast');
  assert.equal(toast.getAttribute('role'), 'status');
  assert.equal(toast.classList.contains('show'), true);
  assert.equal(toast.children[0].textContent, '새로운 데이터가 배포되었습니다.');
  assert.equal(toast.children[1].textContent, '새로고침');

  toast.children[1].listeners.click[0]();
  assert.equal(harness.reloaded(), 1);

  harness.advanceTime(COOLDOWN_MS * 2);
  await controller.checkVersion(false);
  harness.setVisibility('visible');
  harness.fireVisibilityChange();
  assert.equal(fetchCount, 1);

  controller.destroy();
});
