import { useRef, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { ArrowUpRight, CircleCheck, Workflow } from 'lucide-react'
import api from '../../api/axios'
import { aiErrorMessage } from '../../api/aiErrorMessage'
import type { ProviderStatus } from '../../api/knowledge'
import {
  tasks,
  labels,
  runs,
  historyQuery,
  detailQuery,
  submitRun,
  type Task,
  type Run,
} from '../../api/runs'

const primary =
  'rounded-xl bg-violet-600 px-4 py-2 font-semibold text-white hover:bg-violet-700 disabled:opacity-50'
const link = 'font-semibold text-violet-700 underline dark:text-violet-300'

function Fields({ value, depth = 0 }: { value: unknown; depth?: number }) {
  if (depth > 6 || value == null) return null
  if (Array.isArray(value))
    return value.length ? (
      <ul className="list-disc space-y-2 pl-5">
        {value.map((item, i) => (
          <li key={i}>
            <Fields value={item} depth={depth + 1} />
          </li>
        ))}
      </ul>
    ) : (
      <span>None</span>
    )
  if (typeof value !== 'object') return <span className="whitespace-pre-wrap">{String(value)}</span>
  return (
    <dl className="grid gap-3">
      {Object.entries(value).map(([key, item]) => {
        const title = key.replace(/([A-Z])/g, ' $1')
        if (
          key === 'searchUrl' &&
          typeof item === 'string' &&
          item.startsWith('https://www.linkedin.com/jobs/search/?')
        )
          return (
            <div key={key}>
              <dt className="sr-only">Job search</dt>
              <dd className="flex flex-wrap gap-3">
                <Link
                  className={link}
                  to="/dashboard/jobs"
                  state={{ search: new URL(item).search }}
                >
                  Use these terms on job boards
                </Link>
                <a className={link} target="_blank" rel="noopener noreferrer" href={item}>
                  Search LinkedIn jobs <ArrowUpRight className="inline" size={15} />
                </a>
              </dd>
            </div>
          )
        return (
          <div key={key}>
            <dt className="font-semibold first-letter:uppercase">{title}</dt>
            <dd className="mt-1 text-gray-600 dark:text-gray-300">
              <Fields value={item} depth={depth + 1} />
            </dd>
          </div>
        )
      })}
    </dl>
  )
}

function Progress({
  run,
  canRetry,
  retry,
  follow,
  pending,
}: {
  run: Run
  canRetry: boolean
  retry: () => void
  follow: () => void
  pending: boolean
}) {
  const last = run.steps.at(-1)
  const next = run.plan.find((name) => !run.steps.some((s) => s.step === name && s.output))
  return (
    <section className="surface min-w-0 space-y-4 p-5 [overflow-wrap:anywhere]">
      <div className="flex flex-wrap justify-between gap-2">
        <h2 className="font-semibold">Run #{run.id}</h2>
        <span role="status" className="capitalize">
          {run.status} &middot; Attempt {run.attempt} of 3
        </span>
      </div>
      <p>{run.request.message}</p>
      {run.request.parentId && (
        <Link className={link} to={'?run=' + run.request.parentId}>
          View previous run #{run.request.parentId}
        </Link>
      )}
      <ol className="flex flex-wrap gap-2">
        {run.plan.map((name, i) => {
          const done = run.steps.some((s) => s.step === name && s.output)
          return (
            <li
              key={name}
              className={
                'flex items-center gap-1 rounded-full px-3 py-1 ' +
                (done
                  ? 'bg-emerald-100 text-emerald-900'
                  : name === next
                    ? 'bg-violet-100 text-violet-900'
                    : 'bg-gray-100 text-gray-700')
              }
            >
              {done ? <CircleCheck size={14} aria-label="Completed" /> : i + 1 + '.'} {labels[name]}
            </li>
          )
        })}
      </ol>
      {run.status === 'running' && (
        <p>
          {canRetry
            ? 'No updates for five minutes. You can resume this run.'
            : 'Checking progress automatically. You can leave and return later.'}
        </p>
      )}
      {run.status === 'failed' && (
        <p role="alert">
          {last?.step === 'context'
            ? 'Could not load context. Check your uploaded files and provider availability.'
            : 'The ' + (last ? labels[last.step] : 'workflow') + ' step failed.'}{' '}
          {run.attempt >= 3
            ? 'Retry limit reached. Start a new workflow.'
            : 'Completed steps are saved.'}
        </p>
      )}
      {canRetry && run.attempt < 3 && (
        <button className={primary} disabled={pending} onClick={retry}>
          Retry workflow
        </button>
      )}
      {run.steps.map((step, i) => (
        <details
          key={i}
          open={step === last && !!step.output}
          className="border-t border-gray-200 pt-3 dark:border-gray-700"
        >
          <summary className="cursor-pointer font-medium">
            {labels[step.step]} &middot; {step.error ? 'Failed' : step.provider} &middot;{' '}
            {(step.durationMs / 1000).toFixed(1)}s
          </summary>
          {step.output && (
            <div className="mt-4">
              <Fields value={step.output} />
            </div>
          )}
        </details>
      ))}
      {run.status === 'completed' && (
        <button className={link} disabled={pending} onClick={follow}>
          Ask a follow-up
        </button>
      )}
    </section>
  )
}

export default function Workflows() {
  const [params, setParams] = useSearchParams()
  const id = Number(params.get('run'))
  const [task, setTask] = useState<Task>('auto')
  const [message, setMessage] = useState('')
  const [documents, setDocuments] = useState(false)
  const [parent, setParent] = useState<number>()
  const input = useRef<HTMLTextAreaElement>(null)
  const cache = useQueryClient()
  const providers = useQuery({
    queryKey: ['/agents/providers'],
    queryFn: async ({ signal }) =>
      (await api.get<ProviderStatus>('/agents/providers', { signal })).data,
  })
  const history = useQuery({
    ...historyQuery,
    staleTime: 0,
    refetchInterval: (q) =>
      q.state.data?.some((r) => r.status === 'running') && !q.state.error ? 6000 : false,
  })
  const detail = useQuery({
    ...detailQuery(id),
    enabled: Number.isSafeInteger(id) && id > 0,
    staleTime: 0,
    refetchInterval: (q) => (q.state.data?.status === 'running' && !q.state.error ? 2500 : false),
  })
  const run = detail.data
  const change = useMutation({
    mutationFn: submitRun,
    onSuccess: async (row, body) => {
      await cache.cancelQueries({ queryKey: [runs, row.id] })
      if (!input.current || !localStorage.getItem('cc-session')) return
      cache.setQueryData([runs, row.id], row)
      setParams({ run: String(row.id) })
      if (typeof body !== 'number') {
        setMessage('')
        setParent(undefined)
      }
      void cache.invalidateQueries({ queryKey: [runs], exact: true })
    },
    onError: () => {
      void cache.invalidateQueries({ queryKey: [runs] })
    },
  })
  const disabled = providers.data?.chatEnabled === false
  const noEmbedding = providers.data?.embeddingsEnabled === false
  const pending = change.isPending
  const failure = (change.error as { response?: { status?: number } } | null)?.response?.status
  return (
    <div className="mx-auto max-w-6xl space-y-5 p-4 text-sm text-gray-900 sm:p-7 dark:text-gray-100">
      <div className="flex items-center gap-3">
        <Workflow className="text-violet-500" />
        <h2 className="text-2xl font-bold">Plan your next step</h2>
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_17rem]">
        <div className="min-w-0 space-y-5">
          <form
            className="surface space-y-4 p-5"
            onSubmit={(e) => {
              e.preventDefault()
              if (!disabled && !pending && message.trim())
                change.mutate({
                  task,
                  message: message.trim(),
                  useDocuments: documents && !noEmbedding,
                  parentId: parent,
                })
            }}
          >
            <label className="block font-semibold">
              Workflow
              <select
                className="field-input mt-2"
                disabled={pending}
                value={task}
                onChange={(e) => setTask(e.target.value as Task)}
              >
                {Object.entries(tasks).map(([key, name]) => (
                  <option key={key} value={key}>
                    {name}
                  </option>
                ))}
              </select>
            </label>
            {task === 'resume' && (
              <p>
                Uses your{' '}
                <Link className={link} to="/dashboard/resume">
                  latest uploaded resume
                </Link>
                .
              </p>
            )}
            {task === 'jobs' && (
              <p>
                Get search terms and a LinkedIn search link. Open the link to see current listings.
              </p>
            )}
            {parent && (
              <p>
                Following up on #{parent}{' '}
                <button
                  className={link}
                  type="button"
                  disabled={pending}
                  onClick={() => setParent(undefined)}
                >
                  Start fresh
                </button>
              </p>
            )}
            <label className="block font-semibold">
              What would you like help with?
              <textarea
                className="field-input mt-2 font-normal"
                placeholder="Build a study plan for my SQL interview"
                ref={input}
                required
                rows={3}
                maxLength={2000}
                value={message}
                disabled={pending}
                onChange={(e) => setMessage(e.target.value)}
              />
            </label>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <label>
                <input
                  type="checkbox"
                  className="accent-violet-600"
                  checked={documents && !noEmbedding}
                  disabled={pending || noEmbedding}
                  onChange={(e) => setDocuments(e.target.checked)}
                />{' '}
                Use indexed documents
              </label>
              <button className={primary} disabled={pending || disabled || !message.trim()}>
                {pending ? 'Submitting...' : 'Start workflow'}
              </button>
            </div>
            <p className="text-xs">
              Requests and results are saved to your account. Selected context is sent to the
              configured AI provider.
            </p>
            {disabled && (
              <p role="status">
                AI is disabled. Configure a chat provider on the backend to start workflows.
              </p>
            )}
            {noEmbedding && <p>Document retrieval needs an embedding provider.</p>}
            {(disabled || noEmbedding || providers.isError) && (
              <button type="button" className={link} onClick={() => providers.refetch()}>
                Refresh provider status
              </button>
            )}
          </form>
          {change.isError && (
            <p role="alert">
              {failure === 409
                ? 'Check your resume upload or reload the run to verify retry eligibility.'
                : aiErrorMessage(
                    change.error,
                    'Could not submit. Check recent runs before trying again.',
                  )}
            </p>
          )}
          {detail.isLoading && <p role="status">Loading run...</p>}
          {detail.isError && (
            <button className={link} onClick={() => detail.refetch()}>
              Could not load run. Refresh
            </button>
          )}
          {run && (
            <Progress
              key={run.id}
              run={run}
              pending={pending || disabled}
              canRetry={
                run.status === 'failed' ||
                (run.status === 'running' &&
                  detail.dataUpdatedAt - Date.parse(run.updatedAt) > 300000)
              }
              retry={() => change.mutate(run.id)}
              follow={() => {
                setParent(run.id)
                setTask(
                  run.request.task === 'auto'
                    ? run.plan.at(-1) === 'daily'
                      ? 'study'
                      : (run.plan.at(-1) as Task)
                    : run.request.task,
                )
                input.current?.focus()
              }}
            />
          )}
        </div>
        <aside className="surface min-w-0 p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-semibold">Recent runs</h2>
            <button className={link} onClick={() => history.refetch()}>
              Refresh
            </button>
          </div>
          {history.isLoading && <p>Loading history...</p>}
          {history.isError && <p role="alert">History unavailable.</p>}
          {history.data?.length === 0 && (
            <p className="mt-4 text-gray-500">Your last 30 workflows will appear here.</p>
          )}
          {history.data?.map((row) => (
            <button
              key={row.id}
              disabled={pending}
              aria-current={row.id === id}
              className="mt-2 block w-full rounded-xl p-3 text-left hover:bg-gray-100 aria-current:bg-violet-100 aria-current:text-violet-900 dark:hover:bg-gray-800 dark:aria-current:bg-violet-950 dark:aria-current:text-violet-100"
              onClick={() => {
                change.reset()
                setParent(undefined)
                setParams({ run: String(row.id) })
              }}
            >
              <span className="font-semibold">
                {labels[row.plan[row.plan.length - 1]]} #{row.id}
              </span>
              <span className="mt-1 block text-xs capitalize">
                {row.id === id && run ? run.status : row.status} &middot;{' '}
                {new Date(row.updatedAt).toLocaleString()}
              </span>
            </button>
          ))}
        </aside>
      </div>
    </div>
  )
}
