import test from 'node:test'
import assert from 'node:assert/strict'
import api from '../src/api/axios.js'
import { adminUsers } from '../src/api/admin.js'

test('admin pages and full search use separate cache entries and forward cancellation', async t => {
  const signal = new AbortController().signal
  const get = t.mock.method(api, 'get', async () => ({ data: [{ id: 21 }] }))
  const page = adminUsers(2, 20)
  const all = adminUsers(null, 20)
  assert.notDeepEqual(page.queryKey, adminUsers(1, 20).queryKey)
  assert.notDeepEqual(page.queryKey, all.queryKey)
  assert.deepEqual(await page.queryFn({ signal }), [{ id: 21 }])
  await all.queryFn({ signal })
  assert.deepEqual(get.mock.calls.map(call => call.arguments), [
    ['/admin/users', { params: { page: 2, limit: 20 }, signal }],
    ['/admin/users', { params: undefined, signal }],
  ])
})
