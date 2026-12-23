import { FiChevronLeft, FiChevronRight } from 'react-icons/fi';

const PAGE_SIZES = [10, 20, 50];

// Returns page numbers with "..." gaps, e.g. [1, '...', 4, 5, 6, '...', 12]
const getPages = (current, total) => {
  if (total <= 7) return Array.from({ length: total }, (_, i) => i + 1);
  const pages = [1];
  const start = Math.max(2, current - 1);
  const end = Math.min(total - 1, current + 1);
  if (start > 2) pages.push('...');
  for (let i = start; i <= end; i += 1) pages.push(i);
  if (end < total - 1) pages.push('...');
  pages.push(total);
  return pages;
};

export default function Pagination({ meta, onPageChange, onLimitChange }) {
  if (!meta || meta.total === 0) return null;
  const { page, limit, total, totalPages } = meta;
  const from = (page - 1) * limit + 1;
  const to = Math.min(page * limit, total);

  return (
    <div className="pagination">
      <div className="pagination-controls">
        <span>
          Showing <strong>{from}</strong>-<strong>{to}</strong> of <strong>{total}</strong>
        </span>
        {onLimitChange && (
          <select value={limit} onChange={(e) => onLimitChange(Number(e.target.value))} aria-label="Rows per page">
            {PAGE_SIZES.map((size) => (
              <option key={size} value={size}>
                {size} / page
              </option>
            ))}
          </select>
        )}
      </div>

      <div className="pagination-controls">
        <button
          type="button"
          className="page-btn"
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
          aria-label="Previous page"
        >
          <FiChevronLeft />
        </button>
        {getPages(page, totalPages).map((p, idx) =>
          p === '...' ? (
            // eslint-disable-next-line react/no-array-index-key
            <span key={`gap-${idx}`}>...</span>
          ) : (
            <button
              type="button"
              key={p}
              className={`page-btn ${p === page ? 'active' : ''}`}
              onClick={() => onPageChange(p)}
            >
              {p}
            </button>
          )
        )}
        <button
          type="button"
          className="page-btn"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
          aria-label="Next page"
        >
          <FiChevronRight />
        </button>
      </div>
    </div>
  );
}
