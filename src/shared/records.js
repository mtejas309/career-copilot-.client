export function readList(key) {
  try {
    const value = JSON.parse(localStorage.getItem(key) || '[]')
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

export function saveList(key, rows) {
  try {
    localStorage.setItem(key, JSON.stringify(rows))
    return true
  } catch {
    return false
  }
}
