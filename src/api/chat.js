import { readResource, afterWrite } from './query.js'
import { endpoints } from './endpoints.js'
import api from './axios'

export const sendMessage = (content) => api.post(endpoints.chatMessage, { content }).then(afterWrite)
const pageSize = 40
export async function getChatHistory(signal, before) {
  const cursor = before ? '&before=' + encodeURIComponent(before) : ''
  const { data } = await readResource(endpoints.chatHistory + '?recent=' + (pageSize + 1) + cursor, signal)
  return { page: data.slice(-pageSize), hasMore: data.length > pageSize }
}
export const clearChatHistory = () => api.delete(endpoints.chatHistory).then(afterWrite)
