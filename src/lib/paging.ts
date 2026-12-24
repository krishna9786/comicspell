/** How many articles every list shows at a time. */
export const PAGE_SIZE = 20;

/** The page number in an address. Anything that isn't one means the first page. */
export function readPage(value: string | null) {
  return value && /^[1-9]\d{0,5}$/.test(value) ? Number(value) : 1;
}

export const countPages = (total: number) => Math.max(1, Math.ceil(total / PAGE_SIZE));
