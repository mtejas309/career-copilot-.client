import { useState } from 'react'
import { ErrorState } from '../../shared/ui/Feedback'

export default function Documents({ docs, setDocs, enabled, toggle, preview }) {
  const [status, setStatus] = useState('')
  const [error, setError] = useState('')
  async function add(event) {
    const file = event.target.files[0]
    event.target.value = ''
    if (!file) return
    setError('')
    if (!/\.(txt|md)$/i.test(file.name) || file.size > 512000) {
      setError('Choose a text or Markdown file up to 500 KB.')
      return
    }
    setStatus('Reading document...')
    try {
      const text = (await file.text()).trim()
      if (!text) throw Error()
      const parts = text.match(/[\s\S]{1,900}/gu)
      setDocs(list => [...list, { id: crypto.randomUUID(), name: file.name, parts }])
    } catch {
      setError('Unable to read this file. Choose a non-empty text document.')
    } finally {
      setStatus('')
    }
  }
  return (
    <details className="surface mx-3 max-h-[35dvh] shrink-0 overflow-auto p-3 text-sm">
      <summary className="cursor-pointer font-medium">Local reference documents ({docs.length})</summary>
      <p className="my-2">Up to five TXT or MD files stay in memory until you leave Chat. If enabled, each question sends up to three keyword matches and file names to the AI provider through this app. They stay in chat history until cleared. Use trusted, non-sensitive text.</p>
      <input aria-label="Add reference document" className="max-w-full" type="file" accept=".txt,.md"
        disabled={Boolean(status) || docs.length >= 5} onChange={add} />
      <div role="status">{status}</div>
      {error && <ErrorState>{error}</ErrorState>}
      {docs.map(doc => <div key={doc.id} className="my-2 flex justify-between gap-2">
        {doc.name} - Ready - {doc.parts.length} sections
        <button type="button" className="underline" onClick={() => {
          setDocs(docs.filter(item => item.id !== doc.id))
          toggle(false)
        }}>Remove</button>
      </div>)}
      {docs.length > 0 && <label><input type="checkbox" checked={enabled} onChange={e => toggle(e.target.checked)} /> Include matching excerpts when sending</label>}
      {enabled && <p>{preview.length ? preview.map(item => item.source + ' section ' + item.section).join(', ') : 'No matches yet. Only the question will be sent.'}</p>}
    </details>
  )
}
