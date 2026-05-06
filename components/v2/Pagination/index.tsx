import * as React from 'react';

export interface PaginationProps {
  currentPage: number;
  pages: number;
  onClick?: (page: number) => void;
}

export default function Pagination(props: PaginationProps) {
  const { currentPage, pages, onClick } = props;

  // ✅ Validate pages (prevents crash)
  const totalPages =
    Number.isFinite(pages) && pages > 0 ? Math.floor(pages) : 0;

  return (
    <div className='join'>
      {Array.from({ length: totalPages }).map((_, idx) => {
        const pageNumber = idx + 1;

        return (
          <button
            key={pageNumber}
            className={`join-item btn btn-sm ${
              pageNumber === currentPage ? 'btn-primary' : ''
            }`}
            onClick={() => {
              if (onClick) onClick(pageNumber);
            }}
          >
            {pageNumber}
          </button>
        );
      })}
    </div>
  );
}