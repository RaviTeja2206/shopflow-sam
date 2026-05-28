import React from 'react';

/**
 * Smart pagination that shows a sliding window of pages around the current page.
 * e.g. on page 10 of 20: [← 8 9 [10] 11 12 →]
 */
const Pagination = ({ page, totalPages, hasNext, hasPrev, onPageChange }) => {
  if (totalPages <= 1) return null;

  // Build a window of up to 5 pages centred on current page
  const delta = 2;
  const start = Math.max(1, page - delta);
  const end   = Math.min(totalPages, page + delta);
  const pages = Array.from({ length: end - start + 1 }, (_, i) => start + i);

  return (
    <div className="pagination">
      {/* First page shortcut */}
      {start > 1 && (
        <>
          <button className="page-btn" onClick={() => onPageChange(1)}>1</button>
          {start > 2 && <span style={{ color: 'var(--gray-400)', padding: '0 4px' }}>…</span>}
        </>
      )}

      <button
        className="page-btn"
        onClick={() => onPageChange(page - 1)}
        disabled={!hasPrev}
        aria-label="Previous page"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round" width="14" height="14">
          <polyline points="15 18 9 12 15 6" />
        </svg>
      </button>

      {pages.map(pg => (
        <button
          key={pg}
          className={`page-btn ${page === pg ? 'active' : ''}`}
          onClick={() => onPageChange(pg)}
          aria-current={page === pg ? 'page' : undefined}
        >
          {pg}
        </button>
      ))}

      <button
        className="page-btn"
        onClick={() => onPageChange(page + 1)}
        disabled={!hasNext}
        aria-label="Next page"
      >
        <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"
          strokeLinecap="round" strokeLinejoin="round" width="14" height="14">
          <polyline points="9 18 15 12 9 6" />
        </svg>
      </button>

      {/* Last page shortcut */}
      {end < totalPages && (
        <>
          {end < totalPages - 1 && <span style={{ color: 'var(--gray-400)', padding: '0 4px' }}>…</span>}
          <button className="page-btn" onClick={() => onPageChange(totalPages)}>{totalPages}</button>
        </>
      )}
    </div>
  );
};

export default Pagination;
