import { useQuery } from '@tanstack/react-query'
import { aiErrorMessage } from '../api/aiErrorMessage'
import { apiMessage } from '../api/errors'

export function useAsync(resource) {
  const { data, isPending, error } = useQuery({
    queryKey: [resource.url],
    queryFn: async ({ signal }) => (await resource.fetch(signal)).data,
  })
  return { data, loading: isPending, error: error ? aiErrorMessage(error, apiMessage(error)) : '' }
}
