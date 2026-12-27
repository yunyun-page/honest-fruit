import test from 'node:test';
import assert from 'node:assert/strict';
import { DEFAULT_SEARCH_DEBOUNCE_MS, initHome } from '../src/scripts/home';

interface DomMetrics {
  styleDisplayWrites: number;
  classListToggles: number;
  ariaPressedWrites: number;
  badgeTextWrites: number;
  badgeCreates: number;
  badgeRemovals: number;
  sectionOpenWrites: number;
  querySelectorCalls: number;
  querySelectorAllCalls: number;
  closestCalls: number;
  datasetReads: number;
  cardClickListeners: number;
  delegatedClickListeners: number;
  gridAppendChildCalls: number;
  fragmentCreates: number;
}

function createMetrics(): DomMetrics {
  return {
    styleDisplayWrites: 0,
    classListToggles: 0,
    ariaPressedWrites: 0,
    badgeTextWrites: 0,
    badgeCreates: 0,
    badgeRemovals: 0,
    sectionOpenWrites: 0,
    querySelectorCalls: 0,
    querySelectorAllCalls: 0,
    closestCalls: 0,
    datasetReads: 0,
    cardClickListeners: 0,
    delegatedClickListeners: 0,
    gridAppendChildCalls: 0,
    fragmentCreates: 0,
  };
}

class MockClassList {
  constructor(
    private set: Set<string>,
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

class MockDocumentFragment {
  readonly isFragment = true;
  children: MockElement[] = [];
  appendChild(child: MockElement) {
    const idx = this.children.indexOf(child);
    if (idx !== -1) this.children.splice(idx, 1);
    this.children.push(child);
    return child;
  }
}

type MockListener = (e: { target: MockElement; preventDefault: () => void }) => void;

class MockElement {
  id = '';
  tagName: string;
  hidden = false;
  value = '';
  href = '';
  focused = false;
  ownerDocument: MockElement | null = null;
  private _textContent = '';
  private _open = false;
  private _display = '';
  private _attrs = new Map<string, string>();
  private _datasetRaw: Record<string, string> = {};
  dataset: Record<string, string>;
  classes = new Set<string>();
  classList: MockClassList;
  style: { display: string };
  children: MockElement[] = [];
  parentElement: MockElement | null = null;
  firstChild: { textContent: string } | null = null;
  private _listeners = new Map<string, MockListener[]>();
  private _trackBadge: boolean;
  private _trackCard: boolean;
  private _trackSection: boolean;
  private _trackGrid: boolean;

  constructor(
    tag: string,
    private metrics: DomMetrics,
    opts?: { trackBadge?: boolean; trackCard?: boolean; trackSection?: boolean; trackGrid?: boolean; ownerDocument?: MockElement | null },
  ) {
    this.tagName = tag;
    this.ownerDocument = opts?.ownerDocument ?? null;
    this._trackBadge = Boolean(opts?.trackBadge);
    this._trackCard = Boolean(opts?.trackCard);
    this._trackSection = Boolean(opts?.trackSection);
    this._trackGrid = Boolean(opts?.trackGrid);
    this.classList = new MockClassList(this.classes, metrics, this._trackCard);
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

  get firstElementChild(): MockElement | null {
    return this.children[0] ?? null;
  }

  setDatasetSilent(k: string, v: string) { this._datasetRaw[k] = v; }
  setTextSilent(v: string) { this._textContent = v; }
  setOpenSilent(v: boolean) { this._open = v; }
  setAttrSilent(name: string, val: string) { this._attrs.set(name, val); }

  get textContent() { return this._textContent; }
  set textContent(v: string) {
    if (this._trackBadge || this._attrs.has('data-badge') || this.classes.has('device-badge')) {
      this.metrics.badgeTextWrites += 1;
    }
    this._textContent = v;
  }

  get open() { return this._open; }
  set open(v: boolean) {
    if (this._trackSection) this.metrics.sectionOpenWrites += 1;
    this._open = v;
  }

  setAttribute(name: string, val: string) {
    if (this._trackCard && name === 'aria-pressed') this.metrics.ariaPressedWrites += 1;
    if (name === 'data-badge') this._trackBadge = true;
    this._attrs.set(name, val);
  }
  getAttribute(name: string) { return this._attrs.get(name) ?? null; }
  removeAttribute(name: string) { this._attrs.delete(name); }

  createElement(tag: string): MockElement {
    const el = new MockElement(tag.toUpperCase(), this.metrics, { ownerDocument: this });
    if (tag.toLowerCase() === 'span') this.metrics.badgeCreates += 1;
    return el;
  }

  createDocumentFragment(): MockDocumentFragment {
    this.metrics.fragmentCreates += 1;
    return new MockDocumentFragment();
  }

  appendChild(child: MockElement | MockDocumentFragment) {
    if (this._trackGrid) this.metrics.gridAppendChildCalls += 1;
    if (child instanceof MockDocumentFragment) {
      for (const item of child.children) {
        item.parentElement = this;
        const idx = this.children.indexOf(item);
        if (idx !== -1) this.children.splice(idx, 1);
        this.children.push(item);
      }
      child.children = [];
      return child;
    }
    child.parentElement = this;
    const idx = this.children.indexOf(child);
    if (idx !== -1) this.children.splice(idx, 1);
    this.children.push(child);
    return child;
  }

  remove() {
    if (this._trackBadge || this.classes.has('device-badge')) {
      this.metrics.badgeRemovals += 1;
    }
    if (!this.parentElement) return;
    const idx = this.parentElement.children.indexOf(this);
    if (idx !== -1) this.parentElement.children.splice(idx, 1);
    this.parentElement = null;
  }

  addEventListener(type: string, fn: MockListener) {
    if (type === 'click') {
      if (this.classes.has('home-link')) this.metrics.cardClickListeners += 1;
      if (this.classes.has('home-groups') || this.tagName === 'DOCUMENT') {
        this.metrics.delegatedClickListeners += 1;
      }
    }
    const list = this._listeners.get(type) ?? [];
    list.push(fn);
    this._listeners.set(type, list);
  }

  removeEventListener(type: string, fn: MockListener) {
    const list = this._listeners.get(type);
    if (!list) return;
    const idx = list.indexOf(fn);
    if (idx !== -1) list.splice(idx, 1);
  }

  dispatch(type: string) {
    let prevented = false;
    const event = { target: this, preventDefault() { prevented = true; } };
    let cur: MockElement | null = this;
    while (cur) {
      for (const fn of [...(cur._listeners.get(type) ?? [])]) fn(event);
      cur = type === 'click' ? cur.parentElement : null;
    }
    return { prevented };
  }

  focus() { this.focused = true; }

  closest(selector: string): MockElement | null {
    this.metrics.closestCalls += 1;
    let cur: MockElement | null = this;
    while (cur) {
      if (cur._matches(selector)) return cur;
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
    if (selector === '[data-badge]') return this._trackBadge || this._attrs.has('data-badge');
    if (selector === 'button.home-link') return this.tagName === 'BUTTON' && this.classes.has('home-link');
    const idAttrMatch = /^button\.home-link\[data-id="(.+)"\]$/.exec(selector);
    if (idAttrMatch) {
      const targetId = idAttrMatch[1].replace(/\\(.)/g, '$1');
      return this.tagName === 'BUTTON' && this.classes.has('home-link') && this._datasetRaw.id === targetId;
    }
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
  wrapGroups?: boolean;
}

function createHomeFixture(opts: FixtureOptions = {}) {
  const cardCount = opts.cardCount ?? 196;
  const sectionCount = opts.sectionCount ?? 16;
  const wrapGroups = opts.wrapGroups ?? true;
  const metrics = createMetrics();
  const root = new MockElement('DOCUMENT', metrics);

  const searchInput = new MockElement('INPUT', metrics, { ownerDocument: root });
  searchInput.id = 'model-search';
  searchInput.value = opts.initialQuery ?? '';

  const searchCount = new MockElement('SPAN', metrics, { ownerDocument: root });
  searchCount.id = 'search-count';
  searchCount.setTextSilent(`${cardCount}종 표시`);

  const searchEmpty = new MockElement('P', metrics, { ownerDocument: root });
  searchEmpty.id = 'search-empty';
  searchEmpty.hidden = true;

  const searchClear = new MockElement('BUTTON', metrics, { ownerDocument: root });
  searchClear.id = 'search-clear';
  searchClear.hidden = true;

  const sortSelect = new MockElement('SELECT', metrics, { ownerDocument: root });
  sortSelect.id = 'model-sort';
  sortSelect.value = 'default';

  root.appendChild(searchInput);
  root.appendChild(searchCount);
  root.appendChild(searchEmpty);
  root.appendChild(searchClear);
  root.appendChild(sortSelect);

  const filterChips = new Map<string, MockElement>();
  for (const filter of ['all', 'measured', 'm5', 'm4']) {
    const chip = new MockElement('BUTTON', metrics, { ownerDocument: root });
    chip.classes.add('filter-chip');
    chip.setDatasetSilent('filter', filter);
    chip.setAttrSilent('aria-pressed', String(filter === 'all'));
    root.appendChild(chip);
    filterChips.set(filter, chip);
  }

  let groupsContainer: MockElement = root;
  if (wrapGroups) {
    groupsContainer = new MockElement('SECTION', metrics, { ownerDocument: root });
    groupsContainer.classes.add('home-groups');
    root.appendChild(groupsContainer);
  }

  const sections: MockElement[] = [];
  const subgroups: MockElement[] = [];
  const grids: MockElement[] = [];
  const cards: MockElement[] = [];

  const cardsPerSection = Math.ceil(cardCount / sectionCount);
  let created = 0;

  for (let s = 0; s < sectionCount && created < cardCount; s++) {
    const section = new MockElement('DETAILS', metrics, { trackSection: true, ownerDocument: root });
    section.classes.add('home-group');
    section.setDatasetSilent('group', `group-${s}`);
    section.setOpenSilent(s === 0);
    groupsContainer.appendChild(section);
    sections.push(section);

    const subCount = 2;
    for (let sub = 0; sub < subCount && created < cardCount; sub++) {
      const subgroup = new MockElement('DIV', metrics, { ownerDocument: root });
      subgroup.classes.add('home-subgroup');
      section.appendChild(subgroup);
      subgroups.push(subgroup);

      const grid = new MockElement('DIV', metrics, { trackGrid: true, ownerDocument: root });
      grid.classes.add('home-grid');
      subgroup.appendChild(grid);
      grids.push(grid);

      const target = Math.min(Math.ceil(cardsPerSection / subCount), cardCount - created);
      for (let c = 0; c < target; c++) {
        const idx = created++;
        const isDisabled = idx === cardCount - 1;
        const card = new MockElement(isDisabled ? 'SPAN' : 'BUTTON', metrics, { trackCard: !isDisabled, ownerDocument: root });
        card.classes.add('home-link');
        if (isDisabled) card.classes.add('disabled');
        const id = `model-${idx}`;
        const gen = idx % 3 === 0 ? 'M5 Pro' : idx % 3 === 1 ? 'M4' : 'M3';
        card.setDatasetSilent('id', id);
        card.setDatasetSilent('group', `group-${s}`);
        card.setDatasetSilent('generation', gen);
        card.setDatasetSilent('measuredCount', idx % 2 === 0 ? '3' : '0');
        card.setDatasetSilent('identifiers', `mac${s}${c} mac17${idx}`);
        card.setDatasetSilent('price', idx === 0 ? '' : String(1999 - (idx % 7) * 100));
        card.setDatasetSilent('release', `2025-0${(idx % 9) + 1}-01`);
        if (!isDisabled) card.setAttrSilent('aria-pressed', 'false');
        card.setTextSilent(`Apple Model ${idx} ${gen}`);

        const nameEl = new MockElement('SPAN', metrics, { ownerDocument: root });
        nameEl.classes.add('home-link-name');
        nameEl.firstChild = { textContent: `Apple Model ${idx}` };
        const chipRow = new MockElement('SPAN', metrics, { ownerDocument: root });
        chipRow.classes.add('home-link-chip-row');
        nameEl.appendChild(chipRow);
        card.appendChild(nameEl);

        grid.appendChild(card);
        cards.push(card);
      }
    }
  }

  const dock = new MockElement('ASIDE', metrics, { ownerDocument: root });
  dock.id = 'compare-dock';
  dock.setDatasetSilent('initialSelection', opts.initialSelection ?? 'model-0,model-1');
  dock.hidden = true;
  const dockCount = new MockElement('SPAN', metrics, { ownerDocument: root });
  dockCount.id = 'dock-count';
  const dockPair = new MockElement('SPAN', metrics, { ownerDocument: root });
  dockPair.id = 'dock-pair';
  const dockHint = new MockElement('SPAN', metrics, { ownerDocument: root });
  dockHint.id = 'dock-hint';
  const dockCompare = new MockElement('A', metrics, { ownerDocument: root });
  dockCompare.id = 'dock-compare';
  dockCompare.href = '/';
  dockCompare.classList.add('disabled');
  dockCompare.setAttrSilent('aria-disabled', 'true');
  const dockReset = new MockElement('BUTTON', metrics, { ownerDocument: root });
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
    metrics.badgeCreates = 0;
    metrics.badgeRemovals = 0;
    metrics.sectionOpenWrites = 0;
    metrics.querySelectorCalls = 0;
    metrics.querySelectorAllCalls = 0;
    metrics.closestCalls = 0;
    metrics.datasetReads = 0;
    metrics.cardClickListeners = 0;
    metrics.delegatedClickListeners = 0;
    metrics.gridAppendChildCalls = 0;
    metrics.fragmentCreates = 0;
  };

  const getBadge = (card: MockElement): MockElement | null => {
    const chipRow = card.firstElementChild?.firstElementChild;
    if (!chipRow) return null;
    return chipRow.children.find((el) => el.getAttribute('data-badge') !== null) ?? null;
  };

  resetMetrics();

  return {
    root: root as unknown as ParentNode,
    rootEl: root,
    metrics,
    resetMetrics,
    getBadge,
    searchInput,
    searchCount,
    searchEmpty,
    searchClear,
    sortSelect,
    filterChips,
    groupsContainer,
    sections,
    subgroups,
    grids,
    cards,
    dock,
    dockCount,
    dockPair,
    dockHint,
    dockCompare,
    dockReset,
  };
}

test('initHome: 196장 초기 로드 시 전체 스캔·개별 클릭 리스너 없이 기본 선택 2장만 지연 초기화한다', () => {
  const f = createHomeFixture({ cardCount: 196, sectionCount: 16 });
  const ctrl = initHome(f.root);
  try {
    assert.equal(f.metrics.styleDisplayWrites, 0);
    assert.equal(f.metrics.classListToggles, 2);
    assert.equal(f.metrics.ariaPressedWrites, 2);
    assert.equal(f.metrics.badgeCreates, 2);
    assert.equal(f.metrics.badgeTextWrites, 2);
    assert.equal(f.metrics.sectionOpenWrites, 0);

    // 회귀 방지: 196장 전체 스캔 / 190개 카드 리스너 / closest 호출 금지
    assert.equal(f.metrics.cardClickListeners, 0);
    assert.equal(f.metrics.delegatedClickListeners, 1);
    assert.equal(f.metrics.closestCalls, 0);
    assert.ok(f.metrics.querySelectorCalls <= 15, `expected <= 15 querySelector calls, got ${f.metrics.querySelectorCalls}`);
    assert.ok(f.metrics.querySelectorAllCalls <= 1, `expected <= 1 querySelectorAll calls, got ${f.metrics.querySelectorAllCalls}`);

    // 선택된 2장만 뱃지를 DOM에 생성해 부착한다
    assert.equal(f.cards[0].classList.contains('selected'), true);
    assert.equal(f.cards[0].getAttribute('aria-pressed'), 'true');
    assert.equal(f.getBadge(f.cards[0])?.textContent, '기기 A');
    assert.equal(f.getBadge(f.cards[0])?.classList.contains('device-badge'), true);

    assert.equal(f.cards[1].classList.contains('selected'), true);
    assert.equal(f.cards[1].getAttribute('aria-pressed'), 'true');
    assert.equal(f.getBadge(f.cards[1])?.textContent, '기기 B');

    assert.equal(f.cards[2].classList.contains('selected'), false);
    assert.equal(f.cards[2].getAttribute('aria-pressed'), 'false');
    assert.equal(f.getBadge(f.cards[2]), null);
    assert.equal(f.rootEl.querySelectorAll('[data-badge]').length, 2);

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
    assert.equal(f.metrics.closestCalls, 0);
    assert.equal(f.cards[0].style.display, '');
    assert.equal(f.cards[1].style.display, 'none');
    assert.equal(f.searchClear.hidden, false);
    assert.equal(f.searchCount.textContent, '1종 표시');
    assert.equal(f.searchEmpty.hidden, true);
  } finally {
    ctrl.destroy();
  }
});

test('renderDock: 위임 클릭·온디맨드 뱃지 생성/제거·다른 그룹 경고·선택 해제·초기화를 O(1) 델타로 수행한다', () => {
  const f = createHomeFixture({ cardCount: 196, sectionCount: 16 });
  const ctrl = initHome(f.root);
  try {
    // 1. 같은 그룹의 3번째 카드 내부 요소 클릭(이벤트 버블링) -> model-0 해제, model-1 기기 A 승격, model-2 기기 B 선택
    f.resetMetrics();
    const clickRes = f.cards[2].firstElementChild!.dispatch('click');
    assert.equal(clickRes.prevented, true);
    assert.equal(f.metrics.classListToggles, 2);
    assert.equal(f.metrics.ariaPressedWrites, 2);
    assert.equal(f.metrics.badgeCreates, 1);
    assert.equal(f.metrics.badgeRemovals, 1);
    assert.equal(f.metrics.badgeTextWrites, 2);
    assert.equal(f.metrics.querySelectorCalls, 0);

    assert.equal(f.cards[0].classList.contains('selected'), false);
    assert.equal(f.cards[0].getAttribute('aria-pressed'), 'false');
    assert.equal(f.getBadge(f.cards[0]), null);
    assert.equal(f.cards[1].getAttribute('aria-pressed'), 'true');
    assert.equal(f.getBadge(f.cards[1])?.textContent, '기기 A');
    assert.equal(f.cards[2].getAttribute('aria-pressed'), 'true');
    assert.equal(f.getBadge(f.cards[2])?.textContent, '기기 B');
    assert.equal(f.dockCompare.href, '/compare/model-1-vs-model-2');
    assert.equal(f.rootEl.querySelectorAll('[data-badge]').length, 2);

    // 비활성 카드(span.home-link.disabled) 클릭은 무시된다
    const disabledCard = f.cards[f.cards.length - 1];
    const disabledRes = disabledCard.dispatch('click');
    assert.equal(disabledRes.prevented, false);
    assert.equal(f.dockCompare.href, '/compare/model-1-vs-model-2');

    // 2. 다른 그룹 카드(group-1) 클릭 -> 상위 .home-group[data-group]에서 그룹 해석, 비교 링크 비활성화
    const otherGroupCardIdx = f.cards.findIndex((c) => c.closest('.home-group')?.dataset.group === 'group-1');
    assert.ok(otherGroupCardIdx > 2);
    f.resetMetrics();
    f.cards[otherGroupCardIdx].dispatch('click');
    assert.equal(f.metrics.classListToggles, 2);
    assert.equal(f.metrics.ariaPressedWrites, 2);
    assert.equal(f.metrics.badgeCreates, 1);
    assert.equal(f.metrics.badgeRemovals, 1);
    assert.equal(f.metrics.querySelectorCalls, 0);
    assert.equal(f.dockHint.textContent, '같은 그룹의 모델끼리만 비교할 수 있습니다.');
    assert.equal(f.dockCompare.href, '/');
    assert.equal(f.dockCompare.classList.contains('disabled'), true);
    assert.equal(f.dockCompare.getAttribute('aria-disabled'), 'true');

    // 3. 이미 캐시된 선택 카드(model-2) 클릭 -> 선택 해제(dataset/querySelector 재조회 0회), 남은 카드가 기기 A로 승격
    f.resetMetrics();
    f.cards[2].dispatch('click');
    assert.equal(f.metrics.classListToggles, 1);
    assert.equal(f.metrics.ariaPressedWrites, 1);
    assert.equal(f.metrics.badgeRemovals, 1);
    assert.equal(f.metrics.badgeCreates, 0);
    assert.equal(f.metrics.querySelectorCalls, 0);
    assert.equal(f.metrics.datasetReads, 0);
    assert.equal(f.dockCount.textContent, '비교 선택 1/2');
    assert.equal(f.dockHint.textContent, '카드를 하나 더 클릭해 비교할 모델을 선택하세요.');
    assert.equal(f.getBadge(f.cards[2]), null);
    assert.equal(f.getBadge(f.cards[otherGroupCardIdx])?.textContent, '기기 A');

    // 4. 초기화 버튼(#dock-reset) 클릭 -> 모든 선택 카드의 뱃지 제거 및 aria-pressed 해제
    f.resetMetrics();
    f.dockReset.dispatch('click');
    assert.equal(f.metrics.classListToggles, 1);
    assert.equal(f.metrics.ariaPressedWrites, 1);
    assert.equal(f.metrics.badgeRemovals, 1);
    assert.equal(f.cards[otherGroupCardIdx].classList.contains('selected'), false);
    assert.equal(f.cards[otherGroupCardIdx].getAttribute('aria-pressed'), 'false');
    assert.equal(f.getBadge(f.cards[otherGroupCardIdx]), null);
    assert.equal(f.rootEl.querySelectorAll('[data-badge]').length, 0);
    assert.equal(f.dock.hidden, true);
    assert.equal(f.dockCount.textContent, '비교 선택 0/2');
  } finally {
    ctrl.destroy();
  }
});

test('delegated click: .home-groups가 없을 때 root로 폴백하고 destroy() 시 리스너를 제거한다', () => {
  const f = createHomeFixture({ cardCount: 12, sectionCount: 2, wrapGroups: false });
  const ctrl = initHome(f.root);
  assert.equal(f.metrics.cardClickListeners, 0);
  assert.equal(f.metrics.delegatedClickListeners, 1);

  const clickBefore = f.cards[2].dispatch('click');
  assert.equal(clickBefore.prevented, true);
  assert.equal(f.dockCompare.href, '/compare/model-1-vs-model-2');

  ctrl.destroy();
  const clickAfter = f.cards[3].dispatch('click');
  assert.equal(clickAfter.prevented, false);
  assert.equal(f.dockCompare.href, '/compare/model-1-vs-model-2');
});

test('applySearch: 최초 검색 시 지연 인덱스를 top-down으로 구성하고, 이후 재조회 없이 변경분만 기록한다', (t) => {
  assert.ok(DEFAULT_SEARCH_DEBOUNCE_MS > 0);
  t.mock.timers.enable({ apis: ['setTimeout'] });
  const f = createHomeFixture({ cardCount: 196, sectionCount: 16 });
  const ctrl = initHome(f.root, { debounceMs: 30 });
  try {
    // 선택된 카드의 동적 뱃지 텍스트("기기 A")가 지연 인덱스에 섞이지 않도록 검증
    f.cards[0].setTextSilent('Apple Model 0 M5 Pro 기기 A');

    f.resetMetrics();
    for (const q of ['m', 'm5', 'm5 p', 'm5 pro']) {
      f.searchInput.value = q;
      f.searchInput.dispatch('input');
    }
    // 디바운스 대기 중에는 DOM 변경·인덱스 스캔 없음
    assert.equal(f.metrics.styleDisplayWrites, 0);
    assert.equal(f.metrics.sectionOpenWrites, 0);
    assert.equal(f.metrics.querySelectorAllCalls, 0);
    assert.equal(f.metrics.closestCalls, 0);

    t.mock.timers.tick(30);

    // 최초 검색 시 top-down 탐색으로 closest 호출 0회
    assert.equal(f.metrics.closestCalls, 0);
    // 196장 중 M5 Pro는 idx % 3 === 0 인 66장만 표시, 나머지 130장만 display='none' 기록
    assert.equal(f.metrics.styleDisplayWrites, 130);
    assert.equal(f.searchCount.textContent, '66종 표시');
    assert.equal(f.searchClear.hidden, false);
    assert.equal(f.searchEmpty.hidden, true);
    assert.equal(f.sections.every((s) => s.open), true);

    // 동일 검색어로 change 발생 시 인덱스 재조회·dataset 읽기·DOM 쓰기 모두 0회
    f.resetMetrics();
    f.searchInput.dispatch('change');
    assert.equal(f.metrics.querySelectorAllCalls, 0);
    assert.equal(f.metrics.datasetReads, 0);
    assert.equal(f.metrics.styleDisplayWrites, 0);
    assert.equal(f.metrics.sectionOpenWrites, 0);

    // 동적 뱃지 텍스트("기기 A")로 검색 시 매칭되지 않아야 한다
    f.searchInput.value = '기기 A';
    f.searchInput.dispatch('change');
    assert.equal(f.searchCount.textContent, '0종 표시');
    assert.equal(f.searchEmpty.hidden, false);
  } finally {
    ctrl.destroy();
  }
});

test('applySearch: #search-clear, .filter-chip, change가 대기 중인 디바운스 타이머를 취소한다', (t) => {
  t.mock.timers.enable({ apis: ['setTimeout'] });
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

    t.mock.timers.tick(70);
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
    assert.equal(f.searchCount.textContent, '65종 표시');

    // 같은 칩을 다시 클릭해도 diff 덕분에 style.display 쓰기·dataset 읽기 0회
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

test('sortSelect: 초기 순서·가격을 지연 캐싱하고 그리드당 1개의 DocumentFragment로 일괄 정렬한다', () => {
  const f = createHomeFixture({ cardCount: 196, sectionCount: 16 });
  const ctrl = initHome(f.root);
  try {
    const initialFirstGridIds = f.grids[0].children.map((el) => el.dataset.id);

    // 1. 가격 오름차순: 그리드 수만큼만 DocumentFragment appendChild 발생 (196회 개별 append 금지)
    f.resetMetrics();
    f.sortSelect.value = 'price-asc';
    f.sortSelect.dispatch('change');
    assert.equal(f.metrics.fragmentCreates, f.grids.length);
    assert.equal(f.metrics.gridAppendChildCalls, f.grids.length);
    const priceAscIds = f.grids[0].children.map((el) => el.dataset.id);
    // model-0은 가격이 비어 있으므로 맨 뒤로 이동
    assert.equal(priceAscIds[priceAscIds.length - 1], 'model-0');

    // 2. 최신 출시순: 캐시된 메타데이터를 재사용해 querySelectorAll·dataset 읽기 0회
    f.resetMetrics();
    f.sortSelect.value = 'date-desc';
    f.sortSelect.dispatch('change');
    assert.equal(f.metrics.querySelectorAllCalls, 0);
    assert.equal(f.metrics.datasetReads, 0);
    assert.equal(f.metrics.gridAppendChildCalls, f.grids.length);

    // 3. 기본순 복원: 최초 캡처된 순서로 정확히 복원
    f.resetMetrics();
    f.sortSelect.value = 'default';
    f.sortSelect.dispatch('change');
    assert.equal(f.metrics.querySelectorAllCalls, 0);
    assert.equal(f.metrics.datasetReads, 0);
    assert.equal(f.metrics.gridAppendChildCalls, f.grids.length);
    assert.deepEqual(f.grids[0].children.map((el) => el.dataset.id), initialFirstGridIds);
  } finally {
    ctrl.destroy();
  }
});

test('renderDock: 마크업에 미리 둔 [data-badge]를 재사용해 선택/해제 시 텍스트만 갱신한다', () => {
  const f = createHomeFixture({ cardCount: 12, sectionCount: 2 });
  const badges = [0, 1].map(() => {
    const badge = new MockElement('SPAN', f.metrics, { ownerDocument: f.rootEl });
    badge.setAttribute('data-badge', '');
    return badge;
  });
  for (let i = 0; i < 2; i++) {
    f.cards[i].firstElementChild!.firstElementChild!.appendChild(badges[i]);
  }
  const ctrl = initHome(f.root);
  try {
    assert.equal(f.metrics.badgeCreates, 0);
    assert.equal(badges[0].textContent, '기기 A');
    assert.equal(badges[1].textContent, '기기 B');

    f.dockReset.dispatch('click');
    assert.equal(f.metrics.badgeRemovals, 0);
    assert.equal(badges[0].textContent, '');
    assert.equal(badges[1].textContent, '');
  } finally {
    ctrl.destroy();
  }
});

function withMockLocalStorage(initial: Record<string, string>, fn: (store: Map<string, string>) => void): void {
  const store = new Map(Object.entries(initial));
  const prevDescriptor = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    value: {
      getItem: (key: string) => store.get(key) ?? null,
      setItem: (key: string, value: string) => { store.set(key, value); },
      removeItem: (key: string) => { store.delete(key); },
    },
  });
  try {
    fn(store);
  } finally {
    if (prevDescriptor) Object.defineProperty(globalThis, 'localStorage', prevDescriptor);
    else delete (globalThis as { localStorage?: unknown }).localStorage;
  }
}

test('Track C-3 localStorage: 저장된 선택이 서버 기본값보다 우선하고, 클릭·초기화 상태를 유지한다', () => {
  const KEY = 'honestfruit-selected-ids';

  // 1) 저장된 선택 복원
  withMockLocalStorage({ [KEY]: JSON.stringify(['model-2', 'model-3']) }, (store) => {
    const f = createHomeFixture({ cardCount: 12, sectionCount: 2, initialSelection: 'model-0,model-1' });
    const ctrl = initHome(f.root);
    try {
      assert.equal(f.dockCount.textContent, '비교 선택 2/2');
      assert.equal(f.dockCompare.href, '/compare/model-2-vs-model-3');
      // 초기 렌더에서는 localStorage를 불필요하게 덮어쓰지 않는다
      assert.equal(store.get(KEY), JSON.stringify(['model-2', 'model-3']));

      // 2) 카드 클릭 시 선택 갱신 및 저장
      f.cards[4].dispatch('click');
      assert.equal(store.get(KEY), JSON.stringify(['model-3', 'model-4']));

      // 3) 초기화 클릭 시 "[]" 저장
      f.dockReset.dispatch('click');
      assert.equal(store.get(KEY), '[]');
      assert.equal(f.dock.hidden, true);
    } finally {
      ctrl.destroy();
    }

    // 4) 초기화("[]") 후 재로드 시 기본쌍으로 되돌리지 않고 비어 있는 상태 유지
    const fReload = createHomeFixture({ cardCount: 12, sectionCount: 2, initialSelection: 'model-0,model-1' });
    const ctrlReload = initHome(fReload.root);
    try {
      assert.equal(fReload.dock.hidden, true);
      assert.equal(fReload.dockCount.textContent, '비교 선택 0/2');
    } finally {
      ctrlReload.destroy();
    }
  });

  // 5) 손상된 JSON·알 수 없는 ID는 예외 없이 안전 폴백
  withMockLocalStorage({ [KEY]: '{broken-json' }, () => {
    const f = createHomeFixture({ cardCount: 12, sectionCount: 2, initialSelection: 'model-0,model-1' });
    const ctrl = initHome(f.root);
    try {
      assert.equal(f.dockCompare.href, '/compare/model-0-vs-model-1');
    } finally {
      ctrl.destroy();
    }
  });

  withMockLocalStorage({ [KEY]: JSON.stringify(['missing-id', 'model-5']) }, () => {
    const f = createHomeFixture({ cardCount: 12, sectionCount: 2, initialSelection: 'model-0,model-1' });
    const ctrl = initHome(f.root);
    try {
      assert.equal(f.dockCount.textContent, '비교 선택 1/2');
      assert.equal(f.getBadge(f.cards[5])?.textContent, '기기 A');
    } finally {
      ctrl.destroy();
    }
  });
});
