export function paginate(rows, requested, size) {
  if (!Number.isInteger(size) || size < 1) throw new RangeError('Invalid page size')
  const count = Math.max(1, Math.ceil(rows.length / size))
  const page = Math.min(count, Math.max(1, requested))
  const start = (page - 1) * size
  return { page, count, items: rows.slice(start, start + size) }
}
