import test from 'node:test'
import assert from 'node:assert/strict'
import { filterUsers } from '../src/features/admin/filterUsers.js'
import { paginate, rowWindow } from '../src/shared/pagination.js'

const rows = [
  { name: 'Alice Kim', email: 'first@example.invalid', role: 'admin' },
  { name: null, email: 'second@example.invalid', role: 'user' },
  { name: 'Rob', email: 'third@example.invalid', role: 'user' },
]

test('search matches name, email or role without modifying the source', () => {
  assert.deepEqual(filterUsers(rows, ' KIM  '), [rows[0]])
  assert.deepEqual(filterUsers(rows, 'SECOND@'), [rows[1]])
  assert.deepEqual(filterUsers(rows, 'User'), rows.slice(1))
  assert.equal(filterUsers(rows, ' '), rows)
  assert.deepEqual(filterUsers(rows, 'absent'), [])
})

test('pagination handles partial pages and empty tables', () => {
  assert.deepEqual(paginate(rows, 2, 2), { page: 2, count: 2, items: [rows[2]] })
  assert.deepEqual(paginate([], 2, 2), { page: 1, count: 1, items: [] })
  assert.throws(() => paginate(rows, 1, 0), RangeError)
})

test('the page clamps to the remaining rows after deletion', () => {
  const result = paginate(rows.slice(0, 2), 2, 2)
  assert.equal(result.page, 1)
  assert.deepEqual(result.items, rows.slice(0, 2))
})

test('a 10,000 row input returns only the requested slice', () => {
  const all = Array.from({ length: 10000 }, (_, i) => i)
  assert.deepEqual(paginate(all, 500, 20).items, all.slice(-20))
})

test('virtual rows cover the beginning, middle and end without changing scroll height', () => {
  for (const offset of [0, 200000, 799600]) {
    const { start, end, top, bottom } = rowWindow(offset, 10000)
    assert.equal(end - start, 14)
    assert.equal(top + (end - start) * 80 + bottom, 800000)
    assert.ok(top <= offset && end * 80 > offset)
  }
})
