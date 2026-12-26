import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('cc-session', 'active'))
  await page.route('http://localhost:5174/api/**', (route) => {
    const path = new URL(route.request().url()).pathname
    if (path === '/api/auth/refresh') return route.fulfill({ json: { token: 'workflow-session' } })
    const json =
      path === '/api/auth/me'
        ? { id: 1, name: 'Test User', role: 'user' }
        : path === '/api/agents/providers'
          ? { chatEnabled: true, embeddingsEnabled: true, providers: [] }
          : []
    return route.fulfill({ json })
  })
})

test('workflow history, retry, progress and a linked follow-up', async ({ page }) => {
  let row = {
    id: 7,
    plan: ['readiness', 'skills', 'daily'],
    status: 'failed',
    attempt: 1,
    updatedAt: new Date().toISOString(),
    request: { task: 'study', message: 'Study SQL' },
    steps: [{ step: 'readiness', durationMs: 40, error: 'agent_failed' }],
  }
  let reads = 0
  let body
  await page.route('http://localhost:5174/api/agents/runs**', async (route) => {
    const req = route.request()
    expect(req.headers().authorization).toBe('Bearer workflow-session')
    if (req.url().endsWith('/retry')) {
      row = { ...row, status: 'running', attempt: 2 }
      return route.fulfill({ json: row, status: 202 })
    }
    if (req.method() === 'POST') {
      body = req.postDataJSON()
      return route.fulfill({
        json: { ...row, id: 8, request: body, status: 'running', steps: [] },
        status: 202,
      })
    }
    if (req.url().endsWith('/runs')) return route.fulfill({ json: [row] })
    if (row.status === 'running' && ++reads === 2)
      row = {
        ...row,
        status: 'completed',
        steps: row.plan.map((step) => ({
          step,
          durationMs: 20,
          provider: 'fixture',
          output: { topic: step === 'daily' ? 'Practice joins' : 'SQL' },
        })),
      }
    return route.fulfill({
      json: req.url().endsWith('/8') ? { ...row, id: 8, request: body } : row,
    })
  })
  await page.goto('/dashboard/workflows')
  await page.getByRole('button', { name: /Daily study plan #7/ }).click()
  await page.getByRole('button', { name: 'Retry workflow' }).click()
  await expect(page.getByText(/Checking progress/)).toBeVisible()
  await expect(page.getByText('Practice joins')).toBeVisible({ timeout: 9000 })
  await page.getByText('Ask a follow-up').click()
  await page.getByRole('textbox').fill('Make it shorter')
  await page.getByLabel('Use indexed documents').check()
  await page.getByRole('button', { name: 'Start workflow' }).click()
  await expect(page).toHaveURL(/run=8/)
  expect(body).toEqual({
    parentId: 7,
    task: 'study',
    message: 'Make it shorter',
    useDocuments: true,
  })
})

test('document details and filtered passage search without chat', async ({ page }) => {
  const doc = {
    id: 2,
    name: 'Notes.txt',
    kind: 'txt',
    revision: 3,
    status: 'ready',
    createdAt: new Date().toISOString(),
    _count: { chunks: 4 },
  }
  await page.route('http://localhost:5174/api/agents/providers', (r) =>
    r.fulfill({ json: { providers: [], chatEnabled: false, embeddingsEnabled: true } }),
  )
  await page.route('http://localhost:5174/api/documents**', (r) => {
    if (r.request().url().endsWith('/search')) {
      expect(r.request().postDataJSON()).toEqual({
        query: 'SQL',
        documentId: 2,
        hybrid: true,
        topK: 5,
      })
      return r.fulfill({
        json: [{ ...doc, documentId: 2, position: 1, content: 'Practice SQL joins' }],
      })
    }
    return r.fulfill({ json: r.request().url().endsWith('/2') ? doc : [doc] })
  })
  await page.goto('/dashboard/chat')
  await page.getByText('Ask your knowledge base').click()
  await page.getByText('Document details').click()
  await expect(page.getByText(/4 passages/)).toBeVisible()
  await page.getByLabel('Document question').fill('SQL')
  await page.getByLabel('Search within').selectOption('2')
  await page.getByLabel('Include keyword ranking').check()
  await expect(page.getByRole('button', { name: 'Ask documents' })).toBeDisabled()
  await page.getByRole('button', { name: 'Search passages' }).click()
  await expect(page.getByText('Practice SQL joins')).toBeVisible()
})
