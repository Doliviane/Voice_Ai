export function normalizeText(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .trim();
}

export function matchesQuery<T>(
  item: T,
  query: string,
  selectors: Array<(item: T) => string | number | undefined>,
) {
  const normalizedQuery = normalizeText(query);

  if (!normalizedQuery) {
    return true;
  }

  return selectors.some((selector) => {
    const value = selector(item);
    return value !== undefined && normalizeText(String(value)).includes(normalizedQuery);
  });
}

export function paginateItems<T>(items: T[], page: number, pageSize: number) {
  const totalItems = items.length;
  const totalPages = Math.max(1, Math.ceil(totalItems / pageSize));
  const currentPage = Math.min(Math.max(page, 1), totalPages);
  const startIndex = (currentPage - 1) * pageSize;

  return {
    currentPage,
    totalItems,
    totalPages,
    items: items.slice(startIndex, startIndex + pageSize),
  };
}
