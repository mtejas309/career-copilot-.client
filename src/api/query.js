import { queries } from './queryClient.js'
import api from './axios.js'

export { queries }

// Scope each group of readers to its actual query, including across session changes.
const readers = new WeakMap()

export async function readResource(url, owner) {
  owner?.throwIfAborted()
  const queryKey = [url]
  const pending = queries.fetchQuery({
    queryKey,
    queryFn: async ({ signal }) => ({ data: (await api.get(url, { signal })).data }),
  })
  const query = queries.getQueryCache().find({ queryKey, exact: true })
  const group = readers.get(query) ?? new Set()
  readers.set(query, group)
  const reader = Symbol()
  group.add(reader)

  function release() {
    group.delete(reader)
    // Strict Mode can immediately remount a consumer of the same in-flight read.
    queueMicrotask(() => {
      if (!group.size && query.getObserversCount() === 0 && query.state.fetchStatus === 'fetching') {
        queries.cancelQueries({ predicate: candidate => candidate === query })
      }
    })
  }

  owner?.addEventListener('abort', release, { once: true })
  try {
    const result = await pending
    owner?.throwIfAborted()
    return result
  } finally {
    owner?.removeEventListener('abort', release)
    group.delete(reader)
  }
}

export function afterWrite(response) {
  const url = response.config.url
  const affectsAdvice = /^\/(profile|resume|roadmap)/.test(url)
  queries.invalidateQueries({
    predicate: ({ queryKey: [key] }) => key.split('/')[1] === url.split('/')[1] ||
      (affectsAdvice && key.startsWith('/agents/')),
  })
  return response
}
