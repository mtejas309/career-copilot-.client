import { useState } from 'react'

export default function TagInput({ label, tags, onChange, placeholder, suggestions = [], tone = 'violet' }) {
  const [draft, setDraft] = useState('')
  const available = suggestions.filter(value => !tags.includes(value)).slice(0, 8)
  const colors = tone === 'blue'
    ? 'border-blue-200 bg-blue-50 text-blue-700 dark:border-blue-700 dark:bg-blue-900/50 dark:text-blue-200'
    : 'border-violet-200 bg-violet-50 text-violet-700 dark:border-violet-700 dark:bg-violet-900/50 dark:text-violet-200'

  function add(value) {
    const tag = value.trim()
    if (tag && !tags.includes(tag)) onChange([...tags, tag])
    setDraft('')
  }

  function handleKeyDown(event) {
    if (event.nativeEvent.isComposing || !['Enter', ','].includes(event.key)) return
    event.preventDefault()
    add(draft)
  }

  return (
    <>
      {tags.length > 0 && (
        <div className="mb-4 flex flex-wrap gap-2">
          {tags.map(tag => (
            <span key={tag} className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs ${colors}`}>
              {tag}
              <button type="button" aria-label={'Remove ' + tag}
                onClick={() => onChange(tags.filter(value => value !== tag))}>&times;</button>
            </span>
          ))}
        </div>
      )}
      <input type="text" aria-label={label} placeholder={placeholder} className="field-input"
        value={draft} onChange={event => setDraft(event.target.value)} onKeyDown={handleKeyDown} />
      {available.length > 0 && (
        <div className="mt-3 flex flex-wrap gap-2">
          {available.map(value => (
            <button key={value} type="button" onClick={() => add(value)}
              className="rounded-full border border-gray-200 bg-gray-50 px-3 py-1.5 text-xs text-gray-600 hover:text-gray-900 dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400 dark:hover:text-white">
              + {value}
            </button>
          ))}
        </div>
      )}
    </>
  )
}
