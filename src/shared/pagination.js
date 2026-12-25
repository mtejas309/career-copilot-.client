export function paginate(rows, requested, size) {
  if (!Number.isInteger(size) || size < 1) throw new RangeError('Invalid page size')
  const count = Math.max(1, Math.ceil(rows.length / size))
  const page = Math.min(count, Math.max(1, requested))
  const start = (page - 1) * size
  return { page, count, items: rows.slice(start, start + size) }
}

// Fixed 80px admin rows, at most six visible rows and four overscan rows on each side.
export function rowWindow(offset, length) {
  const start = Math.max(0, Math.min(Math.floor(offset / 80) - 4, length - 14))
  const end = Math.min(length, start + 14)
  return { start, end, top: start * 80, bottom: (length - end) * 80 }
}
