import { retrieve, withSources } from './retrieval'
import { aiErrorMessage } from '../../api/aiErrorMessage'
import { useState, useEffect, useRef } from 'react'
import { sendMessage, getChatHistory, clearChatHistory } from '../../api/chat'

export function useChat(documents = []) {
  const [historyError, setHistoryError] = useState('')
  const [messages, setMessages] = useState([])
  const [input, setInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [historyLoaded, setHistoryLoaded] = useState(false)
  const [clearing, setClearing] = useState(false)
  const busy = loading || clearing || !historyLoaded
  const bottomRef = useRef()
  const messageSequence = useRef(0)
  const textareaRef = useRef()

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    getChatHistory(controller.signal)
      .then(({ data }) => { if (active) setMessages(data || []) })
      .catch(() => { if (active) setHistoryError('Unable to load chat history. Refresh to try again.') })
      .finally(() => { if (active) setHistoryLoaded(true) })
    return () => {
      active = false
      controller.abort()
    }
  }, [])

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' })
  }, [messages, loading])

  const handleSend = async (text) => {
    const content = text || input.trim()
    if (!content || busy) return
    const sources = retrieve(documents, content)
    const prompt = withSources(content, sources)
    if (prompt.length > 10000) {
      setHistoryError('Message plus excerpts exceeds 10,000 characters. Shorten it and retry.')
      return
    }
    setHistoryError('')
    setInput('')
    const tempId = 'local-' + (++messageSequence.current)

    setMessages((prev) => [...prev, { role: 'user', content, id: tempId }])
    setLoading(true)

    try {
      const res = await sendMessage(prompt)
      setMessages((prev) => [...prev, { ...res.data, sources }])
    } catch (err) {
      setMessages((prev) => [
        ...prev,
        { role: 'assistant', content: aiErrorMessage(err, 'Something went wrong. Try again.'), id: tempId + '-error', failed: true },
      ])
    } finally {
      setLoading(false)
      textareaRef.current?.focus()
    }
  }

  function retryLast() {
    if (busy || !messages.at(-1)?.failed) return
    const question = messages.at(-2)?.content
    if (!question) return
    setMessages(previous => previous.slice(0, -2))
    handleSend(question)
  }

  const handleClear = async () => {
    if (busy) return
    setClearing(true)
    try {
      await clearChatHistory()
      setHistoryError('')
      setMessages([])
    } catch {
      setHistoryError('Unable to clear chat history. Please try again.')
    } finally {
      setClearing(false)
    }
  }

  const handleKeyDown = (e) => {
    if (e.key === 'Enter' && !e.shiftKey && !e.nativeEvent.isComposing) {
      e.preventDefault()
      handleSend()
    }
  }

  return {
    messages, input, setInput, loading, busy, historyLoaded, historyError,
    bottomRef, textareaRef, handleSend, handleClear, handleKeyDown, retryLast,
    isEmpty: historyLoaded && !historyError && messages.length === 0,
  }
}
