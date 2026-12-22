import test from 'node:test';
import assert from 'node:assert/strict';
import {
  initVersionToast,
  type VersionFetch,
  type VersionToastDocument,
  type VersionToastWindow,
} from '../src/scripts/version-toast';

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
  const el: FakeElement = {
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
  return el;
};

interface Harness {
  doc: VersionToastDocument;
  win: VersionToastWindow;
  appended: FakeElement[];
  intervals: Map<number, { cb: () => void; ms: number }>;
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
} = {}): Harness => {
  let currentTime = opts.startTime ?? 10_000;
  let visibilityState: DocumentVisibilityState = opts.visibilityState ?? 'visible';
  const visibilityListeners = new Set<() => void>();
  const appended: FakeElement[] = [];
  const intervals = new Map<number, { cb: () => void; ms: number }>();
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
    setInterval(cb, ms) {
      const id = nextTimerId++;
      intervals.set(id, { cb, ms });
      return id;
    },
    clearInterval(id) {
      intervals.delete(id);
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
    intervals,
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
    now: () => currentTime,
  };
};

test('HTML에 data-build-version이 있으면 초기 로드 시 /version.json을 요청하지 않는다', () => {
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
    now: harness.now,
  });

  assert.equal(fetchCount, 0);
  assert.equal(harness.idleCallbacks.length, 0);
  assert.equal(harness.timeouts.length, 0);
  assert.equal(harness.intervals.size, 1);
  const interval = [...harness.intervals.values()][0];
  assert.equal(interval.ms, 60_000);
  controller.destroy();
});

test('data-build-version이 비어 있거나 없으면 requestIdleCallback 또는 setTimeout으로 초기 확인을 지연 예약한다', async () => {
  // 1) requestIdleCallback 사용 가능할 때
  const h1 = createHarness({ buildVersion: null, withIdleCallback: true });
  const calls1: { url: string; cache?: RequestCache }[] = [];
  const fetch1: VersionFetch = async (url, init) => {
    calls1.push({ url, cache: init?.cache });
    return { ok: true, json: async () => ({ version: 'v1' }) };
  };
  const c1 = initVersionToast({ doc: h1.doc, win: h1.win, fetchFn: fetch1, now: h1.now });
  assert.equal(calls1.length, 0);
  assert.equal(h1.idleCallbacks.length, 1);
  h1.idleCallbacks[0]();
  await Promise.resolve();
  assert.equal(calls1.length, 1);
  assert.equal(calls1[0].url, '/version.json');
  assert.equal(calls1[0].cache, 'no-cache');
  c1.destroy();

  // 2) requestIdleCallback 없고 빈 문자열 속성일 때 setTimeout 폴백
  const h2 = createHarness({ buildVersion: '   ', withIdleCallback: false });
  let calls2 = 0;
  const fetch2: VersionFetch = async () => {
    calls2 += 1;
    return { ok: true, json: async () => ({ version: 'v1' }) };
  };
  const c2 = initVersionToast({ doc: h2.doc, win: h2.win, fetchFn: fetch2, now: h2.now });
  assert.equal(calls2, 0);
  assert.equal(h2.timeouts.length, 1);
  h2.timeouts[0].cb();
  await Promise.resolve();
  assert.equal(calls2, 1);
  c2.destroy();
});

test('visibilitychange가 60초 쿨다운 내에 반복돼도 중복 요청하지 않고, 60초 후에만 요청한다', async () => {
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
    now: harness.now,
  });

  // 5초 동안 5회 탭 전환 시뮬레이션 -> 0 요청
  for (let i = 0; i < 5; i += 1) {
    harness.advanceTime(500);
    harness.setVisibility('hidden');
    harness.fireVisibilityChange();
    assert.equal(harness.intervals.size, 0);

    harness.advanceTime(500);
    harness.setVisibility('visible');
    harness.fireVisibilityChange();
    assert.equal(harness.intervals.size, 1);
  }
  await Promise.resolve();
  assert.equal(calls.length, 0);

  // 60초 경과 후 탭 복귀 -> 1회 요청 (cache: 'no-cache')
  harness.advanceTime(60_000);
  harness.setVisibility('hidden');
  harness.fireVisibilityChange();
  harness.setVisibility('visible');
  harness.fireVisibilityChange();
  await Promise.resolve();
  assert.equal(calls.length, 1);
  assert.equal(calls[0].cache, 'no-cache');

  // 직후 다시 탭 복귀 -> 쿨다운으로 스킵
  harness.advanceTime(1_000);
  harness.setVisibility('hidden');
  harness.fireVisibilityChange();
  harness.setVisibility('visible');
  harness.fireVisibilityChange();
  await Promise.resolve();
  assert.equal(calls.length, 1);

  controller.destroy();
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
    now: harness.now,
  });

  harness.advanceTime(60_000);
  const p1 = controller.checkVersion(true);
  const p2 = controller.checkVersion(false);
  assert.equal(fetchCount, 1);

  resolveFetch();
  await Promise.all([p1, p2]);

  // 완료 후 60초 뒤에는 다시 요청 가능
  harness.advanceTime(60_000);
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
    now: harness.now,
  });

  // 60초 후 첫 요청 실패
  harness.advanceTime(60_000);
  await controller.checkVersion(true);
  assert.equal(attempt, 1);

  // lastCheckedAt이 갱신되지 않았으므로 바로 재시도 가능
  harness.advanceTime(1_000);
  await controller.checkVersion(true);
  assert.equal(attempt, 2);

  // 성공 후에는 lastCheckedAt이 갱신되어 쿨다운 적용
  harness.advanceTime(1_000);
  await controller.checkVersion(true);
  assert.equal(attempt, 2);

  controller.destroy();
});

test('버전이 바뀌면 업데이트 토스트를 띄우고 폴링을 중단하며 이후 확인을 건너뛴다', async () => {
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
    now: harness.now,
  });

  assert.equal(harness.intervals.size, 1);
  // 60초 주기 타이머 실행
  const intervalCb = [...harness.intervals.values()][0].cb;
  harness.advanceTime(60_000);
  intervalCb();
  // microtask flush
  await new Promise((resolve) => setTimeout(resolve, 0));

  assert.equal(fetchCount, 1);
  assert.equal(harness.appended.length, 1);
  assert.equal(harness.intervals.size, 0);

  const toast = harness.appended[0];
  assert.equal(toast.className, 'update-toast');
  assert.equal(toast.getAttribute('role'), 'status');
  assert.equal(toast.classList.contains('show'), true);
  assert.equal(toast.children[0].textContent, '새로운 데이터가 배포되었습니다.');
  assert.equal(toast.children[1].textContent, '새로고침');

  // 새로고침 버튼 동작 확인
  toast.children[1].listeners.click[0]();
  assert.equal(harness.reloaded(), 1);

  // 알림 이후 추가 체크 및 탭 복귀는 폴링/요청을 재개하지 않음
  harness.advanceTime(120_000);
  await controller.checkVersion(false);
  harness.setVisibility('visible');
  harness.fireVisibilityChange();
  assert.equal(fetchCount, 1);
  assert.equal(harness.intervals.size, 0);

  controller.destroy();
});
