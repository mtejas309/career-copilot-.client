import { test, expect } from '@playwright/test'

test.beforeEach(async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('cc-session', 'active'))
  const collections = { applications: [], plans: [], matches: [], interviews: [] }
  await page.route('http://localhost:5174/api/**', async (route) => {
    const req = route.request()
    const path = new URL(req.url()).pathname
    if (path === '/api/auth/refresh') return route.fulfill({ json: { token: 'career-session' } })
    const reply = (json) => route.fulfill({ json })
    if (path === '/api/auth/me') return reply({ id: 1, name: 'Tester', role: 'user' })
    if (!path.startsWith('/api/career/')) return reply([])
    expect(req.headers().authorization).toBe('Bearer career-session')
    const [, , , name] = path.split('/')
    const data = req.postDataJSON()
    if (name === 'analytics')
      return reply({
        stages: {},
        days: 1,
        goals: 2,
        completed: 1,
        interviews: 0,
        averageScore: null,
      })
    if (name === 'search')
      return reply({
        jobs: [
          {
            role: 'Engineer',
            location: 'India',
            company: 'Stripe',
            url: 'https://stripe.com/jobs/test',
          },
        ],
        unavailable: [],
      })
    const list = collections[name]
    if (req.method() === 'GET') return reply(list)
    if (req.method() === 'PATCH') {
      Object.assign(list[0], data)
      return reply(list[0])
    }
    if (req.method() === 'DELETE') {
      list.pop()
      return reply({ message: 'Deleted' })
    }
    const row = { ...data, id: 1, createdAt: new Date().toISOString(), stage: 'Saved' }
    if (name === 'matches')
      row.report = {
        score: 40,
        coverage: 50,
        checks: { skills: true },
        present: ['React'],
        missing: ['SQL'],
      }
    if (name === 'plans')
      Object.assign(row, {
        completed: [],
        plan: {
          date: data.day,
          focusGoal: 'Practice SQL',
          blocks: [{ topic: 'Joins', type: 'learn' }],
        },
      })
    list.push(row)
    return reply(row)
  })
})

test('search, track, change stage and compare a resume', async ({ page }) => {
  await page.goto('/dashboard/jobs')
  await page.getByLabel('Role or keywords').fill('Engineer')
  await page.getByText('Search openings').click()
  await page.getByText('Track opening').click()
  const stage = page.getByLabel('Stage for Engineer')
  await stage.selectOption('Interview')
  await expect(stage).toHaveValue('Interview')
  await page.getByLabel('Target role').fill('Engineer')
  await page.getByLabel('Resume text').fill('Skills React')
  await page.getByLabel('Job description').fill('React and SQL')
  await page.getByText('Compare and save').click()
  await expect(page.getByText(/Estimated 40/)).toBeVisible()
  await expect(page.getByText(/Skill gaps .*SQL/)).toBeVisible()
  await page.reload()
  await expect(stage).toHaveValue('Interview')
})

test('daily plan can be recalled with progress and reminder', async ({ page }) => {
  await page.goto('/dashboard/daily-plan')
  await page.getByRole('button', { name: /Generate today/ }).click()
  await page.getByLabel(/Optional dashboard/).fill('08:15')
  await page.getByText('Save reminder').click()
  await expect(page.getByText(/Reminder set for/)).toBeVisible()
  await page.getByLabel('Completed session 1').click()
  await expect(page.getByText('1 of 1 sessions completed')).toBeVisible()
  await page.reload()
  await expect(page.getByLabel('Completed session 1')).toBeChecked()
})
