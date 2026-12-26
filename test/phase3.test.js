import test, { afterEach } from 'node:test'
import assert from 'node:assert/strict'
import api from '../src/api/axios.js'
import { afterWrite, queries, readResource } from '../src/api/query.js'
import { endpoints } from '../src/api/endpoints.js'
import { apiMessage } from '../src/api/errors.js'

afterEach(() => queries.clear())

test('concurrent reads share one request and fresh data survives navigation', async (t) => {
  const get = t.mock.method(api, 'get', async () => ({ data: { skills: ['React'] } }))
  const url = endpoints.profile
  const [one, two] = await Promise.all([readResource(url), readResource(url)])
  assert.deepEqual(one, two)
  await readResource(url)
  assert.equal(get.mock.callCount(), 1)
  queries.clear()
  await readResource(url)
  assert.equal(get.mock.callCount(), 2)
})

test('unmount only aborts the transport after the last reader leaves', async (t) => {
  let transport
  t.mock.method(
    api,
    'get',
    (_, { signal }) =>
      new Promise((resolve, reject) => {
        transport = signal
        signal.addEventListener('abort', () => reject(signal.reason))
      }),
  )
  const a = new AbortController()
  const b = new AbortController()
  const requests = [a, b].map((reader) => readResource(endpoints.chatHistory, reader.signal))
  a.abort()
  await Promise.resolve()
  assert.equal(transport.aborted, false)
  b.abort()
  const results = await Promise.allSettled(requests)
  assert.equal(transport.aborted, true)
  assert.ok(results.every((result) => result.status === 'rejected'))
})

test('profile writes invalidate advice and profile without evicting chat', async (t) => {
  const get = t.mock.method(api, 'get', async () => ({ data: [] }))
  const paths = [endpoints.profile, endpoints.agentsCareerPath, endpoints.chatHistory]
  for (const url of paths) await readResource(url)
  afterWrite({ config: { url: endpoints.profile } })
  for (const url of paths) await readResource(url)
  assert.equal(get.mock.callCount(), 5)
  assert.equal(get.mock.calls.filter((c) => c.arguments[0] === endpoints.chatHistory).length, 1)
})

test('network, timeout, permission and rate errors have distinct safe messages', () => {
  assert.match(apiMessage({ code: 'ERR_NETWORK' }), /connection/)
  assert.match(apiMessage({ code: 'ECONNABORTED' }), /timed out/)
  assert.match(apiMessage({ response: { status: 403 } }), /permission/)
  assert.match(apiMessage({ response: { status: 429 } }), /Too many/)
  assert.match(
    apiMessage({ response: { status: 429, data: { error: 'Daily AI limit reached' } } }),
    /midnight UTC/,
  )
  assert.equal(
    apiMessage({ response: { status: 500, data: 'internal' } }),
    'Service unavailable. Please try again later.',
  )
})
