import OlderMessages from './OlderMessages'
import { safeLink } from '../../shared/safeLink'
import KnowledgeBase from './KnowledgeBase'
import { memo, useState } from 'react'
import Documents from './Documents'
import { retrieve } from './retrieval'
import { useToast } from '../../hooks/useToast'
import { useChat } from './useChat'
import { useAuth } from '../../context/authContextValue'
import { m as motion, AnimatePresence } from 'framer-motion'
import ReactMarkdown from 'react-markdown'
import ProviderBadge from '../../shared/ui/ProviderBadge'

function Message({ msg }) {
  const notify = useToast()
  async function copy() {
    try {
      await navigator.clipboard.writeText(msg.content)
      notify('Response copied.')
    } catch {
      notify('Unable to copy. Select the text to copy it manually.', 'error')
    }
  }
  const isUser = msg.role === 'user'
  return (
    <motion.div
      initial={{ opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2 }}
      className={`flex ${isUser ? 'justify-end' : 'justify-start'} mb-4`}
    >
      {!isUser && (
        <div className="w-8 h-8 rounded-full bg-violet-700 flex items-center justify-center text-sm mr-3 shrink-0 mt-0.5">
          ⚡
        </div>
      )}
      <div className="flex flex-col items-start min-w-0 max-w-[82%] sm:max-w-[75%]">
        <div
          className={`px-4 py-3 rounded-2xl text-sm leading-relaxed w-full ${
            isUser
              ? 'bg-violet-600 text-white rounded-br-sm'
              : 'bg-gray-100 dark:bg-gray-800 text-gray-800 dark:text-gray-200 rounded-bl-sm'
          }`}
        >
          {isUser ? (
            msg.content
          ) : (
            <ReactMarkdown skipHtml disallowedElements={['img']}
              components={{
                p: ({ children }) => <p className="mb-2 last:mb-0">{children}</p>,
                strong: ({ children }) => <strong className="font-semibold">{children}</strong>,
                ul: ({ children }) => <ul className="list-disc list-inside space-y-1 mb-2">{children}</ul>,
                ol: ({ children }) => <ol className="list-decimal list-inside space-y-1 mb-2">{children}</ol>,
                li: ({ children }) => <li>{children}</li>,
                pre: ({ children }) => <pre className="my-2 overflow-x-auto rounded-lg bg-gray-900 p-3 text-gray-100">{children}</pre>,
                code: ({ children }) => <code className="font-mono text-xs">{children}</code>,
                a: ({ href, children }) => (
                  <a href={safeLink(href)} target="_blank" rel="noreferrer" className="underline underline-offset-2 hover:opacity-80">{children}</a>
                ),
              }}
            >
              {msg.content}
            </ReactMarkdown>
          )}
        </div>
        {!isUser && msg.sources?.length > 0 && (
          <details className="mt-2 text-xs">
            <summary className="cursor-pointer">Excerpts sent with this question</summary>
            {msg.sources.map((source, i) => <blockquote className="mt-2" key={i}>
              [{i + 1}] {source.source}, section {source.section}: {source.text}
            </blockquote>)}
          </details>
        )}
        {!isUser && !msg.failed && <button onClick={copy} className="mt-1 p-1 text-xs text-violet-700 dark:text-violet-300">Copy response</button>}
        {!isUser && msg.provider && <ProviderBadge provider={msg.provider} />}
      </div>
      {isUser && (
        <div className="w-8 h-8 rounded-full bg-gray-200 dark:bg-gray-700 flex items-center justify-center text-sm ml-3 shrink-0 mt-0.5">
          👤
        </div>
      )}
    </motion.div>
  )
}

const ChatMessage = memo(Message)

const STARTER_PROMPTS = [
  'What should I focus on this week?',
  'Review my roadmap progress',
  'What are my biggest skill gaps?',
  'Suggest resources for my goal',
]

export default function Chat() {
  const [docs, setDocs] = useState([])
  const [enabled, toggle] = useState(false)
  const { user } = useAuth()
  const {
    messages, input, setInput, loading, busy, historyLoaded, historyError,
    logRef, hasMore, paging, loadOlder, bottomRef, textareaRef, handleSend, handleClear, handleKeyDown, retryLast, isEmpty,
  } = useChat(enabled ? docs : [])

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="border-b border-gray-200 dark:border-gray-800 px-3 sm:px-3 py-4 sm:px-6 flex items-center justify-between bg-white dark:bg-gray-950 transition-colors duration-300">
        <div className="flex items-center gap-3">
          <div className="w-9 h-9 bg-violet-700 rounded-full flex items-center justify-center">
            <span>⚡</span>
          </div>
          <div>
            <p className="text-gray-900 dark:text-white font-semibold text-sm">AI Career Mentor</p>
            <p className="text-gray-500 dark:text-gray-400 text-xs flex items-center gap-1">
              Career guidance
            </p>
          </div>
        </div>
        {messages.length > 0 && (
          <button disabled={busy} onClick={handleClear} className="text-xs text-gray-400 hover:text-red-500 dark:hover:text-red-400 transition-colors">
            Clear chat
          </button>
        )}
      </div>

      <KnowledgeBase />
      <Documents docs={docs} setDocs={setDocs} enabled={enabled} toggle={toggle}
        preview={enabled ? retrieve(docs, input) : []} />
      {historyError && (
        <p role="alert" className="px-4 py-2 text-sm text-red-700 dark:text-red-300">{historyError}</p>
      )}

      {/* Messages */}
      <div ref={logRef} style={{ overflowAnchor: "none" }} role="log" aria-label="Conversation" className="min-h-0 flex-1 overflow-y-auto px-6 py-6">
        {hasMore && <OlderMessages busy={busy} paging={paging} loadOlder={loadOlder} />}
        {!historyLoaded && (
          <div className="flex justify-center">
            <div className="w-6 h-6 border-2 border-violet-500 border-t-transparent rounded-full animate-spin" />
          </div>
        )}

        {isEmpty && (
          <motion.div
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex flex-col items-center justify-center min-h-full text-center"
          >
            <div className="text-5xl mb-4">💬</div>
            <h2 className="text-gray-900 dark:text-white font-semibold text-xl mb-2">
              Hey {user?.name?.split(' ')[0] || 'there'}, I&apos;m your AI Career Mentor
            </h2>
            <p className="text-gray-500 dark:text-gray-400 text-sm max-w-sm mb-8">
              Ask about a skill, a roadmap goal or how to prepare for your next interview.
            </p>
            <div className="flex flex-wrap gap-2 justify-center">
              {STARTER_PROMPTS.map((p, i) => (
                <motion.button
                  key={p}
                  initial={{ opacity: 0, y: 8 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ delay: i * 0.07 }}
                  onClick={() => handleSend(p)}
                  className="bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-600 dark:text-gray-300 text-sm px-4 py-2 rounded-full border border-gray-200 dark:border-gray-700 transition-colors"
                >
                  {p}
                </motion.button>
              ))}
            </div>
          </motion.div>
        )}

        <AnimatePresence>
          {messages.map((msg, i) => (
            <ChatMessage key={msg.id ?? i} msg={msg} />
          ))}
        </AnimatePresence>

        {loading && (
          <div className="flex justify-start mb-4">
            <div className="w-8 h-8 rounded-full bg-violet-700 flex items-center justify-center text-sm mr-3 shrink-0">
              ⚡
            </div>
            <div className="bg-gray-100 dark:bg-gray-800 px-4 py-3 rounded-2xl rounded-bl-sm flex items-center gap-1">
              <span className="w-2 h-2 bg-gray-400 dark:bg-gray-500 rounded-full motion-safe:animate-bounce" style={{ animationDelay: '0ms' }} />
              <span className="w-2 h-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
              <span className="w-2 h-2 bg-gray-400 dark:bg-gray-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
            </div>
          </div>
        )}

        {messages.at(-1)?.failed && !input && (
          <button disabled={busy} onClick={retryLast} className="mb-3 rounded-lg border border-violet-400 px-3 py-2 text-sm text-violet-700 dark:text-violet-300">
            Retry last message
          </button>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input */}
      <div className="border-t border-gray-200 dark:border-gray-800 px-3 py-4 sm:px-6 bg-white dark:bg-gray-950 transition-colors duration-300">
        <div className="flex items-end gap-3 max-w-4xl mx-auto">
          <textarea maxLength={10000} aria-label="Message your career mentor"
            ref={textareaRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={handleKeyDown}
            placeholder="Ask your career mentor anything…"
            rows={1}
            className="min-w-0 flex-1 bg-gray-50 dark:bg-gray-800 border border-gray-200 dark:border-gray-700 text-gray-900 dark:text-white placeholder-gray-400 dark:placeholder-gray-500 rounded-xl px-4 py-3 text-sm resize-none focus:outline-none focus:border-violet-500 transition-colors"
            style={{ maxHeight: '120px' }}
          />
          <button
            aria-label="Send message"
            onClick={() => handleSend()}
            disabled={!input.trim() || busy}
            className="bg-violet-600 hover:bg-violet-500 disabled:opacity-40 disabled:cursor-not-allowed text-white px-4 py-3 rounded-xl transition-colors shrink-0"
          >
            <span className="text-lg">→</span>
          </button>
        </div>
        <p className="text-gray-500 dark:text-gray-400 text-xs text-center mt-2">Press Enter to send · Shift+Enter for new line</p>
      </div>
    </div>
  )
}
