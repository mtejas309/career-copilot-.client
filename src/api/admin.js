import { readResource, afterWrite } from './query.js'
import { endpoints } from './endpoints.js'
import api from './axios'

export const getStats = () => readResource(endpoints.adminStats)
export const getUsers = () => readResource(endpoints.adminUsers)
export const getUserDetail = (id) => readResource(`${endpoints.adminUsers}/${encodeURIComponent(id)}`)
export const deleteUser = (id) => api.delete(`${endpoints.adminUsers}/${encodeURIComponent(id)}`).then(afterWrite)
export const updateUserRole = (id, role) => api.patch(`${endpoints.adminUsers}/${encodeURIComponent(id)}/role`, { role }).then(afterWrite)
