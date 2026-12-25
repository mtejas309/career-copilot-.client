import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import api from '../../api/axios'
import { endpoints } from '../../api/endpoints'
import PrivateDownload, { type Original } from '../../shared/ui/PrivateDownload'

type Version = { id: number; createdAt: string; original: Original | null }
const path = '/resume/files'
export default function ResumeFiles({ onDelete, busy }: { onDelete: () => void; busy: boolean }) {
  const cache = useQueryClient()
  const list = useQuery({
    queryKey: [path],
    queryFn: async ({ signal }) => (await api.get<Version[]>(path, { signal })).data,
  })
  const remove = useMutation({
    mutationFn: (id: number) => api.delete(path + '/' + id),
    onSuccess: async () => {
      await cache.invalidateQueries({ queryKey: [endpoints.resumeAnalysis] })
      await cache.invalidateQueries({ queryKey: [path] })
      await cache.invalidateQueries({
        predicate: (q) => String(q.queryKey[0]).startsWith('/agents/'),
      })
      onDelete()
    },
  })
  if (list.isError)
    return (
      <button className="underline" onClick={() => list.refetch()}>
        Retry loading saved files
      </button>
    )
  if (!list.data?.length) return null
  return (
    <details className="surface mb-5 p-4 text-sm">
      <summary className="cursor-pointer font-semibold">Saved resumes ({list.data.length})</summary>
      <p className="my-2">
        The latest version is used for analysis. Uploading a new resume keeps earlier versions.
      </p>
      {remove.isError && <p role="alert">Could not delete this resume.</p>}
      {list.data.map(({ id, original, createdAt }, i) => (
        <div className="flex flex-wrap items-center gap-3 border-t py-3" key={id}>
          <div className="min-w-0 flex-1 [overflow-wrap:anywhere]">
            <strong>{original?.name || 'Resume ' + id}</strong>
            <p>
              {i === 0 ? 'Latest - ' : ''}
              {new Date(createdAt).toLocaleString()}
            </p>
          </div>
          {original ? (
            <PrivateDownload path={path + '/' + id} file={original} />
          ) : (
            <span>Original unavailable</span>
          )}
          <button
            className="underline"
            disabled={busy || remove.isPending}
            onClick={() => {
              if (window.confirm('Delete this resume and its analysis?')) remove.mutate(id)
            }}
          >
            Delete resume
          </button>
        </div>
      ))}
    </details>
  )
}
