/** One page of a list from the API. */
export interface Page<T> {
  items: T[];
  /** On all pages. */
  total: number;
  page: number;
  pageSize: number;
}

// The same limit as the API.
const MAX_PAGE = 10_000;

/** Reads a page number from the address. Anything invalid means the first page. */
export function toPageNumber(value: string | null): number {
  const page = Number(value);
  return Number.isInteger(page) && page >= 1 && page <= MAX_PAGE ? page : 1;
}
