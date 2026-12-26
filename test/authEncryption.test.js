import test from 'node:test'
import assert from 'node:assert/strict'
import { Buffer } from 'node:buffer'
import { createAuthService } from '../src/api/auth.js'
import { AuthProtectionError } from '../src/api/authEncryption.js'

const { subtle } = crypto
const fields = { email: 'local@example.invalid', password: crypto.randomUUID() }
const decode = value => Buffer.from(value, 'base64')

async function fixture(keyId) {
  const pair = await subtle.generateKey({
    name: 'RSA-OAEP', modulusLength: 2048, publicExponent: new Uint8Array([1, 0, 1]), hash: 'SHA-256',
  }, true, ['wrapKey', 'unwrapKey'])
  const der = await subtle.exportKey('spki', pair.publicKey)
  const publicKey = `-----BEGIN PUBLIC KEY-----\n${Buffer.from(der).toString('base64')}\n-----END PUBLIC KEY-----`
  return { privateKey: pair.privateKey, data: { keyId, publicKey, algorithm: 'RSA-OAEP-256' } }
}

const first = await fixture('test-1')
const second = await fixture('test-2')

async function read(body, privateKey) {
  const key = await subtle.unwrapKey('raw', decode(body.encryptedKey), privateKey, 'RSA-OAEP',
    'AES-GCM', false, ['decrypt'])
  assert.equal(key.algorithm.length, 256)
  const bytes = await subtle.decrypt({ name: 'AES-GCM', iv: decode(body.iv), tagLength: 128 },
    key, decode(body.encryptedData))
  return JSON.parse(new TextDecoder().decode(bytes))
}

function client(get) {
  const posts = []
  return { posts, get, post(path, body) { posts.push({ path, body }); return body } }
}

test('login and signup round trip with fresh keys, IVs, IDs and rotated RSA keys', async () => {
  const keys = [first, first, second]
  const api = client(path => {
    assert.equal(path, '/auth/public-key')
    return keys.shift()
  })
  const auth = createAuthService(api, 'true')
  const signup = { ...fields, name: 'Zo\u00eb' }
  const start = Date.now()
  const a = await auth.login(fields)
  const b = await auth.login(fields)
  const c = await auth.signup(signup)
  assert.deepEqual(api.posts.map(p => p.path), ['/auth/login', '/auth/login', '/auth/signup'])
  assert.notEqual(a.encryptedData, b.encryptedData)
  assert.notEqual(a.iv, b.iv)
  const ids = new Set()
  for (const [body, pair, expected] of [[a, first, fields], [b, first, fields], [c, second, signup]]) {
    assert.deepEqual(Object.keys(body).sort(), ['encryptedData', 'encryptedKey', 'iv', 'keyId'])
    assert.equal(body.keyId, pair.data.keyId)
    assert.equal(decode(body.iv).length, 12)
    assert.ok(!JSON.stringify(body).includes(fields.password))
    const { timestamp, requestId, ...plain } = await read(body, pair.privateKey)
    assert.ok(timestamp >= start && timestamp <= Date.now())
    assert.match(requestId, /^[a-f0-9-]{36}$/)
    ids.add(requestId)
    assert.deepEqual(plain, expected)
  }
  assert.equal(ids.size, 3)
  await assert.rejects(read({ ...a, encryptedKey: b.encryptedKey }, first.privateKey))
})

test('disabled mode skips key retrieval and preserves both existing requests', async () => {
  const api = client(() => assert.fail())
  const auth = createAuthService(api, 'false')
  await auth.login(fields)
  await auth.signup(fields)
  assert.deepEqual(api.posts.map(p => p.body), [fields, fields])
})

for (const [label, get] of [
  ['offline', () => { throw Error() }],
  ['invalid key', () => ({ data: { ...first.data, publicKey: 'invalid' } })],
  ['wrong algorithm', () => ({ data: { ...first.data, algorithm: 'unsupported' } })],
  ['missing ID', () => ({ data: { ...first.data, keyId: '' } })],
]) {
  test(label + ' prevents credential submission', async () => {
    const api = client(get)
    await assert.rejects(createAuthService(api, 'true').login(fields), AuthProtectionError)
    assert.equal(api.posts.length, 0)
  })
}

test('encryption failure and malformed flags cannot downgrade', async t => {
  const api = client(() => first)
  const spy = t.mock.method(subtle, 'encrypt', async () => { throw Error() })
  for (const flag of ['true', 'typo']) {
    await assert.rejects(createAuthService(api, flag).signup(fields), AuthProtectionError)
  }
  assert.equal(spy.mock.callCount(), 1)
  assert.equal(api.posts.length, 0)
})
