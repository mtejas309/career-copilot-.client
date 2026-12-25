import test from 'node:test'
import assert from 'node:assert/strict'
import { goalProgress, nextStep } from '../src/features/dashboard/progress.js'

test('onboarding distinguishes missing, pending and analyzed resumes', () => {
  assert.equal(nextStep(null, null)[3], 'Upload resume')
  assert.equal(nextStep(null, { analysisJson: null })[3], 'Review resume')
  assert.equal(nextStep(null, { analysisJson: { skills: [] } })[3], 'Create roadmap')
  assert.equal(goalProgress({ weeks: [] }).percent, 0)
})

test('progress counts individual goals across weeks and suggests the first unfinished goal', () => {
  const next = { title: 'Practice', completed: false }
  const plan = { weeks: [
    { goals: [{ completed: true }] },
    { goals: [next, { completed: false }] },
  ] }
  assert.deepEqual(goalProgress(plan), { total: 3, done: 1, next, percent: 33 })
  assert.equal(nextStep(plan, null)[1], 'Practice')
})

test('a complete roadmap leads to interview practice', () => {
  const plan = { weeks: [{ goals: [{ completed: true }] }] }
  assert.equal(goalProgress(plan).percent, 100)
  assert.equal(nextStep(plan, null)[2], 'interview')
})
