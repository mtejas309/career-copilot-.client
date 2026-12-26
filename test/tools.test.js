import test from 'node:test'
import assert from 'node:assert/strict'
import { retrieve, withSources } from '../src/features/chat/retrieval.js'
import { matchSkills } from '../src/features/jobs/skills.js'

test('retrieval includes only matched text and preserves section numbers', () => {
  const docs = [{ name: 'notes', parts: ['unrelated', 'React hooks'] }]
  const hits = retrieve(docs, 'Explain React')
  assert.equal(hits[0].section, 2)
  assert.ok(!withSources('Explain React', hits).includes('unrelated'))
  assert.equal(withSources('Hi', []), 'Hi')
})

test('phrase matching separates Java from JavaScript and keeps punctuation', () => {
  assert.deepEqual(matchSkills('JavaScript, C++ and Node.js', 'Java,C++,Node.js,C++'),
    { present: ['c++', 'node.js'], missing: ['java'] })
})
