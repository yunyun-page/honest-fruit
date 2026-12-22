import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SEARCH_DEBOUNCE_MS, initHome } from '../src/scripts/home';

interface DomMetrics {
  styleDisplayWrites: number;
  classListToggles: number;
  ariaPressedWrites: number;
  badgeTextWrites: number;
  sectionOpenWrites: number;
  querySelectorCalls: number;
  querySelectorAllCalls: number;
  datasetReads: number;
}

function createMetrics(): DomMetrics {
  return {
    styleDisplayWrites: 0,
    classListToggles: 0,
    ariaPressedWrites: 0,
    badgeTextWrites: 0,
    sectionOpenWrites: 0,
    querySelectorCalls: 0,
    querySelectorAllCalls: 0,
    datasetReads: 0,
  };
}

class MockClassList {
  private set = new Set<string>();
  constructor(
    private metrics: DomMetrics,
    private trackCard: boolean,
  ) {}
  add(c: string) { this.set.add(c); }
  remove(c: string) { this.set.delete(c); }
  contains(c: string) { return this.set.has(c); }
  toggle(c: string, force?: boolean) {
    if (this.trackCard) this.metrics.classListToggles += 1;
    const next = force ?? !this.set.has(c);
    if (next) this.set.add(c);
    else this.set.delete(c);
    return next;
  }
}

class MockElement {
  id = '';
  tagName: string;
  hidden = false;
  value = '';
  href = '';
  focused = false;
  private _textContent = '';
  private _open = false;
  private _display = '';
  private _attrs = new Map<string, string>();
  private _datasetRaw: Record<string, string> = {};
  dataset: Record<string, string>;
  style: { display: string };
  classList: MockClassList;
  children: MockElement[] = [];
  parentElement: MockElement | null = null;
  firstChild: { textContent: string } | null = null;
  private _listeners = new Map<string, ((e: { preventDefault: () => void }) => void)[]>();
  private _trackBadge: boolean;
  private _trackCard: boolean;
  private _trackSection: boolean;
  classes = new Set<string>();

  constructor(
    tag: string,
    private metrics: DomMetrics,
    opts?: { trackBadge?: boolean; trackCard?: boolean; trackSection?: boolean },
  ) {
    this.tagName = tag;
    this._trackBadge = Boolean(opts?.trackBadge);
    this._trackCard = Boolean(opts?.trackCard);
    this._trackSection = Boolean(opts?.trackSection);
    this.classList = new MockClassList(metrics, this._trackCard);
    const self = this;
    this.style = {
      get display() { return self._display; },
      set display(v: string) {
        self.metrics.styleDisplayWrites += 1;
        self._display = v;
      },
    };
    this.dataset = new Proxy(this._datasetRaw, {
      get(target, prop: string) {
        self.metrics.datasetReads += 1;
        return target[prop];
      },
      set(target, prop: string, val: string) {
        target[prop] = val;
        return true;
      },
    });
  }

  setDatasetSilent(k: string, v: string) { this._datasetRaw[k] = v; }
  setTextSilent(v: string) { this._textContent = v; }
  setOpenSilent(v: boolean) { this._open = v; }
  setAttrSilent(name: string, val: string) { this._attrs.set(name, val); }

  get textContent() { return this._textContent; }
  set textContent(v: string) {
    if (this._trackBadge) this.metrics.badgeTextWrites += 1;
    this._textContent = v;
  }

  get open() { return this._open; }
  set open(v: boolean) {
    if (this._trackSection) this.metrics.sectionOpenWrites += 1;
    this._open = v;
  }

  setAttribute(name: string, val: string) {
    if (this._trackCard && name === 'aria-pressed') this.metrics.ariaPressedWrites += 1;
    this._attrs.set(name, val);
  }
  getAttribute(name: string) { return this._attrs.get(name) ?? null; }
  removeAttribute(name: string) { this._attrs.delete(name); }

  appendChild(child: MockElement) {
    child.parentElement = this;
    const idx = this.children.indexOf(child);
    if (idx !== -1) this.children.splice(idx, 1);
    this.children.push(child);
    return child;
  }

  addEventListener(type: string, fn: (e: { preventDefault: () => void }) => void) {
    const list = this._listeners.get(type) ?? [];
    list.push(fn);
    this._listeners.set(type, list);
  }

  dispatch(type: string) {
    let prevented = false;
    const event = { preventDefault() { prevented = true; } };
    for (const fn of this._listeners.get(type) ?? []) fn(event);
    return { prevented };
  }

  focus() { this.focused = true; }

  closest(selector: string): MockElement | null {
    let cur: MockElement | null = this;
    const cls = selector.startsWith('.') ? selector.slice(1) : '';
    while (cur) {
      if (cls && cur.classes.has(cls)) return cur;
      cur = cur.parentElement;
    }
    return null;
  }

  querySelector(selector: string): MockElement | null {
    this.metrics.querySelectorCalls += 1;
    return this._findAll(selector)[0] ?? null;
  }

  querySelectorAll(selector: string): MockElement[] {
    this.metrics.querySelectorAllCalls += 1;
    return this._findAll(selector);
  }

  private _matches(selector: string): boolean {
    if (selector.startsWith('#')) return this.id === selector.slice(1);
    if (selector === '[data-badge]') return this._trackBadge;
    if (selector === 'a.home-link') return this.tagName === 'A' && this.classes.has('home-link');
    if (selector.startsWith('.')) return this.classes.has(selector.slice(1));
    return false;
  }

  private _findAll(selector: string, out: MockElement[] = []): MockElement[] {
    for (const child of this.children) {
      if (child._matches(selector)) out.push(child);
      child._findAll(selector, out);
    }
    return out;
  }
}

interface FixtureOptions {
  cardCount?: number;
  sectionCount?: number;
  initialSelection?: string;
  initialQuery?: string;
}

function createHomeFixture(opts: FixtureOptions = {}) {
  const cardCount = opts.cardCount ?? 196;
  const sectionCount = opts.sectionCount ?? 16;
  const metrics = createMetrics();
  const root = new MockElement('DOCUMENT', metrics);

  const searchInput = new MockElement('INPUT', metrics);
  searchInput.id = 'model-search';
  searchInput.value = opts.initialQuery ?? '';

  const searchCount = new MockElement('SPAN', metrics);
  searchCount.id = 'search-count';
  searchCount.setTextSilent(`${cardCount}종 표시`);

  const searchEmpty = new MockElement('P', metrics);
  searchEmpty.id = 'search-empty';
  searchEmpty.hidden = true;

  const searchClear = new MockElement('BUTTON', metrics);
  searchClear.id = 'search-clear';
  searchClear.hidden = true;

  const sortSelect = new MockElement('SELECT', metrics);
  sortSelect.id = 'model-sort';
  sortSelect.value = 'default';

  root.appendChild(searchInput);
  root.appendChild(searchCount);
  root.appendChild(searchEmpty);
  root.appendChild(searchClear);
  root.appendChild(sortSelect);

  const filterChips = new Map<string, MockElement>();
  for (const filter of ['all', 'measured', 'm5', 'm4']) {
    const chip = new MockElement('BUTTON', metrics);
    chip.classes.add('filter-chip');
    chip.setDatasetSilent('filter', filter);
    chip.setAttrSilent('aria-pressed', String(filter === 'all'));
    root.appendChild(chip);
    filterChips.set(filter, chip);
  }

  const sections: MockElement[] = [];
  const subgroups: MockElement[] = [];
  const cards: MockElement[] = [];
  const badges: (MockElement | null)[] = [];

  const cardsPerSection = Math.ceil(cardCount / sectionCount);
  let created = 0;

  for (let s = 0; s < sectionCount && created < cardCount; s++) {
    const section = new MockElement('DETAILS', metrics, { trackSection: true });
    section.classes.add('home-group');
    section.setOpenSilent(s === 0);
    root.appendChild(section);
    sections.push(section);

    const subCount = 2;
    for (let sub = 0; sub < subCount && created < cardCount; sub++) {
      const subgroup = new MockElement('DIV', metrics);
      subgroup.classes.add('home-subgroup');
      section.appendChild(subgroup);
      subgroups.push(subgroup);

      const grid = new MockElement('DIV', metrics);
      grid.classes.add('home-grid');
      subgroup.appendChild(grid);

      const target = Math.min(Math.ceil(cardsPerSection / subCount), cardCount - created);
      for (let c = 0; c < target; c++) {
        const idx = created++;
        const isDisabled = idx === cardCount - 1;
        const card = new MockElement(isDisabled ? 'SPAN' : 'A', metrics, { trackCard: !isDisabled });
        card.classes.add('home-link');
        if (isDisabled) card.classes.add('disabled');
        const id = `model-${idx}`;
        const gen = idx % 3 === 0 ? 'M5 Pro' : idx % 3 === 1 ? 'M4' : 'M3';
        const group = `group-${s}`;
        card.setDatasetSilent('id', id);
        card.setDatasetSilent('group', group);
        card.setDatasetSilent('generation', gen);
        card.setDatasetSilent('measuredCount', idx % 2 === 0 ? '3' : '0');
        card.setDatasetSilent('identifiers', `mac${s}${c} mac17${idx}`);
        card.setDatasetSilent('price', String(999 + idx * 10));
        card.setDatasetSilent('release', `2025-0${(idx % 9) + 1}-01`);
        if (!isDisabled) card.setAttrSilent('aria-pressed', 'false');
        card.setTextSilent(`Apple Model ${idx} ${gen}`);

        const nameEl = new MockElement('SPAN', metrics);
        nameEl.classes.add('home-link-name');
        nameEl.firstChild = { textContent: `Apple Model ${idx}` };
        let badge: MockElement | null = null;
        if (!isDisabled) {
          badge = new MockElement('SPAN', metrics, { trackBadge: true });
          nameEl.appendChild(badge);
        }
        card.appendChild(nameEl);

        grid.appendChild(card);
        cards.push(card);
        badges.push(badge);
      }
    }
  }

  const dock = new MockElement('ASIDE', metrics);
  dock.id = 'compare-dock';
  dock.setDatasetSilent('initialSelection', opts.initialSelection ?? 'model-0,model-1');
  dock.hidden = true;
  const dockCount = new MockElement('SPAN', metrics);
  dockCount.id = 'dock-count';
  const dockPair = new MockElement('SPAN', metrics);
  dockPair.id = 'dock-pair';
  const dockHint = new MockElement('SPAN', metrics);
  dockHint.id = 'dock-hint';
  const dockCompare = new MockElement('A', metrics);
  dockCompare.id = 'dock-compare';
  dockCompare.href = '/';
  dockCompare.classList.add('disabled');
  dockCompare.setAttrSilent('aria-disabled', 'true');
  const dockReset = new MockElement('BUTTON', metrics);
  dockReset.id = 'dock-reset';
  dock.appendChild(dockCount);
  dock.appendChild(dockPair);
  dock.appendChild(dockHint);
  dock.appendChild(dockCompare);
  dock.appendChild(dockReset);
  root.appendChild(dock);

  const resetMetrics = () => {
    metrics.styleDisplayWrites = 0;
    metrics.classListToggles = 0;
    metrics.ariaPressedWrites = 0;
    metrics.badgeTextWrites = 0;
    metrics.sectionOpenWrites = 0;
    metrics.querySelectorCalls = 0;
    metrics.querySelectorAllCalls = 0;
    metrics.datasetReads = 0;
  };

  resetMetrics();

  return {
    root: root as unknown as ParentNode,
    metrics,
    resetMetrics,
    searchInput,
    searchCount,
    searchEmpty,
    searchClear,
    sortSelect,
    filterChips,
    sections,
    subgroups,
    cards,
    badges,
    dock,
    dockCount,
    dockPair,
    dockHint,
    dockCompare,
    dockReset,
  };
}

test('initHome: 196장 초기 로드 시 기본 선택 2장만 갱신하고 applySearch를 건너뛴다', () => {
  const f = createHomeFixture({ cardCount: 196, sectionCount: 16 });
  const ctrl = initHome(f.root);
  try {
    assert.equal(f.metrics.styleDisplayWrites, 0);
    assert.equal(f.metrics.classListToggles, 2);
    assert.equal(f.metrics.ariaPressedWrites, 2);
    assert.equal(f.metrics.badgeTextWrites, 2);
    assert.equal(f.metrics.sectionOpenWrites, 0);

    assert.equal(f.cards[0].classList.contains('selected'), true);
    assert.equal(f.cards[0].getAttribute('aria-pressed'), 'true');
    assert.equal(f.badges[0]?.textContent, '기기 A');

    assert.equal(f.cards[1].classList.contains('selected'), true);
    assert.equal(f.cards[1].getAttribute('aria-pressed'), 'true');
    assert.equal(f.badges[1]?.textContent, '기기 B');

    assert.equal(f.cards[2].classList.contains('selected'), false);
    assert.equal(f.cards[2].getAttribute('aria-pressed'), 'false');
    assert.equal(f.badges[2]?.textContent, '');

    assert.equal(f.dock.hidden, false);
    assert.equal(f.dockCount.textContent, '비교 선택 2/2');
    assert.equal(f.dockPair.textContent, 'Apple Model 0 vs Apple Model 1');
    assert.equal(f.dockHint.textContent, '');
    assert.equal(f.dockCompare.href, '/compare/model-0-vs-model-1');
    assert.equal(f.dockCompare.classList.contains('disabled'), false);
    assert.equal(f.dockCompare.getAttribute('aria-disabled'), null);
  } finally {
    ctrl.destroy();
  }
});

test('initHome: 브라우저 복원으로 검색어가 채워진 상태로 시작하면 초기 로드 시 applySearch를 실행한다', () => {
  const f = createHomeFixture({ cardCount: 196, sectionCount: 16, initialQuery: 'Apple Model 0 ' });
  const ctrl = initHome(f.root);
  try {
    assert.equal(f.cards[0].style.display, '');
    assert.equal(f.cards[1].style.display, 'none');
    assert.equal(f.searchClear.hidden, false);
    assert.equal(f.searchCount.textContent, '1종 표시');
    assert.equal(f.searchEmpty.hidden, true);
  } finally {
    ctrl.destroy();
  }
});

test('renderDock: 카드 클릭·교체·다른 그룹 경고·선택 해제·초기화에서 O(1) 델타 DOM 갱신만 수행한다', () => {
  const f = createHomeFixture({ cardCount: 196, sectionCount: 16 });
  const ctrl = initHome(f.root);
  try {
    // 1. 같은 그룹의 3번째 카드 클릭 -> model-0 해제, model-1 기기 A 승격, model-2 기기 B 선택
    f.resetMetrics();
    const clickRes = f.cards[2].dispatch('click');
    assert.equal(clickRes.prevented, true);
    assert.equal(f.metrics.classListToggles, 2);
    assert.equal(f.metrics.ariaPressedWrites, 2);
    assert.equal(f.metrics.badgeTextWrites, 3);
    assert.equal(f.metrics.querySelectorCalls, 0);
    assert.equal(f.metrics.datasetReads, 0);

    assert.equal(f.cards[0].classList.contains('selected'), false);
    assert.equal(f.cards[0].getAttribute('aria-pressed'), 'false');
    assert.equal(f.badges[0]?.textContent, '');
    assert.equal(f.cards[1].getAttribute('aria-pressed'), 'true');
    assert.equal(f.badges[1]?.textContent, '기기 A');
    assert.equal(f.cards[2].getAttribute('aria-pressed'), 'true');
    assert.equal(f.badges[2]?.textContent, '기기 B');
    assert.equal(f.dockCompare.href, '/compare/model-1-vs-model-2');

    // 2. 다른 그룹 카드(group-1) 클릭 -> 비교 링크 비활성화 및 안내 문구
    const otherGroupCardIdx = f.cards.findIndex((c) => c.dataset.group === 'group-1');
    assert.ok(otherGroupCardIdx > 2);
    f.resetMetrics();
    f.cards[otherGroupCardIdx].dispatch('click');
    assert.equal(f.metrics.classListToggles, 2);
    assert.equal(f.metrics.ariaPressedWrites, 2);
    assert.equal(f.metrics.badgeTextWrites, 3);
    assert.equal(f.metrics.querySelectorCalls, 0);
    assert.equal(f.metrics.datasetReads, 0);
    assert.equal(f.dockHint.textContent, '같은 그룹의 모델끼리만 비교할 수 있습니다.');
    assert.equal(f.dockCompare.href, '/');
    assert.equal(f.dockCompare.classList.contains('disabled'), true);
    assert.equal(f.dockCompare.getAttribute('aria-disabled'), 'true');

    // 3. 이미 선택된 카드(model-2) 클릭 -> 선택 해제, 남은 카드가 기기 A로 승격
    f.resetMetrics();
    f.cards[2].dispatch('click');
    assert.equal(f.metrics.classListToggles, 1);
    assert.equal(f.metrics.ariaPressedWrites, 1);
    assert.equal(f.metrics.badgeTextWrites, 2);
    assert.equal(f.dockCount.textContent, '비교 선택 1/2');
    assert.equal(f.dockHint.textContent, '카드를 하나 더 클릭해 비교할 모델을 선택하세요.');
    assert.equal(f.badges[otherGroupCardIdx]?.textContent, '기기 A');

    // 4. 초기화 버튼(#dock-reset) 클릭 -> 모든 선택 카드의 뱃지와 aria-pressed 해제
    f.resetMetrics();
    f.dockReset.dispatch('click');
    assert.equal(f.metrics.classListToggles, 1);
    assert.equal(f.metrics.ariaPressedWrites, 1);
    assert.equal(f.metrics.badgeTextWrites, 1);
    assert.equal(f.cards[otherGroupCardIdx].classList.contains('selected'), false);
    assert.equal(f.cards[otherGroupCardIdx].getAttribute('aria-pressed'), 'false');
    assert.equal(f.badges[otherGroupCardIdx]?.textContent, '');
    assert.equal(f.dock.hidden, true);
    assert.equal(f.dockCount.textContent, '비교 선택 0/2');
  } finally {
    ctrl.destroy();
  }
});

test('applySearch: 입력을 120ms 디바운스하고, querySelectorAll·dataset 재조회 없이 변경분만 기록한다', async () => {
  assert.equal(DEFAULT_SEARCH_DEBOUNCE_MS, 120);
  const f = createHomeFixture({ cardCount: 196, sectionCount: 16 });
  const ctrl = initHome(f.root, { debounceMs: 30 });
  try {
    f.resetMetrics();
    for (const q of ['m', 'm5', 'm5 p', 'm5 pro']) {
      f.searchInput.value = q;
      f.searchInput.dispatch('input');
    }
    // 디바운스 대기 중에는 DOM 변경 없음
    assert.equal(f.metrics.styleDisplayWrites, 0);
    assert.equal(f.metrics.sectionOpenWrites, 0);
    assert.equal(f.metrics.querySelectorAllCalls, 0);

    await new Promise((r) => setTimeout(r, 60));

    // 한 번만 적용되며 section.querySelectorAll / dataset 읽기가 0회
    assert.equal(f.metrics.querySelectorAllCalls, 0);
    assert.equal(f.metrics.datasetReads, 0);
    // 196장 중 M5 Pro는 idx % 3 === 0 인 66장만 표시, 나머지 130장만 display='none' 기록
    assert.equal(f.metrics.styleDisplayWrites, 130);
    assert.equal(f.searchCount.textContent, '66종 표시');
    assert.equal(f.searchClear.hidden, false);
    assert.equal(f.searchEmpty.hidden, true);
    // 검색 결과가 있는 접힌 섹션들이 자동으로 열림
    assert.equal(f.sections.every((s) => s.open), true);

    // 동일 검색어로 change 발생 시 가시성 변경이 없으므로 style.display 쓰기 0회
    f.resetMetrics();
    f.searchInput.dispatch('change');
    assert.equal(f.metrics.styleDisplayWrites, 0);
    assert.equal(f.metrics.sectionOpenWrites, 0);
  } finally {
    ctrl.destroy();
  }
});

test('applySearch: #search-clear, .filter-chip, change가 대기 중인 디바운스 타이머를 취소한다', async () => {
  const f = createHomeFixture({ cardCount: 196, sectionCount: 16 });
  const ctrl = initHome(f.root, { debounceMs: 40 });
  try {
    // 1. 검색어 입력 후 타이머가 돌기 전에 #search-clear 클릭
    f.searchInput.value = 'm5 pro';
    f.searchInput.dispatch('input');
    f.searchClear.dispatch('click');
    assert.equal(f.searchInput.value, '');
    assert.equal(f.searchInput.focused, true);
    assert.equal(f.searchCount.textContent, '196종 표시');

    await new Promise((r) => setTimeout(r, 70));
    // 이전 타이머가 실행되어 결과를 덮어쓰지 않아야 한다
    assert.equal(f.searchCount.textContent, '196종 표시');
    assert.equal(f.cards[1].style.display, '');

    // 2. 검색어 입력 후 타이머가 돌기 전에 .filter-chip(m4) 클릭
    f.searchInput.value = '없는모델xyz';
    f.searchInput.dispatch('input');
    f.searchInput.value = '';
    const m4Chip = f.filterChips.get('m4')!;
    m4Chip.dispatch('click');
    assert.equal(m4Chip.getAttribute('aria-pressed'), 'true');
    assert.equal(f.filterChips.get('all')!.getAttribute('aria-pressed'), 'false');
    // idx % 3 === 1 인 65장 표시
    assert.equal(f.searchCount.textContent, '65종 표시');

    // 같은 칩을 다시 클릭해도 diff 덕분에 style.display 쓰기 0회
    f.resetMetrics();
    m4Chip.dispatch('click');
    assert.equal(f.metrics.styleDisplayWrites, 0);
    assert.equal(f.metrics.datasetReads, 0);

    // 3. all 칩으로 복귀 시 원래 섹션 open 상태 복원
    f.filterChips.get('all')!.dispatch('click');
    assert.equal(f.searchCount.textContent, '196종 표시');
    assert.equal(f.sections[0].open, true);
    assert.equal(f.sections[1].open, false);

    // 4. 식별자 검색(Mac17,0 -> mac170) 및 결과 없음 표시
    f.searchInput.value = 'Mac17,0';
    f.searchInput.dispatch('change');
    assert.equal(f.searchCount.textContent, '1종 표시');
    assert.equal(f.cards[0].style.display, '');
    assert.equal(f.cards[1].style.display, 'none');

    f.searchInput.value = '일치하지않는검색어';
    f.searchInput.dispatch('change');
    assert.equal(f.searchCount.textContent, '0종 표시');
    assert.equal(f.searchEmpty.hidden, false);
  } finally {
    ctrl.destroy();
  }
});
