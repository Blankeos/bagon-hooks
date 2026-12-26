import { type Accessor, createMemo, createSignal, untrack } from 'solid-js';
import { clamp } from '../utils/clamp';
import { range } from '../utils/range/range';

export const DOTS = 'dots';

export interface PaginationParams {
  /** Page selected on initial render, defaults to 1 */
  initialPage?: number;

  /** Controlled active page number */
  page?: number;

  /** Total amount of pages */
  total: number;

  /** Siblings amount on left/right side of selected page, defaults to 1 */
  siblings?: number;

  /** Amount of elements visible on left/right edges, defaults to 1  */
  boundaries?: number;

  /** Callback fired after change of each page */
  onChange?: (page: number) => void;
}

export interface PaginationRange {
  range: Accessor<(number | 'dots')[]>;
  active: Accessor<number>;
  setPage: (pageNumber: number) => void;
  next: () => void;
  previous: () => void;
  first: () => void;
  last: () => void;
}

/**
 * Builds pagination controls and a page range with ellipsis ("dots").
 *
 * @param params - Pagination configuration.
 */
export function usePagination({
  total,
  siblings = 1,
  boundaries = 1,
  page,
  initialPage = 1,
  onChange,
}: PaginationParams): PaginationRange {
  const _total = Math.max(Math.trunc(total), 0);
  const [activePage, setActivePage] = createSignal(clamp(page ?? initialPage, 1, _total || 1));

  // `activePage()` only updates after the current tick, this one is always the latest
  let latestPage = untrack(activePage);

  const changePage = (pageNumber: number) => {
    latestPage = pageNumber;
    setActivePage(pageNumber);
    onChange?.(pageNumber);
  };

  const setPage = (pageNumber: number) => {
    if (pageNumber <= 0) {
      return;
    }

    if (pageNumber > _total) {
      changePage(_total);
      return;
    }

    changePage(pageNumber);
  };

  const next = () => setPage(latestPage + 1);
  const previous = () => setPage(latestPage - 1);
  const first = () => setPage(1);
  const last = () => setPage(_total);

  const paginationRange = createMemo((): (number | 'dots')[] => {
    const totalPageNumbers = siblings * 2 + 3 + boundaries * 2;

    if (totalPageNumbers >= _total) {
      return range(1, _total);
    }

    const leftSiblingIndex = Math.max(activePage() - siblings, boundaries);
    const rightSiblingIndex = Math.min(activePage() + siblings, _total - boundaries);

    const shouldShowLeftDots = leftSiblingIndex > boundaries + 2;
    const shouldShowRightDots = rightSiblingIndex < _total - (boundaries + 1);

    if (!shouldShowLeftDots && shouldShowRightDots) {
      const leftItemCount = siblings * 2 + boundaries + 2;
      return [...range(1, leftItemCount), DOTS, ...range(_total - (boundaries - 1), _total)];
    }

    if (shouldShowLeftDots && !shouldShowRightDots) {
      const rightItemCount = boundaries + 1 + 2 * siblings;
      return [...range(1, boundaries), DOTS, ...range(_total - rightItemCount, _total)];
    }

    return [
      ...range(1, boundaries),
      DOTS,
      ...range(leftSiblingIndex, rightSiblingIndex),
      DOTS,
      ...range(_total - boundaries + 1, _total),
    ];
  });

  return {
    range: paginationRange,
    active: () => (page ? clamp(page, 1, _total || 1) : activePage()),
    setPage,
    next,
    previous,
    first,
    last,
  };
}
