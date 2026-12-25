import { readResource, afterWrite } from './query.js'
import { endpoints } from './endpoints.js'
import api from './axios'

export const sendMessage = (content) => api.post(endpoints.chatMessage, { content }).then(afterWrite)
export const getChatHistory = signal => readResource(endpoints.chatHistory, signal)
export const clearChatHistory = () => api.delete(endpoints.chatHistory).then(afterWrite)
