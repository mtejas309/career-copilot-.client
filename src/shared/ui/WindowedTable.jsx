import { useEffect, useRef, useState } from 'react'
import { rowWindow } from '../pagination'

export default function WindowedTable({ rows, renderRow, headers, label }) {
  const [offset, setOffset] = useState(0)
  const frame = useRef(null)
  const view = useRef(null)
  useEffect(() => () => cancelAnimationFrame(frame.current), [])
  const { start, end, top, bottom } = rowWindow(offset, rows.length)
  function scroll() {
    cancelAnimationFrame(frame.current)
    frame.current = requestAnimationFrame(() => setOffset(view.current.scrollTop))
  }
  function spacer(height) {
    return height > 0 && <tr aria-hidden="true"><td colSpan={headers.length} style={{ height }} /></tr>
  }

  return (
    <div ref={view} role="region" aria-label={label + ' scroll view'} tabIndex={0} onScroll={scroll}
      className="max-h-[480px] overflow-auto [overflow-anchor:none]">
      <table aria-label={label} aria-rowcount={rows.length + 1}
        className="w-full whitespace-nowrap text-left text-sm [&_tbody_tr:not([aria-hidden])]:h-20">
        <thead className="sticky top-0 bg-white dark:bg-gray-900">
          <tr>{headers.map(title => <th key={title} scope="col" className="px-6 py-3">{title}</th>)}</tr>
        </thead>
        <tbody>
          {spacer(top)}
          {rows.slice(start, end).map((row, index) => renderRow(row, start + index))}
          {spacer(bottom)}
        </tbody>
      </table>
    </div>
  )
}
