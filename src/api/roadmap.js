import { readResource, afterWrite } from './query.js'
import { endpoints } from './endpoints.js'
import api from './axios'

export const generateRoadmap = () => api.post(endpoints.roadmapGenerate).then(afterWrite)
export const getRoadmap = signal => readResource(endpoints.roadmap, signal)
export const updateGoalStatus = (goalId, completed) => api.patch(`${endpoints.roadmap}/goals/${encodeURIComponent(goalId)}`, { completed }).then(afterWrite)
