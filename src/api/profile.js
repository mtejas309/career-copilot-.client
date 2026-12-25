import { readResource, afterWrite } from './query.js'
import { endpoints } from './endpoints.js'
import api from './axios'

export const getProfile = () => readResource(endpoints.profile)
export const updateProfile = (data) => api.put(endpoints.profile, data).then(afterWrite)
