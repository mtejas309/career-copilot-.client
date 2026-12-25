import { Link } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import { ArrowUpRight, ArrowRight, CalendarDays, FileText, Map, MessageSquare, Mic, Target, TrendingUp, User } from 'lucide-react'
import { useAuth } from '../../context/authContextValue'
import api from '../../api/axios'
import { endpoints } from '../../api/endpoints'
import { goalProgress, nextStep } from './progress'

const tools = [
  ['resume', FileText, 'Resume Analysis', 'Review skills, gaps and recommendations.'],
  ['roadmap', Map, 'Career Roadmap', 'Track weekly goals and learning resources.'],
  ['chat', MessageSquare, 'AI Career Mentor', 'Talk through your next career decision.'],
  ['profile', User, 'My Profile', 'Set your target role and study hours.'],
]
const agents = [
  ['job-readiness', Target, 'Job Readiness', 'Review roles and skills to prioritize.'],
  ['daily-plan', CalendarDays, 'Daily Study Plan', 'Organize today’s learning into time blocks.'],
  ['career-path', TrendingUp, 'Career Path', 'Explore roles and longer-term options.'],
  ['interview', Mic, 'Mock Interview', 'Practice questions and review feedback.'],
]

function ToolGrid({ title, items }) {
  return (
    <section>
      <h2 className="mb-3 text-lg font-semibold tracking-tight">{title}</h2>
      <div className="grid gap-3 sm:grid-cols-2">
        {items.map(([path, Icon, name, description]) => (
          <Link key={path} to={'/dashboard/' + path} className="surface group flex items-start gap-3 p-4 transition-colors hover:border-violet-400">
            <span className="rounded-xl bg-violet-50 p-2.5 text-violet-700 dark:bg-violet-950 dark:text-violet-300">
              <Icon aria-hidden="true" size={19} />
            </span>
            <div className="flex-1">
              <h3 className="font-semibold">{name}</h3>
              <p className="mt-1 text-sm leading-relaxed text-gray-600 dark:text-gray-400">{description}</p>
            </div>
            <ArrowUpRight aria-hidden="true" className="text-gray-400 group-hover:text-violet-500" size={17} />
          </Link>
        ))}
      </div>
    </section>
  )
}

function useSaved(url, enabled = true) {
  return useQuery({
    queryKey: [url], enabled,
    queryFn: async ({ signal }) => ({ data: (await api.get(url, { signal })).data }),
    select: result => result.data,
  })
}

function NextStep() {
  const plan = useSaved(endpoints.roadmap)
  const progress = goalProgress(plan.data)
  const resume = useSaved(endpoints.resumeAnalysis, (plan.isSuccess || plan.error?.response?.status === 404) && !progress.total)
  const failed = (progress.total ? [plan] : [plan, resume]).filter(q => q.isError && q.error.response?.status !== 404)
  if (failed.length) return (
    <div className="surface p-5" role="alert">
      Unable to load saved progress. <button className="underline" onClick={() => failed.forEach(q => q.refetch())}>Try again</button>
    </div>
  )
  if (plan.isPending || (!progress.total && resume.isPending)) {
    return <div role="status" className="surface p-6">Loading saved progress…</div>
  }
  const [heading, detail, path, action] = nextStep(plan.data, resume.data)
  return (
    <section className="flex flex-wrap items-center justify-between gap-5 rounded-2xl bg-linear-to-br from-violet-800 via-violet-700 to-indigo-800 p-6 text-white sm:p-8">
      <div className="min-w-0 flex-1 basis-60">
        <p className="mb-2 text-xs font-semibold uppercase tracking-widest text-violet-200">Next step</p>
        <h2 className="text-2xl font-semibold tracking-tight">{heading}</h2>
        <p className="mt-2 text-sm leading-relaxed text-violet-100">{detail}</p>
        <Link to={'/dashboard/' + path} className="mt-5 inline-flex items-center gap-2 rounded-lg bg-white px-4 py-2.5 text-sm font-semibold text-violet-800 hover:bg-violet-50">
          {action} <ArrowRight size={16} />
        </Link>
      </div>
      {progress.total > 0 && (
        <div className="text-center">
          <div className="mx-auto grid size-24 place-items-center rounded-full p-2"
            style={{ background: 'conic-gradient(white ' + progress.percent + '%, #ffffff33 0)' }}>
            <span className="grid size-full place-items-center rounded-full bg-indigo-800 text-xl font-bold">{progress.percent}%</span>
          </div>
          <p className="mt-2 text-xs">{progress.done} of {progress.total} goals complete</p>
        </div>
      )}
    </section>
  )
}

export default function DashboardHome() {
  const { user } = useAuth()
  return (
    <div className="mx-auto max-w-5xl space-y-7 p-4 sm:p-8">
      <p className="text-2xl font-bold tracking-tight">Welcome back, {user?.name?.split(' ')[0] || 'there'}</p>
      <NextStep />
      <ToolGrid title="Career tools" items={tools} />
      <ToolGrid title="AI Agents" items={agents} />
    </div>
  )
}
