import { readResource, afterWrite } from './query.js'
import { endpoints } from './endpoints.js'
import api from './axios'

export const uploadResume = (formData, onUploadProgress) =>
  api.post(endpoints.resumeUpload, formData, {
    onUploadProgress,
    headers: { 'Content-Type': 'multipart/form-data' },
  }).then(afterWrite)

export const getResumeAnalysis = signal => readResource(endpoints.resumeAnalysis, signal)

export const retryResumeAnalysis = () => api.post(endpoints.resumeRetry).then(afterWrite)
