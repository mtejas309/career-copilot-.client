import { useState } from 'react'
import { paginate } from '../shared/pagination'

export function usePagination(rows, size) {
  const [requested, setPage] = useState(1)
  return { ...paginate(rows, requested, size), setPage }
}
