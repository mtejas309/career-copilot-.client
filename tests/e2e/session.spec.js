import { generateKeyPairSync } from 'node:crypto'
import { test, expect } from '@playwright/test'

const { publicKey } = generateKeyPairSync('rsa', {
  modulusLength: 2048,
  publicKeyEncoding: { type: 'spki', format: 'pem' },
})
const user = { id: 1, name: 'Sample User', email: 'sample@example.invalid', role: 'user' }

test.beforeEach(async ({ page }) => {
  let active = false
  await page.route('http://localhost:5174/api/**', async (route) => {
    const request = route.request()
    const path = new URL(request.url()).pathname
    const reply = (json, status = 200) => route.fulfill({ json, status })
    if (path === '/api/auth/public-key')
      return reply({ publicKey, keyId: 'test', algorithm: 'RSA-OAEP-256' })
    if (path === '/api/auth/login' || path === '/api/auth/signup') {
      if (request.postData().includes(user.email) || request.headers().authorization)
        return reply({}, 400)
      active = true
      return reply({ user, token: 'test-session' })
    }
    if (path === '/api/auth/refresh') {
      expect(request.headers()['x-session']).toBe('1')
      return active ? reply({ token: 'test-session' }) : reply({}, 401)
    }
    if (path === '/api/auth/logout') {
      expect(request.headers()['x-session']).toBe('1')
      active = false
      return reply({})
    }
    if (request.headers().authorization !== 'Bearer test-session') return reply({}, 401)
    if (path === '/api/auth/me') return reply(user)
    if (path === '/api/chat/history')
      return reply([
        {
          id: 1,
          role: 'assistant',
          content:
            'Example response [Unsafe](javascript:alert) ![Tracker](https://example.invalid/tracker) <script>window.bad=true</script>',
        },
      ])
    if (path === '/api/agents/providers')
      return reply({ chatEnabled: false, embeddingsEnabled: false, providers: [] })
    if (path === '/api/documents' || path === '/api/career/plans' || path === '/api/resume/files')
      return reply([])
    if (path === '/api/resume/analysis' || path === '/api/roadmap')
      return route.fulfill({ status: 200, contentType: 'application/json', body: 'null' })
    return reply({}, 404)
  })
})

async function submit(page) {
  await page.locator('input[type=email]').fill(user.email)
  await page.locator('input[type=password]').fill('DemoOnly!234')
  await page.locator('button[type=submit]').click()
}

test('login restores protected chat, filters unsafe content and supports keyboard logout', async ({
  page,
}) => {
  await page.goto('/dashboard/chat')
  await expect(page).toHaveURL(/login$/)
  await submit(page)
  await expect(page).toHaveURL(/dashboard\/chat$/)
  await expect(page.getByText('Example response', { exact: false })).toBeVisible()
  await expect(page.getByRole('link', { name: 'Unsafe' })).toHaveCount(0)
  await expect(page.locator('img[alt=Tracker]')).toHaveCount(0)
  expect(await page.evaluate(() => window.bad)).toBeUndefined()
  await page.getByText('Ask your knowledge base').click()
  await expect(page.getByText(/Document answers require/)).toBeVisible()
  await expect(page.getByRole('button', { name: 'Ask documents' })).toBeDisabled()
  const logout = page.getByRole('button', { name: 'Log out', exact: true })
  await logout.click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await logout.press('Enter')
  await page.getByText('Yes, log me out').click()
  await expect(page).toHaveURL(/localhost:5174\/(?:login)?$/)
  expect(await page.evaluate(() => localStorage.getItem('token'))).toBeNull()
})

test('signup and mobile navigation restrict admin access', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/signup')
  await page.locator('input[name=name]').fill(user.name)
  await submit(page)
  await expect(page).toHaveURL(/dashboard$/)
  await page.goto('/dashboard/admin')
  await expect(page).toHaveURL(/dashboard$/)
  const menu = page.getByRole('button', { name: 'Open navigation' })
  await menu.press('Enter')
  await expect(page.getByRole('dialog')).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)
  await expect(menu).toBeFocused()
  expect(await page.locator('main').evaluate((el) => el.scrollWidth <= el.clientWidth)).toBe(true)
})

test('expired sessions clear credentials and redirect to login', async ({ page }) => {
  await page.goto('/')
  await page.evaluate(() => localStorage.setItem('cc-session', 'expired'))
  await page.goto('/dashboard')
  await expect(page).toHaveURL(/login$/)
  expect(await page.evaluate(() => localStorage.getItem('token'))).toBeNull()
})

test('server error details stay out of the login form', async ({ page }) => {
  await page.route('http://localhost:5174/api/auth/login', (route) =>
    route.fulfill({ status: 400, json: { error: 'internal diagnostic' } }),
  )
  await page.goto('/login')
  await submit(page)
  await expect(page.getByText('Please check your input and try again.')).toBeVisible()
  await expect(page.getByText('internal diagnostic')).toHaveCount(0)
})

test('new account sees upload and roadmap prompts, pending analysis remains distinct', async ({
  page,
}) => {
  await page.goto('/signup')
  await page.locator('input[name=name]').fill(user.name)
  await submit(page)
  await expect(page.getByText('Start with your resume')).toBeVisible()
  await page.getByRole('link', { name: 'Upload resume' }).click()
  await expect(page.getByText('Drop your resume here')).toBeVisible()
  await expect(page.getByText(/analysis is pending/)).toHaveCount(0)
  await page.goto('/dashboard/roadmap')
  await expect(page.getByText('No roadmap yet')).toBeVisible()
  await page.route('http://localhost:5174/api/resume/analysis', (route) =>
    route.fulfill({ json: { id: 1, analysisJson: null, aiUnavailable: true } }),
  )
  await page.goto('/dashboard/resume')
  await expect(page.getByText(/analysis is pending/)).toBeVisible()
  await page.route('http://localhost:5174/api/roadmap', (route) =>
    route.fulfill({ status: 503, json: { error: 'Unavailable' } }),
  )
  await page.goto('/dashboard')
  await expect(page.getByText(/Unable to load saved progress/)).toBeVisible()
})

test('download and remove a saved resume without exposing storage credentials', async ({
  page,
}) => {
  let files = [
    { id: 3, createdAt: new Date().toISOString(), original: { name: 'fixture.pdf', size: 10 } },
  ]
  await page.route('http://localhost:5174/api/resume/files**', (route) => {
    const req = route.request()
    expect(req.headers().authorization).toBe('Bearer test-session')
    if (req.url().endsWith('/download'))
      return route.fulfill({ contentType: 'application/octet-stream', body: 'test bytes' })
    if (req.method() === 'DELETE') {
      files = []
      return route.fulfill({ json: { message: 'Deleted' } })
    }
    return route.fulfill({ json: files })
  })
  await page.goto('/dashboard/resume')
  await submit(page)
  await page.getByText('Saved resumes (1)').click()
  const download = page.waitForEvent('download')
  await page.getByRole('button', { name: /Download original/ }).click()
  expect((await download).suggestedFilename()).toBe('fixture.pdf')
  page.once('dialog', (dialog) => dialog.accept())
  await page.getByRole('button', { name: 'Delete resume' }).click()
  await expect(page.getByText('Saved resumes (1)')).toHaveCount(0)
  await expect(page.getByText('Drop your resume here')).toBeVisible()
})

for (const view of ['/dashboard/chat', '/dashboard']) {
  test('long chats preserve reading position on ' + view, async ({ page }) => {
    const history = Array.from({ length: 83 }, (_, index) => ({
      id: index + 1,
      role: 'user',
      content: 'Turn number ' + (index + 1),
    }))
    await page.route('**/api/chat/history**', (route) => {
      const params = new URL(route.request().url()).searchParams
      expect(params.get('recent')).toBe('41')
      const end = Number(params.get('before')) || Infinity
      return route.fulfill({ json: history.filter((item) => item.id < end).slice(-41) })
    })
    await page.setViewportSize({ width: 1440, height: 900 })
    await page.goto(view)
    await submit(page)
    const log = page.getByRole('log')
    const older = page.getByRole('button', { name: 'Load older messages' })
    await expect(log.getByText(/^Turn number /)).toHaveCount(40)
    await expect(log.getByText('Turn number 83')).toBeInViewport()
    await older.click()
    await expect(log.getByText(/^Turn number /)).toHaveCount(80)
    await expect(log.getByText('Turn number 44', { exact: true })).toBeInViewport()
    await older.click()
    await expect(log.getByText(/^Turn number /)).toHaveCount(83)
    await expect(older).toHaveCount(0)
    await expect(log.getByText(/^Turn number /)).toHaveText(history.map((item) => item.content))
  })
}

test('Roleward branding and browser icons load on mobile', async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 812 })
  await page.goto('/')
  await expect(page).toHaveTitle('Roleward')
  await expect(page.getByText('From skills to your next role.')).toBeVisible()
  await expect(page.locator('link[rel="icon"][type="image/svg+xml"]')).toHaveAttribute(
    'href',
    '/roleward.svg',
  )
  for (const route of ['/login', '/signup']) {
    await page.goto(route)
    await expect(page.getByRole('link', { name: 'Roleward' })).toBeVisible()
    const mark = page.locator('img[src="/roleward.svg"]')
    await expect(mark).toBeVisible()
    expect(await mark.evaluate((img) => img.naturalWidth)).toBeGreaterThan(0)
  }
})
