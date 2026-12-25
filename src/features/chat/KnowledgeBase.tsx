import type {
  KnowledgeDocument,
  DocumentAnswer,
  ProviderStatus,
  DocumentChange,
} from '../../api/knowledge'
import { useState } from 'react'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import api from '../../api/axios'
import { aiErrorMessage } from '../../api/aiErrorMessage'

const key = ['/documents']

export default function KnowledgeBase() {
  const [open, setOpen] = useState(false)
  const cache = useQueryClient()
  const docs = useQuery({
    queryKey: key,
    enabled: open,
    queryFn: async ({ signal }) =>
      (await api.get<KnowledgeDocument[]>('/documents', { signal })).data,
    refetchInterval: (q) =>
      q.state.data?.some((d) => ['queued', 'processing'].includes(d.status)) ? 3000 : false,
  })
  const providers = useQuery({
    queryKey: ['/agents/providers'],
    enabled: open,
    queryFn: async ({ signal }) =>
      (await api.get<ProviderStatus>('/agents/providers', { signal })).data,
  })
  const ask = useMutation({
    mutationFn: async (query: string) =>
      (await api.post<DocumentAnswer>('/documents/ask', { query })).data,
  })
  const change = useMutation({
    mutationFn: async ({ file, id, retry }: DocumentChange) => {
      if (file) {
        const body = new FormData()
        body.append('document', file)
        const config = { headers: { 'Content-Type': 'multipart/form-data' } }
        return id
          ? api.put<KnowledgeDocument>('/documents/' + id, body, config)
          : api.post<KnowledgeDocument>('/documents', body, config)
      }
      if (retry) return api.post<KnowledgeDocument>('/documents/' + id + '/retry')
      return api.delete<{ message: string }>('/documents/' + id)
    },
    onSuccess: () => {
      ask.reset()
      return cache.invalidateQueries({ queryKey: key })
    },
  })
  const busy = change.isPending || ask.isPending
  const status = providers.data
  const failure = change.error || ask.error
  const upload = (id: number | null, label: string) => (
    <label>
      {label}
      <input
        type="file"
        className="block max-w-full"
        accept=".pdf,.docx,.txt"
        disabled={busy}
        onChange={(event) => {
          const file = event.target.files?.[0]
          event.target.value = ''
          if (file) change.mutate({ file, id })
        }}
      />
    </label>
  )
  return (
    <details
      className="max-h-[45vh] shrink-0 space-y-2 overflow-auto border-b p-3 text-sm"
      onToggle={(e) => setOpen(e.currentTarget.open)}
    >
      <summary className="cursor-pointer font-semibold">Ask your knowledge base</summary>
      <p>
        Files are stored on your account. Questions use indexed documents and answers appear here
        for this session.
      </p>
      <p role="status">
        {providers.isError
          ? 'Provider status unavailable.'
          : status
            ? 'Configured providers: ' +
              (status.providers
                .filter((p) => p.chat || p.embeddings)
                .map((p) => p.name)
                .join(', ') || 'none')
            : 'Checking providers...'}
      </p>
      {status && (!status.chatEnabled || !status.embeddingsEnabled) && (
        <p role="alert">
          Document answers require chat and embedding providers. Contact your administrator to
          enable both.
        </p>
      )}
      {upload(null, 'Upload PDF, DOCX or TXT up to 5 MB')}
      {docs.isLoading && <p>Loading documents...</p>}
      {docs.isError && (
        <button onClick={() => docs.refetch()}>Unable to load documents. Retry</button>
      )}
      {docs.data?.map((d) => (
        <div key={d.id} className="surface space-y-1 break-words p-2">
          <p aria-live="polite">
            {d.name} ({d.status})
          </p>
          {upload(d.id, 'Replace ' + d.name)}
          {d.status === 'failed' && (
            <button
              disabled={busy}
              className="mr-4 underline"
              onClick={() => change.mutate({ id: d.id, retry: true })}
            >
              Retry processing
            </button>
          )}
          <button
            disabled={busy}
            className="underline"
            onClick={() => {
              if (window.confirm('Delete ' + d.name + ' from your account?'))
                change.mutate({ id: d.id })
            }}
          >
            Delete
          </button>
        </div>
      ))}
      <form
        onSubmit={(e) => {
          e.preventDefault()
          const query = String(new FormData(e.currentTarget).get('question') ?? '').trim()
          if (query && !busy) ask.mutate(query)
        }}
      >
        <input
          className="field-input"
          name="question"
          required
          maxLength={2000}
          aria-label="Document question"
          placeholder="Ask about your documents"
        />
        <button
          className="mt-2 font-semibold underline disabled:opacity-50"
          disabled={
            busy ||
            !docs.data?.some((d) => d.status === 'ready') ||
            status?.chatEnabled === false ||
            status?.embeddingsEnabled === false
          }
        >
          Ask documents
        </button>
      </form>
      {busy && <p role="status">Working...</p>}
      {failure && (
        <p role="alert">{aiErrorMessage(failure, 'Document request failed. Please try again.')}</p>
      )}
      {ask.data && (
        <article aria-live="polite" className="space-y-2 whitespace-pre-wrap break-words">
          <strong>{ask.variables}</strong>
          <p>{ask.data.answer}</p>
          {ask.data.sources.map((s, i) => (
            <blockquote className="border-l-2 pl-2" key={i}>
              {s.name} (revision {s.revision}, chunk {s.position}) - {s.quote}
            </blockquote>
          ))}
        </article>
      )}
    </details>
  )
}
