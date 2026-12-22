/**
 * 홈: 모델 검색·필터·정렬·비교 선택 독.
 * 카드 메타데이터·서브그룹·섹션 구조와 뱃지 참조를 초기화 시 한 번만 캐싱하고,
 * 선택 상태와 가시성 변경분만 DOM에 반영한다.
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
  card: HTMLAnchorElement;
  id: string;
  group: string;
  name: string;
  badge: HTMLElement | null;
  selected: boolean;
  badgeText: string;
}

export function initHome(root: ParentNode = document, options: InitHomeOptions = {}): HomeController {
  const searchInput = root.querySelector<HTMLInputElement>('#model-search');
  const searchCount = root.querySelector<HTMLElement>('#search-count');
  const searchEmpty = root.querySelector<HTMLElement>('#search-empty');
  const searchClear = root.querySelector<HTMLButtonElement>('#search-clear');
  const sortSelect = root.querySelector<HTMLSelectElement>('#model-sort');
  const filterChips = [...root.querySelectorAll<HTMLButtonElement>('.filter-chip')];

  const subgroupByEl = new Map<HTMLElement, SubgroupState>();
  const subgroups: SubgroupState[] = [];
  const getOrCreateSubgroup = (el: HTMLElement): SubgroupState => {
    let state = subgroupByEl.get(el);
    if (!state) {
      state = {
        el,
        visible: el.style.display !== 'none',
        visibleCount: 0,
      };
      subgroupByEl.set(el, state);
      subgroups.push(state);
    }
    return state;
  };

  const homeSections: SectionState[] = [...root.querySelectorAll<HTMLDetailsElement>('.home-group')].map((el) => ({
    el,
    subgroups: [...el.querySelectorAll<HTMLElement>('.home-subgroup')].map(getOrCreateSubgroup),
    visible: el.style.display !== 'none',
  }));

  const searchEntries: SearchEntry[] = [...root.querySelectorAll<HTMLElement>('.home-link')]
    .map((card) => {
      const subgroupEl = card.closest<HTMLElement>('.home-subgroup');
      if (!subgroupEl) return null;
      return {
        card,
        subgroup: getOrCreateSubgroup(subgroupEl),
        haystack: (card.textContent ?? '').toLowerCase().replace(/\s+/g, ' ').trim(),
        identifiers: card.dataset.identifiers ?? '',
        measuredCount: Number(card.dataset.measuredCount ?? 0),
        generation: card.dataset.generation ?? '',
        visible: card.style.display !== 'none',
      } satisfies SearchEntry;
    })
    .filter((entry): entry is SearchEntry => entry !== null);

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

  searchInput?.addEventListener('input', scheduleSearch);
  searchInput?.addEventListener('change', runSearchNow);
  searchClear?.addEventListener('click', () => {
    if (!searchInput) return;
    searchInput.value = '';
    runSearchNow();
    searchInput.focus();
  });

  filterChips.forEach((chip) => {
    const filter = chip.dataset.filter ?? 'all';
    chip.addEventListener('click', () => {
      activeFilter = filter;
      filterChips.forEach((other) => other.setAttribute('aria-pressed', String(other === chip)));
      runSearchNow();
    });
  });

  /* 정렬: 각 서브그룹 그리드 안에서만 순서를 바꾼다. 기본순은 초기 순서를 복원한다. */
  const initialOrder = new Map<HTMLElement, number>();
  searchEntries.forEach((entry, index) => initialOrder.set(entry.card, index));
  const homeGrids = [...root.querySelectorAll<HTMLElement>('.home-grid')];
  sortSelect?.addEventListener('change', () => {
    const mode = sortSelect.value;
    homeGrids.forEach((grid) => {
      const items = [...grid.children] as HTMLElement[];
      const priceOf = (el: HTMLElement) => {
        const price = Number(el.dataset.price);
        return Number.isFinite(price) && el.dataset.price ? price : Number.POSITIVE_INFINITY;
      };
      items.sort((a, b) => {
        if (mode === 'price-asc') return priceOf(a) - priceOf(b) || (initialOrder.get(a) ?? 0) - (initialOrder.get(b) ?? 0);
        if (mode === 'date-desc') return (b.dataset.release ?? '').localeCompare(a.dataset.release ?? '') || (initialOrder.get(a) ?? 0) - (initialOrder.get(b) ?? 0);
        return (initialOrder.get(a) ?? 0) - (initialOrder.get(b) ?? 0);
      });
      items.forEach((item) => grid.appendChild(item));
    });
  });

  /* 비교 선택 독: 카드를 최대 2개까지 선택하고 같은 그룹 쌍으로 비교 페이지로 이동한다. */
  const dock = root.querySelector<HTMLElement>('#compare-dock');
  const dockCount = root.querySelector<HTMLElement>('#dock-count');
  const dockPair = root.querySelector<HTMLElement>('#dock-pair');
  const dockHint = root.querySelector<HTMLElement>('#dock-hint');
  const dockCompare = root.querySelector<HTMLAnchorElement>('#dock-compare');
  const dockReset = root.querySelector<HTMLButtonElement>('#dock-reset');
  const selectableCards: SelectableCard[] = [...root.querySelectorAll<HTMLAnchorElement>('a.home-link')].map((card) => {
    const id = card.dataset.id ?? '';
    const badge = card.querySelector<HTMLElement>('[data-badge]');
    return {
      card,
      id,
      group: card.dataset.group ?? '',
      name: card.querySelector('.home-link-name')?.firstChild?.textContent?.trim() ?? id,
      badge,
      selected: card.classList.contains('selected'),
      badgeText: badge?.textContent ?? '',
    };
  });
  const cardById = new Map<string, SelectableCard>();
  for (const entry of selectableCards) {
    if (entry.id) cardById.set(entry.id, entry);
  }
  const selectedIds: string[] = [];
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
      const nextBadge = selected ? (index === 0 ? '기기 A' : '기기 B') : '';
      if (entry.badge && entry.badgeText !== nextBadge) {
        entry.badgeText = nextBadge;
        entry.badge.textContent = nextBadge;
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
  };

  selectableCards.forEach((entry) => {
    entry.card.addEventListener('click', (event) => {
      event.preventDefault();
      if (!entry.id) return;
      const index = selectedIds.indexOf(entry.id);
      if (index !== -1) {
        selectedIds.splice(index, 1);
      } else {
        if (selectedIds.length >= 2) selectedIds.shift();
        selectedIds.push(entry.id);
      }
      renderDock();
    });
  });
  dockReset?.addEventListener('click', () => {
    selectedIds.length = 0;
    renderDock();
  });

  /* 초기 선택 적용(서버가 기본쌍 id를 내려준다). */
  (dock?.dataset.initialSelection ?? '')
    .split(',')
    .map((id) => id.trim())
    .filter((id) => cardById.has(id))
    .slice(0, 2)
    .forEach((id) => selectedIds.push(id));
  renderDock();
  if ((searchInput?.value ?? '').trim() !== '' || activeFilter !== 'all') {
    applySearch();
  }

  return {
    destroy: () => {
      clearPendingSearch();
    },
  };
}

if (typeof document !== 'undefined') {
  initHome(document);
}
