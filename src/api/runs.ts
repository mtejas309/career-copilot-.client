import api from './axios'
export const tasks = {
  auto: 'Choose automatically',
  career: 'Career path',
  resume: 'Resume analysis',
  readiness: 'Job readiness',
  skills: 'Skill gaps',
  study: 'Daily study plan',
  interview: 'Mock interview',
  jobs: 'Job search',
}
export type Task = keyof typeof tasks
type Step = Exclude<Task, 'auto' | 'study'> | 'daily'
export const labels = { ...tasks, daily: tasks.study, context: 'Prepare context' }
export interface RequestBody {
  task: Task
  message: string
  useDocuments: boolean
  parentId?: number
}
export interface Summary {
  id: number
  plan: Step[]
  attempt: number
  updatedAt: string
  status: 'running' | 'failed' | 'completed'
}
export interface Run extends Summary {
  request: RequestBody
  steps: Array<{
    step: Step | 'context'
    attempt: number
    durationMs: number
    provider?: string
    error?: string
    output?: Record<string, unknown>
  }>
}
export const runs = '/agents/runs'
export const historyQuery = {
  queryKey: [runs],
  queryFn: async ({ signal }: { signal: AbortSignal }) =>
    (await api.get<Summary[]>(runs, { signal })).data,
}
export function detailQuery(id: number) {
  return {
    queryKey: [runs, id],
    queryFn: async ({ signal }: { signal: AbortSignal }) =>
      (await api.get<Run>(runs + '/' + id, { signal })).data,
  }
}
export async function submitRun(input: RequestBody | number) {
  return typeof input === 'number'
    ? (await api.post<Run>(runs + '/' + input + '/retry', {})).data
    : (await api.post<Run>(runs, input)).data
}
