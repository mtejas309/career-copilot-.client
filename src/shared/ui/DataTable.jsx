import { usePagination } from '../../hooks/usePagination'
import Button from './Button'
import { EmptyState } from './Feedback'

export default function DataTable({ label, headers, rows, renderRow, empty, pageSize = 20, pagination }) {
  const local = usePagination(rows, pageSize)
  const { items, page, count, setPage } = pagination ?? local

  return (
    <>
      {!items.length ? <EmptyState>{empty}</EmptyState> : <div className="overflow-x-auto">
        <table aria-label={label} className="w-full text-sm">
          <thead>
            <tr className="border-b border-gray-200 text-left dark:border-gray-800">
              {headers.map(title => (
                <th key={title} scope="col" className="px-6 py-3 font-medium text-gray-500 dark:text-gray-400">{title}</th>
              ))}
            </tr>
          </thead>
          <tbody>{items.map(renderRow)}</tbody>
        </table>
      </div>}
      {count > 1 && (
        <nav aria-label={label + ' pagination'} className="flex items-center justify-between gap-3 p-4 text-sm">
          <Button variant="secondary" disabled={page === 1} onClick={() => setPage(page - 1)}>Previous</Button>
          <span aria-live="polite">Page {page} of {count}</span>
          <Button variant="secondary" disabled={page === count} onClick={() => setPage(page + 1)}>Next</Button>
        </nav>
      )}
    </>
  )
}
