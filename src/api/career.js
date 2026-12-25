import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import api from './axios'

const root = '/career/'
export function useCareer(name) {
  return useQuery({
    queryKey: [root + name],
    staleTime: 0,
    queryFn: async ({ signal }) => (await api.get(root + name, { signal })).data,
  })
}

export function useCareerWrite(name) {
  const cache = useQueryClient()
  return useMutation({
    mutationFn: async ({ method = 'post', id, data }) =>
      (await api.request({ method, url: root + name + (id ? '/' + id : ''), data })).data,
    onSuccess: () =>
      name !== 'search' &&
      cache.invalidateQueries({
        predicate: ({ queryKey: [key] }) => key === root + name || key === root + 'analytics',
      }),
  })
}
