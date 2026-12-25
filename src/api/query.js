import { QueryClient } from '@tanstack/react-query'
import api from './axios.js'

export const queries = new QueryClient({
  defaultOptions: {
    queries: { retry: false, refetchOnWindowFocus: false, staleTime: 30000, networkMode: 'always' },
  },
})

// Keep the existing Axios response contract for form and history consumers.
export function readResource(url, staleTime = 0) {
  return queries.fetchQuery({
    queryKey: [url], staleTime,
    queryFn: async ({ signal }) => ({ data: (await api.get(url, { signal })).data }),
  })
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
