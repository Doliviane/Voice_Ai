type PaginationProps = {
  currentPage: number;
  totalPages: number;
  totalItems: number;
  pageSize: number;
  onPageChange: (page: number) => void;
};

export default function Pagination({
  currentPage,
  totalPages,
  totalItems,
  pageSize,
  onPageChange,
}: PaginationProps) {
  const firstItem = totalItems === 0 ? 0 : (currentPage - 1) * pageSize + 1;
  const lastItem = Math.min(currentPage * pageSize, totalItems);

  return (
    <div className="flex flex-col gap-3 border-t border-slate-200 px-6 py-4 text-sm text-slate-600 sm:flex-row sm:items-center sm:justify-between">
      <p>
        {firstItem}-{lastItem} sur {totalItems}
      </p>

      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => onPageChange(currentPage - 1)}
          disabled={currentPage <= 1}
          className="h-9 rounded-md border border-slate-300 px-3 font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Page precedente"
        >
          ‹
        </button>
        <span className="min-w-24 text-center">
          Page {currentPage} / {totalPages}
        </span>
        <button
          type="button"
          onClick={() => onPageChange(currentPage + 1)}
          disabled={currentPage >= totalPages}
          className="h-9 rounded-md border border-slate-300 px-3 font-medium text-slate-700 disabled:cursor-not-allowed disabled:opacity-40"
          aria-label="Page suivante"
        >
          ›
        </button>
      </div>
    </div>
  );
}
