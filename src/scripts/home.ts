/**
 * 홈: 모델 검색·필터·정렬·비교 선택 독.
 * 검색 인덱스와 정렬 메타데이터는 최초 상호작용 시 지연 구성하고,
 * 선택 카드 메타데이터·뱃지는 필요한 카드에만 생성해 O(1) 델타 DOM 갱신을 유지한다.
 */
export interface InitHomeOptions {
  debounceMs?: number;
}

export interface HomeController {
  destroy: () => void;
}

export const DEFAULT_SEARCH_DEBOUNCE_MS = 120;

interface SubgroupState {
  el: HTMLElement;
  visible: boolean;
  visibleCount: number;
}

interface SectionState {
  el: HTMLDetailsElement;
  subgroups: SubgroupState[];
  visible: boolean;
}

interface SearchEntry {
  card: HTMLElement;
  subgroup: SubgroupState;
  haystack: string;
  identifiers: string;
  measuredCount: number;
  generation: string;
  visible: boolean;
}

interface SelectableCard {
  card: HTMLElement;
  id: string;
  group: string;
  name: string;
  chipRow: HTMLElement;
  badge: HTMLElement | null;
  badgeCreated: boolean;
  selected: boolean;
  badgeText: string;
}

interface SortCardItem {
  el: HTMLElement;
  initialIndex: number;
  price: number;
  release: string;
}

interface SortGridEntry {
  grid: HTMLElement;
  items: SortCardItem[];
}

function resolveCardGroup(card: HTMLElement): string {
  let cur: HTMLElement | null = card;
  while (cur) {
    const group = cur.dataset.group;
    if (group) return group;
    cur = cur.parentElement;
  }
  return '';
}

function escapeAttrValue(value: string): string {
  if (typeof CSS !== 'undefined' && typeof CSS.escape === 'function') {
    return CSS.escape(value);
  }
  return value.replace(/["\\]/g, '\\$&');
}

export function initHome(root: ParentNode = document, options: InitHomeOptions = {}): HomeController {
  const searchInput = root.querySelector<HTMLInputElement>('#model-search');
  const searchClear = root.querySelector<HTMLButtonElement>('#search-clear');
  const sortSelect = root.querySelector<HTMLSelectElement>('#model-sort');
  const filterChips = [...root.querySelectorAll<HTMLButtonElement>('.filter-chip')];
  let searchCount: HTMLElement | null = null;
  let searchEmpty: HTMLElement | null = null;

  const cardById = new Map<string, SelectableCard>();
  const selectableByEl = new Map<HTMLElement, SelectableCard>();

  const getOwnerDocument = (el?: HTMLElement | null): Document | null => {
    const owner = el?.ownerDocument ?? (root as { ownerDocument?: Document | null }).ownerDocument;
    if (owner) return owner;
    if (typeof (root as Document).createElement === 'function') return root as Document;
    return typeof document !== 'undefined' ? document : null;
  };

  const getCardTextWithoutBadge = (card: HTMLElement): string => {
    const activeBadge = selectableByEl.get(card)?.badge;
    if (!activeBadge) {
      return card.textContent ?? '';
    }
    if (typeof Node !== 'undefined' && card.childNodes && card.childNodes.length > 0) {
      let text = '';
      const walk = (node: Node) => {
        if (node === activeBadge) return;
        if (node.nodeType === 3) {
          text += node.textContent ?? '';
          return;
        }
        for (const child of node.childNodes) {
          walk(child);
        }
      };
      walk(card);
      return text;
    }
    const raw = card.textContent ?? '';
    const badgeText = activeBadge.textContent ?? '';
    return badgeText ? raw.replace(badgeText, '') : raw;
  };

  let searchIndexBuilt = false;
  const homeSections: SectionState[] = [];
  const subgroups: SubgroupState[] = [];
  const searchEntries: SearchEntry[] = [];

  const ensureSearchIndex = () => {
    if (searchIndexBuilt) return;
    searchIndexBuilt = true;
    searchCount = root.querySelector<HTMLElement>('#search-count');
    searchEmpty = root.querySelector<HTMLElement>('#search-empty');
    const groupEls = root.querySelectorAll<HTMLDetailsElement>('.home-group');
    for (const groupEl of groupEls) {
      const sectionSubgroups: SubgroupState[] = [];
      const subgroupEls = groupEl.querySelectorAll<HTMLElement>('.home-subgroup');
      for (const subEl of subgroupEls) {
        const subgroup: SubgroupState = {
          el: subEl,
          visible: subEl.style.display !== 'none',
          visibleCount: 0,
        };
        subgroups.push(subgroup);
        sectionSubgroups.push(subgroup);
        const cardEls = subEl.querySelectorAll<HTMLElement>('.home-link');
        for (const card of cardEls) {
          searchEntries.push({
            card,
            subgroup,
            haystack: getCardTextWithoutBadge(card).toLowerCase().replace(/\s+/g, ' ').trim(),
            identifiers: card.dataset.identifiers ?? '',
            measuredCount: Number(card.dataset.measuredCount ?? 0),
            generation: card.dataset.generation ?? '',
            visible: card.style.display !== 'none',
          });
        }
      }
      homeSections.push({
        el: groupEl,
        subgroups: sectionSubgroups,
        visible: groupEl.style.display !== 'none',
      });
    }
  };

  /** 검색 시작 전 펼침 상태를 저장해 두었다가 검색이 끝나면 복원한다. */
  let openBeforeSearch: Set<SectionState> | null = null;

  let activeFilter = 'all';
  const matchesFilter = (entry: SearchEntry): boolean => {
    if (activeFilter === 'measured') return entry.measuredCount > 0;
    if (activeFilter === 'm5') return entry.generation.startsWith('M5');
    if (activeFilter === 'm4') return entry.generation.startsWith('M4');
    return true;
  };

  const applySearch = () => {
    ensureSearchIndex();
    const query = (searchInput?.value ?? '').trim().toLowerCase();
    const terms = query.split(/\s+/).filter(Boolean);
    const phrase = terms.join(' ');
    const phrasePresent = phrase.includes(' ') && searchEntries.some((entry) => entry.haystack.includes(phrase));
    const filtering = Boolean(query) || activeFilter !== 'all';
    let visibleCount = 0;

    for (const subgroup of subgroups) {
      subgroup.visibleCount = 0;
    }

    for (const entry of searchEntries) {
      const termMatches = (term: string) => {
        if (entry.haystack.includes(term)) return true;
        const alnum = term.replace(/[^a-z0-9]/g, '');
        return alnum.length >= 2 && entry.identifiers.includes(alnum);
      };
      const matchesQuery = !query || (phrasePresent ? entry.haystack.includes(phrase) : terms.every(termMatches));
      const matches = matchesQuery && matchesFilter(entry);
      if (entry.visible !== matches) {
        entry.visible = matches;
        entry.card.style.display = matches ? '' : 'none';
      }
      if (matches) {
        visibleCount += 1;
        entry.subgroup.visibleCount += 1;
      }
    }

    for (const subgroup of subgroups) {
      const subVisible = subgroup.visibleCount > 0;
      if (subgroup.visible !== subVisible) {
        subgroup.visible = subVisible;
        subgroup.el.style.display = subVisible ? '' : 'none';
      }
    }

    if (filtering && !openBeforeSearch) {
      openBeforeSearch = new Set(homeSections.filter((section) => section.el.open));
    }
    if (!filtering && openBeforeSearch) {
      for (const section of homeSections) {
        const targetOpen = openBeforeSearch.has(section);
        if (section.el.open !== targetOpen) section.el.open = targetOpen;
      }
      openBeforeSearch = null;
    }

    for (const section of homeSections) {
      const anyVisible = section.subgroups.some((sub) => sub.visible);
      if (section.visible !== anyVisible) {
        section.visible = anyVisible;
        section.el.style.display = anyVisible ? '' : 'none';
      }
      // 검색 결과가 있는 대분류는 접힌 상태에서도 자동으로 펼친다.
      if (filtering && anyVisible && !section.el.open) section.el.open = true;
    }

    if (searchClear && searchClear.hidden !== !query) searchClear.hidden = !query;
    const nextCountText = `${visibleCount}종 표시`;
    if (searchCount && searchCount.textContent !== nextCountText) searchCount.textContent = nextCountText;
    const nextEmptyHidden = !(filtering && visibleCount === 0);
    if (searchEmpty && searchEmpty.hidden !== nextEmptyHidden) searchEmpty.hidden = nextEmptyHidden;
  };

  const debounceMs = options.debounceMs ?? DEFAULT_SEARCH_DEBOUNCE_MS;
  let searchTimer: ReturnType<typeof setTimeout> | null = null;
  const clearPendingSearch = () => {
    if (searchTimer !== null) {
      clearTimeout(searchTimer);
      searchTimer = null;
    }
  };
  const scheduleSearch = () => {
    clearPendingSearch();
    if (debounceMs <= 0) {
      applySearch();
      return;
    }
    searchTimer = setTimeout(() => {
      searchTimer = null;
      applySearch();
    }, debounceMs);
  };
  const runSearchNow = () => {
    clearPendingSearch();
    applySearch();
  };

  const onSearchClear = () => {
    if (!searchInput) return;
    searchInput.value = '';
    runSearchNow();
    searchInput.focus();
  };

  searchInput?.addEventListener('input', scheduleSearch);
  searchInput?.addEventListener('change', runSearchNow);
  searchClear?.addEventListener('click', onSearchClear);

  const filterChipHandlers: { chip: HTMLButtonElement; handler: () => void }[] = [];
  filterChips.forEach((chip) => {
    const filter = chip.dataset.filter ?? 'all';
    const handler = () => {
      activeFilter = filter;
      filterChips.forEach((other) => other.setAttribute('aria-pressed', String(other === chip)));
      runSearchNow();
    };
    chip.addEventListener('click', handler);
    filterChipHandlers.push({ chip, handler });
  });

  /* 정렬: 각 서브그룹 그리드 안에서만 순서를 바꾼다. 초기 순서와 가격은 첫 정렬 시 지연 캡처한다. */
  let sortGrids: SortGridEntry[] | null = null;
  const ensureSortGrids = (): SortGridEntry[] => {
    if (sortGrids) return sortGrids;
    sortGrids = [...root.querySelectorAll<HTMLElement>('.home-grid')].map((grid) => ({
      grid,
      items: ([...grid.children] as HTMLElement[]).map((el, initialIndex) => {
        const rawPrice = el.dataset.price;
        const parsed = Number(rawPrice);
        return {
          el,
          initialIndex,
          price: rawPrice && Number.isFinite(parsed) ? parsed : Number.POSITIVE_INFINITY,
          release: el.dataset.release ?? '',
        };
      }),
    }));
    return sortGrids;
  };

  const onSortChange = () => {
    if (!sortSelect) return;
    const mode = sortSelect.value;
    const grids = ensureSortGrids();
    const ownerDoc = getOwnerDocument(sortSelect);
    for (const { grid, items } of grids) {
      const sorted = [...items].sort((a, b) => {
        if (mode === 'price-asc') return a.price - b.price || a.initialIndex - b.initialIndex;
        if (mode === 'date-desc') return b.release.localeCompare(a.release) || a.initialIndex - b.initialIndex;
        return a.initialIndex - b.initialIndex;
      });
      if (ownerDoc && typeof ownerDoc.createDocumentFragment === 'function') {
        const fragment = ownerDoc.createDocumentFragment();
        for (const item of sorted) {
          fragment.appendChild(item.el);
        }
        grid.appendChild(fragment);
      } else {
        for (const item of sorted) {
          grid.appendChild(item.el);
        }
      }
    }
  };
  sortSelect?.addEventListener('change', onSortChange);

  /* 비교 선택 독: 카드를 최대 2개까지 선택하고 같은 그룹 쌍으로 비교 페이지로 이동한다. */
  const groupsContainer: EventTarget = root.querySelector<HTMLElement>('.home-groups') ?? (root as unknown as EventTarget);
  const dock = root.querySelector<HTMLElement>('#compare-dock');
  const dockCount = root.querySelector<HTMLElement>('#dock-count');
  const dockPair = root.querySelector<HTMLElement>('#dock-pair');
  const dockHint = root.querySelector<HTMLElement>('#dock-hint');
  const dockCompare = root.querySelector<HTMLAnchorElement>('#dock-compare');
  const dockReset = root.querySelector<HTMLButtonElement>('#dock-reset');

  const getOrCreateSelectableCard = (card: HTMLElement): SelectableCard => {
    const existing = selectableByEl.get(card);
    if (existing) return existing;
    const id = card.dataset.id ?? '';
    const firstChild = card.firstElementChild as HTMLElement | null;
    const nameEl = firstChild?.classList.contains('home-link-name')
      ? firstChild
      : card.querySelector<HTMLElement>('.home-link-name');
    const firstNameChild = nameEl?.firstElementChild as HTMLElement | null;
    const chipRow = firstNameChild?.classList.contains('home-link-chip-row')
      ? firstNameChild
      : (nameEl?.querySelector<HTMLElement>('.home-link-chip-row') ?? nameEl ?? card);
    const badge = [...chipRow.children].find(
      (child): child is HTMLElement => child.getAttribute('data-badge') !== null,
    ) ?? null;
    const entry: SelectableCard = {
      card,
      id,
      group: card.dataset.group || resolveCardGroup(card),
      name: nameEl?.firstChild?.textContent?.trim() ?? id,
      chipRow,
      badge,
      badgeCreated: false,
      selected: card.classList.contains('selected'),
      badgeText: badge?.textContent ?? '',
    };
    selectableByEl.set(card, entry);
    if (id) cardById.set(id, entry);
    return entry;
  };

  const findSelectableCardById = (id: string): SelectableCard | null => {
    if (!id) return null;
    const cached = cardById.get(id);
    if (cached) return cached;
    const card = root.querySelector<HTMLButtonElement>(`button.home-link[data-id="${escapeAttrValue(id)}"]`);
    return card ? getOrCreateSelectableCard(card) : null;
  };

  const STORAGE_KEY = 'honest-fruit:selected-ids';

  function loadSelectedIds(): string[] {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return [];
      const parsed = JSON.parse(raw);
      if (Array.isArray(parsed)) {
        return parsed.filter((id): id is string => typeof id === 'string').slice(0, 2);
      }
    } catch {
      // ignore storage errors
    }
    return [];
  }

  const serverSelection = (dock?.dataset.initialSelection ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter((id) => Boolean(findSelectableCardById(id)))
    .slice(0, 2);
  const storedSelection = loadSelectedIds()
    .filter((id) => Boolean(findSelectableCardById(id)))
    .slice(0, 2);
  const selectedIds: string[] = serverSelection.length > 0 ? serverSelection : storedSelection;
  let previousSelectedIds: string[] = [];

  const renderDock = () => {
    const affectedIds = new Set<string>([...previousSelectedIds, ...selectedIds]);
    for (const id of affectedIds) {
      const entry = cardById.get(id);
      if (!entry) continue;
      const index = selectedIds.indexOf(id);
      const selected = index !== -1;
      if (entry.selected !== selected) {
        entry.selected = selected;
        entry.card.classList.toggle('selected', selected);
        entry.card.setAttribute('aria-pressed', String(selected));
      }
      if (selected) {
        const nextBadge = index === 0 ? '기기 A' : '기기 B';
        if (!entry.badge) {
          const ownerDoc = getOwnerDocument(entry.card);
          if (ownerDoc) {
            const badge = ownerDoc.createElement('span');
            badge.classList.add('device-badge');
            badge.setAttribute('data-badge', '');
            badge.textContent = nextBadge;
            entry.chipRow.appendChild(badge);
            entry.badge = badge;
            entry.badgeCreated = true;
            entry.badgeText = nextBadge;
          }
        } else if (entry.badgeText !== nextBadge) {
          entry.badgeText = nextBadge;
          entry.badge.textContent = nextBadge;
        }
      } else if (entry.badge) {
        if (entry.badgeCreated) {
          entry.badge.remove();
          entry.badge = null;
          entry.badgeCreated = false;
          entry.badgeText = '';
        } else if (entry.badgeText !== '') {
          entry.badgeText = '';
          entry.badge.textContent = '';
        }
      }
    }
    previousSelectedIds = [...selectedIds];
    if (!dock) return;
    dock.hidden = selectedIds.length === 0;
    if (dockCount) dockCount.textContent = `비교 선택 ${selectedIds.length}/2`;
    const cards = selectedIds
      .map((id) => cardById.get(id))
      .filter((entry): entry is SelectableCard => Boolean(entry));
    if (dockPair) {
      dockPair.textContent = cards.length > 0
        ? cards.map((entry) => entry.name).join(' vs ')
        : '';
    }
    const sameGroup = cards.length === 2 && cards[0].group === cards[1].group;
    if (dockHint) {
      dockHint.textContent = cards.length === 2 && !sameGroup
        ? '같은 그룹의 모델끼리만 비교할 수 있습니다.'
        : cards.length === 1
          ? '카드를 하나 더 클릭해 비교할 모델을 선택하세요.'
          : '';
    }
    if (dockCompare) {
      if (sameGroup) {
        dockCompare.href = `/compare/${selectedIds[0]}-vs-${selectedIds[1]}`;
        dockCompare.classList.remove('disabled');
        dockCompare.removeAttribute('aria-disabled');
      } else {
        dockCompare.href = '/';
        dockCompare.classList.add('disabled');
        dockCompare.setAttribute('aria-disabled', 'true');
      }
    }
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(selectedIds));
    } catch {
      // ignore storage errors
    }
  };

  const onCardClick = (event: Event) => {
    const target = event.target;
    if (!target || typeof (target as HTMLElement).closest !== 'function') return;
    const card = (target as HTMLElement).closest<HTMLElement>('button.home-link');
    if (!card) return;
    event.preventDefault();
    const entry = getOrCreateSelectableCard(card);
    if (!entry.id) return;
    const index = selectedIds.indexOf(entry.id);
    if (index !== -1) {
      selectedIds.splice(index, 1);
    } else {
      if (selectedIds.length >= 2) selectedIds.shift();
      selectedIds.push(entry.id);
    }
    renderDock();
  };
  groupsContainer.addEventListener('click', onCardClick);

  const onDockReset = () => {
    selectedIds.length = 0;
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch {
      // ignore storage errors
    }
    renderDock();
  };
  dockReset?.addEventListener('click', onDockReset);

  renderDock();
  if ((searchInput?.value ?? '').trim() !== '' || activeFilter !== 'all') {
    applySearch();
  }

  return {
    destroy: () => {
      clearPendingSearch();
      groupsContainer.removeEventListener('click', onCardClick);
      searchInput?.removeEventListener('input', scheduleSearch);
      searchInput?.removeEventListener('change', runSearchNow);
      searchClear?.removeEventListener('click', onSearchClear);
      sortSelect?.removeEventListener('change', onSortChange);
      dockReset?.removeEventListener('click', onDockReset);
      for (const { chip, handler } of filterChipHandlers) {
        chip.removeEventListener('click', handler);
      }
    },
  };
}

if (typeof document !== 'undefined') {
  initHome(document);
}
