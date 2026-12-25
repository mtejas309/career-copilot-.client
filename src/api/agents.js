import { endpoints } from './endpoints.js'
import api from './axios'

function agent(url) {
  return { url, fetch: signal => api.get(url, { signal }) }
}

export const getJobReadiness = agent(endpoints.agentsJobReadiness)
export const getDailyPlan = agent(endpoints.agentsDailyPlan)
export const getCareerPath = agent(endpoints.agentsCareerPath)
export const startInterview = () => api.post(endpoints.agentsInterviewStart)
export const evaluateAnswer = (data) => api.post(endpoints.agentsInterviewEvaluate, data)
export const getInterviewSummary = (data) => api.post(endpoints.agentsInterviewSummary, data)
