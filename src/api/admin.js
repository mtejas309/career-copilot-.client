import { readResource, afterWrite } from './query.js'
import { endpoints } from './endpoints.js'
import api from './axios.js'

export const adminStats = {
  queryKey: [endpoints.adminStats],
  queryFn: async ({ signal }) => (await api.get(endpoints.adminStats, { signal })).data,
}

export function adminUsers(page, limit) {
  const params = page ? { page, limit } : undefined
  return {
    queryKey: [endpoints.adminUsers, params],
    queryFn: async ({ signal }) => (await api.get(endpoints.adminUsers, { params, signal })).data,
  }
}

export const getUserDetail = (id) => readResource(`${endpoints.adminUsers}/${encodeURIComponent(id)}`)
export const deleteUser = (id) => api.delete(`${endpoints.adminUsers}/${encodeURIComponent(id)}`).then(afterWrite)
export const updateUserRole = (id, role) => api.patch(`${endpoints.adminUsers}/${encodeURIComponent(id)}/role`, { role }).then(afterWrite)
