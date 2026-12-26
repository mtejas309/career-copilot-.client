import { Link } from 'react-router-dom'
import { goalProgress } from '../dashboard/progress'
import { apiMessage } from '../../api/errors'
import { useState, useEffect } from 'react'
import { getRoadmap, generateRoadmap, updateGoalStatus } from '../../api/roadmap'
import { m as motion } from 'framer-motion'
import { SkeletonWeekCard } from '../../shared/ui/Skeleton'

import ProviderBadge from '../../shared/ui/ProviderBadge'

function WeekCard({ week, onToggleGoal, index, pendingGoals }) {
  const completed = week.goals.filter((g) => g.completed).length
  const total = week.goals.length
  const progress = total ? Math.round((completed / total) * 100) : 0

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.07 }}
      className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6"
    >
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-gray-900 dark:text-white font-semibold">Week {week.weekNumber}</h3>
          <p className="text-gray-500 dark:text-gray-400 text-sm mt-0.5">{week.theme}</p>
        </div>
        <span className="text-sm text-gray-500 dark:text-gray-400 font-mono">{completed}/{total}</span>
      </div>

      <div role="progressbar" aria-label="Weekly completion" aria-valuenow={progress} className="w-full bg-gray-100 dark:bg-gray-800 rounded-full h-1.5 mb-5">
        <div
          className="bg-violet-500 h-1.5 rounded-full transition-all"
          style={{ width: `${progress}%` }}
        />
      </div>

      <ul className="space-y-3 mb-5">
        {week.goals.map((goal) => (
          <li key={goal.id} className="flex items-start gap-3">
            <button aria-label={goal.title} aria-pressed={goal.completed}
              disabled={pendingGoals.has(goal.id)}
              onClick={() => onToggleGoal(goal.id, goal.completed)}
              className={`mt-0.5 w-5 h-5 rounded border flex items-center justify-center shrink-0 transition-colors ${
                goal.completed
                  ? 'bg-violet-600 border-violet-600'
                  : 'border-gray-300 dark:border-gray-600 hover:border-violet-500'
              }`}
            >
              {goal.completed && <span className="text-white text-xs">✓</span>}
            </button>
            <span className={`text-sm ${goal.completed ? 'line-through text-gray-600 dark:text-gray-400' : 'text-gray-700 dark:text-gray-300'}`}>
              {goal.title}
            </span>
          </li>
        ))}
      </ul>

      {week.resources?.length > 0 && (
        <div>
          <p className="text-gray-400 text-xs font-medium uppercase tracking-wide mb-2">Resources</p>
          <div className="flex flex-wrap gap-2">
            {week.resources.map((r, i) => (
              <span key={i} className="text-xs bg-gray-100 dark:bg-gray-800 text-gray-600 dark:text-gray-400 px-2.5 py-1 rounded-full">
                {r}
              </span>
            ))}
          </div>
        </div>
      )}
    </motion.div>
  )
}

export default function Roadmap() {
  const [roadmap, setRoadmap] = useState(null)
  const [provider, setProvider] = useState(null)
  const [loading, setLoading] = useState(true)
  const [generating, setGenerating] = useState(false)
  const [pendingGoals, setPendingGoals] = useState(new Set())
  const [error, setError] = useState('')

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    getRoadmap(controller.signal)
      .then((res) => {
        if (!active) return
        setRoadmap(res.data)
        setProvider(res.data?.provider || null)
      })
      .catch(err => {
        if (active) setError(apiMessage(err, 'Unable to load your roadmap.'))
      })
      .finally(() => { if (active) setLoading(false) })
    return () => {
      active = false
      controller.abort()
    }
  }, [])

  const handleGenerate = async () => {
    setGenerating(true)
    setError('')
    try {
      const res = await generateRoadmap()
      setRoadmap(res.data)
      setProvider(res.data?.provider || null)
    } catch (err) {
      if (err.response?.status === 400 && err.response.data?.error === 'Complete your profile first') {
        setError(
          <>Complete your profile first.{' '}
            <Link className="font-semibold underline" to="/dashboard/profile">Go to Profile</Link>
          </>
        )
      } else {
        setError(apiMessage(err, 'Unable to generate your roadmap. Please try again.'))
      }
    } finally {
      setGenerating(false)
    }
  }

  const handleToggleGoal = async (goalId, currentCompleted) => {
    if (pendingGoals.has(goalId)) return
    setPendingGoals(prev => new Set([...prev, goalId]))
    setError('')
    setRoadmap((prev) => ({
      ...prev,
      weeks: prev.weeks.map((w) => ({
        ...w,
        goals: w.goals.map((g) =>
          g.id === goalId ? { ...g, completed: !currentCompleted } : g
        ),
      })),
    }))
    try {
      const res = await updateGoalStatus(goalId, !currentCompleted)
      setRoadmap((prev) => ({
        ...prev,
        weeks: prev.weeks.map((w) => ({
          ...w,
          goals: w.goals.map((g) => (g.id === goalId ? { ...g, ...res.data } : g)),
        })),
      }))
    } catch {
      setError('Could not update goal. Please retry.')
      setRoadmap((prev) => ({
        ...prev,
        weeks: prev.weeks.map((w) => ({
          ...w,
          goals: w.goals.map((g) =>
            g.id === goalId ? { ...g, completed: currentCompleted } : g
          ),
        })),
      }))
    } finally {
      setPendingGoals(prev => { const next = new Set(prev); next.delete(goalId); return next })
    }
  }

  const progress = goalProgress(roadmap)
  if (loading) {
    return (
      <div className="p-4 sm:p-8 max-w-4xl">
        <div className="h-6 w-48 animate-pulse bg-gray-200 dark:bg-gray-800 rounded mb-8" />
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {[1, 2, 3, 4].map((i) => <SkeletonWeekCard key={i} />)}
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 sm:p-8 max-w-4xl">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-8">
        <div>
          <p className="text-gray-500 dark:text-gray-400">Your personalized weekly learning plan.</p>
        </div>
        <button
          onClick={handleGenerate}
          disabled={generating}
          className="bg-violet-600 hover:bg-violet-500 disabled:opacity-50 text-white text-sm font-medium px-5 py-2.5 rounded-lg transition-colors"
        >
          {generating ? 'Generating…' : roadmap ? 'Regenerate' : 'Generate Roadmap'}
        </button>
      </div>

      {error && (
        <div role="alert" className="bg-red-50 dark:bg-red-950 border border-red-200 dark:border-red-800 text-red-600 dark:text-red-300 text-sm px-4 py-3 rounded-lg mb-6">
          {error}
        </div>
      )}

      {!roadmap && !generating && (
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 sm:p-12 text-center">
          <div className="text-5xl mb-4">🗺️</div>
          <h2 className="text-gray-900 dark:text-white font-semibold text-xl mb-3">No roadmap yet</h2>
          <p className="text-gray-500 dark:text-gray-400 text-sm mb-6 max-w-md mx-auto">
            Save your profile to generate a personalized roadmap. Uploading a resume is optional.
          </p>
          <button
            onClick={handleGenerate}
            className="bg-violet-600 hover:bg-violet-500 text-white font-medium px-8 py-3 rounded-lg transition-colors"
          >
            Generate My Roadmap →
          </button>
        </div>
      )}

      {generating && (
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5 sm:p-12 text-center">
          <div className="w-10 h-10 border-2 border-violet-500 border-t-transparent rounded-full animate-spin mx-auto mb-4" />
          <p className="text-gray-900 dark:text-white font-medium">Building your personalized roadmap…</p>
          <p className="text-gray-400 dark:text-gray-500 text-sm mt-2">This takes about 30 seconds</p>
        </div>
      )}

      {roadmap && (
        <>
          <motion.div
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            className="bg-violet-50 dark:bg-violet-950 border border-violet-200 dark:border-violet-800 rounded-2xl p-6 mb-6"
          >
            <div className="flex items-start justify-between gap-4 flex-wrap">
              <div>
                <h2 className="text-violet-700 dark:text-violet-200 font-semibold text-lg">{roadmap.title}</h2>
                {roadmap.goal && <p className="text-violet-700 dark:text-violet-300 text-sm mt-1">Goal: {roadmap.goal}</p>}
                {roadmap.duration && (
                  <p className="text-violet-700 dark:text-violet-300 text-xs mt-2">{roadmap.duration} week plan</p>
                )}
              </div>
              {provider && <ProviderBadge provider={provider} prefix="Generated by" />}
            </div>
            {progress.total > 0 && (
              <div className="mt-5">
                <div className="flex justify-between gap-2 text-sm font-medium">
                  <span>{progress.done} of {progress.total} goals complete</span>
                  <span>{progress.percent}%</span>
                </div>
                <progress aria-label="Roadmap completion" className="mt-2 h-2 w-full accent-violet-600"
                  max={progress.total} value={progress.done} />
                {progress.next && <p className="mt-2 text-sm">Up next: {progress.next.title}</p>}
              </div>
            )}
          </motion.div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {roadmap.weeks?.map((week, i) => (
              <WeekCard key={week.id} week={week} onToggleGoal={handleToggleGoal} index={i} pendingGoals={pendingGoals} />
            ))}
          </div>
        </>
      )}
    </div>
  )
}
