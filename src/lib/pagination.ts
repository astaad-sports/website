// Pages of a long list: which page the URL asks for, which rows that is, and
// which page numbers to offer. No React, so queries, pages and tests share it.

export interface PageInfo {
  /** The page shown, from 1. */
  page: number;
  /** How many pages there are; 1 for an empty list. */
  pages: number;
  size: number;
  total: number;
  /** The first and last rows shown, counted from 1; both 0 for an empty list. */
  from: number;
  to: number;
}

/** The page in `?page=`, or 1 for anything that is not a page number. */
export function parsePage(value: unknown): number {
  if (typeof value !== "string" || !/^\d{1,6}$/.test(value)) return 1;
  return Math.max(1, Number(value));
}

/** The page of a list of `total` rows; one past the end becomes the last page. */
export function pageInfo(total: number, requested: number, size: number): PageInfo {
  const pages = Math.max(1, Math.ceil(total / size));
  const page = Math.min(Math.max(1, requested), pages);
  const from = total === 0 ? 0 : (page - 1) * size + 1;
  return { page, pages, size, total, from, to: Math.min(page * size, total) };
}

/**
 * The page numbers to link: the first, the last, and the ones around this
 * page, with "gap" where some are left out. A gap never hides just one page.
 */
export function pageNumbers(page: number, pages: number): (number | "gap")[] {
  const shown = new Set([1, pages, page - 1, page, page + 1]);
  // Near an end the row keeps its length, so the buttons don't move about.
  if (page <= 3) [2, 3, 4].forEach((n) => shown.add(n));
  if (page >= pages - 2) [pages - 1, pages - 2, pages - 3].forEach((n) => shown.add(n));
  const numbers = [...shown].filter((n) => n >= 1 && n <= pages).sort((a, b) => a - b);
  return numbers.flatMap((n, index) => {
    const skipped = n - (numbers[index - 1] ?? 0) - 1;
    if (skipped === 1) return [n - 1, n];
    return skipped > 1 ? ["gap" as const, n] : [n];
  });
}
