// @vitest-environment jsdom
import { currentToken, changeSession } from '../../src/api/session'
import { afterEach, expect, it, vi } from 'vitest'
import { cleanup, render, screen, renderHook, act, fireEvent } from '@testing-library/react'
import { MemoryRouter, Route, Routes } from 'react-router-dom'
import MockAdapter from 'axios-mock-adapter'
import { AuthContext } from '../../src/context/authContextValue'
import ProtectedRoute from '../../src/features/auth/ProtectedRoute'
import AdminRoute from '../../src/features/admin/AdminRoute'
import { useMediaQuery } from '../../src/hooks/useMediaQuery'
import { safeLink } from '../../src/shared/safeLink'
import api from '../../src/api/axios'

afterEach(() => {
  cleanup()
  localStorage.clear()
  vi.unstubAllGlobals()
})

it('accepts web links and rejects active content and embedded credentials', () => {
  expect(safeLink('example.org/docs', true)).toBe('https://example.org/docs')
  expect(safeLink('https://example.org')).toBe('https://example.org/')
  for (const value of [
    'javascript:alert(1)',
    'data:text/html,hi',
    '//example.org',
    'https://user@example.org',
    {},
  ]) {
    expect(safeLink(value, true)).toBeUndefined()
  }
})

function guard(state) {
  render(
    <MemoryRouter initialEntries={['/dashboard/admin']}>
      <AuthContext.Provider value={state}>
        <Routes>
          <Route
            path="/dashboard/admin"
            element={
              <ProtectedRoute>
                <AdminRoute>Restricted</AdminRoute>
              </ProtectedRoute>
            }
          />
          <Route path="/dashboard" element="Home" />
          <Route path="/login" element="Login" />
        </Routes>
      </AuthContext.Provider>
    </MemoryRouter>,
  )
}

it.each([
  [null, 'Login'],
  [{ role: 'admin' }, 'Login'],
  [{ id: 1, role: 'user' }, 'Home'],
  [{ id: 1, role: 'admin' }, 'Restricted'],
])('gates admin routes for %j', (user, expected) => {
  guard({ user })
  expect(screen.getByText(expected)).toBeTruthy()
})

it('waits for session verification before displaying protected data', () => {
  guard({ loading: true, user: { id: 1, role: 'admin' } })
  expect(screen.getByRole('status')).toBeTruthy()
  expect(screen.queryByText('Restricted')).toBeNull()
})

it('offers retry on failure without showing cached data', () => {
  const retry = vi.fn()
  guard({ user: { id: 1, role: 'admin' }, error: 'Session unavailable', retry })
  expect(screen.getByRole('alert').textContent).toBe('Session unavailable')
  expect(screen.queryByText('Restricted')).toBeNull()
  fireEvent.click(screen.getByText('Retry session'))
  expect(retry).toHaveBeenCalledOnce()
})

it('updates media subscriptions and releases them on unmount', () => {
  const media = Object.assign(new EventTarget(), { matches: false })
  const remove = vi.spyOn(media, 'removeEventListener')
  vi.stubGlobal('matchMedia', () => media)
  const { result, unmount } = renderHook(() => useMediaQuery('(max-width: 600px)'))
  expect(result.current).toBe(false)
  act(() => {
    media.matches = true
    media.dispatchEvent(new Event('change'))
  })
  expect(result.current).toBe(true)
  unmount()
  expect(remove).toHaveBeenCalledOnce()
})

it('limits bearer headers to the API and ignores stale unauthorized responses', async () => {
  const mock = new MockAdapter(api)
  try {
    changeSession('first')
    mock.onGet('/auth/me').reply(200, {})
    mock.onPost('/auth/login').reply(401)
    await api.get('/auth/me')
    expect(mock.history.get[0].headers.Authorization).toBe('Bearer first')
    await expect(api.post('/auth/login')).rejects.toMatchObject({ response: { status: 401 } })
    expect(mock.history.post[0].headers.Authorization).toBeUndefined()
    mock.onGet('/auth/public-key?refresh=1').reply(200, {})
    await api.get('/auth/public-key?refresh=1')
    expect(mock.history.get[1].headers.Authorization).toBeUndefined()
    expect(currentToken()).toBe('first')
    await expect(api.get('https://example.invalid/test')).rejects.toThrow('Invalid API destination')
    await expect(api.get('/../other')).rejects.toThrow('Invalid API destination')
    expect(mock.history.get).toHaveLength(2)
    mock.onGet('/profile').reply(() => {
      changeSession('second')
      return [401]
    })
    await expect(api.get('/profile')).rejects.toMatchObject({ response: { status: 401 } })
    expect(currentToken()).toBe('second')
  } finally {
    mock.restore()
  }
})

it('shares one refresh across concurrent unauthorized calls and retries each once', async () => {
  const mock = new MockAdapter(api)
  try {
    changeSession('old')
    mock
      .onGet('/profile')
      .reply((config) => (config.headers.Authorization === 'Bearer new' ? [200, {}] : [401]))
    mock.onPost('/auth/refresh').reply(200, { token: 'new' })
    await Promise.all([api.get('/profile'), api.get('/profile')])
    expect(mock.history.post).toHaveLength(1)
    expect(mock.history.post[0].withCredentials).toBe(true)
    expect(mock.history.post[0].headers['X-Session']).toBe('1')
    expect(mock.history.get).toHaveLength(4)
    expect(localStorage.getItem('token')).toBeNull()
  } finally {
    changeSession(null)
    mock.restore()
  }
})
