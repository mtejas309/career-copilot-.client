import { safeLink } from '../../shared/safeLink'
import { ErrorState, LoadingState } from '../../shared/ui/Feedback'
import { m as motion } from 'framer-motion'
import { useCareer, useCareerWrite } from '../../api/career'
import PageHeader from '../../shared/ui/PageHeader'
import ProviderBadge from '../../shared/ui/ProviderBadge'
import { useState } from 'react'
import Button from '../../shared/ui/Button'

const typeStyles = {
  learn: {
    badge:
      'bg-blue-50 border-blue-200 text-blue-800 dark:bg-blue-900/40 dark:border-blue-700 dark:text-blue-300',
    dot: 'bg-blue-500',
    line: 'border-blue-800',
  },
  practice: {
    badge:
      'bg-violet-50 border-violet-200 text-violet-800 dark:bg-violet-900/40 dark:border-violet-700 dark:text-violet-300',
    dot: 'bg-violet-500',
    line: 'border-violet-800',
  },
  review: {
    badge:
      'bg-orange-50 border-orange-200 text-orange-800 dark:bg-orange-900/40 dark:border-orange-700 dark:text-orange-300',
    dot: 'bg-orange-500',
    line: 'border-orange-800',
  },
}

function TypeBadge({ type }) {
  const s = typeStyles[type] ?? typeStyles.learn
  return (
    <span className={`border text-xs px-2 py-0.5 rounded-full font-medium capitalize ${s.badge}`}>
      {type}
    </span>
  )
}

function TimeBlock({ block, index, total }) {
  const s = typeStyles[block.type] ?? typeStyles.learn
  return (
    <div className="flex gap-4">
      {/* Timeline spine */}
      <div className="flex flex-col items-center">
        <div className={`w-3 h-3 rounded-full shrink-0 mt-1.5 ${s.dot}`} />
        {index < total - 1 && (
          <div className={`w-px flex-1 mt-1 border-l border-dashed ${s.line}`} />
        )}
      </div>

      <motion.div
        initial={{ opacity: 0, x: -10 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ delay: index * 0.08 }}
        className="min-w-0 flex-1 pb-6"
      >
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-xl p-4 space-y-2">
          <div className="flex items-center justify-between flex-wrap gap-2">
            <span className="text-xs text-gray-600 dark:text-gray-300 font-mono">{block.time}</span>
            <TypeBadge type={block.type} />
          </div>
          <p className="text-gray-900 dark:text-white font-semibold text-sm">{block.topic}</p>
          <p className="text-gray-500 dark:text-gray-400 text-xs">Goal: {block.goal}</p>
          {typeof block.resource === 'string' && block.resource && (
            <p className="text-xs">
              <span className="text-gray-500">Resource: </span>
              <a
                href={safeLink(block.resource, true)}
                target="_blank"
                rel="noreferrer"
                className="text-violet-700 dark:text-violet-300 hover:opacity-80 underline underline-offset-2 break-all"
              >
                {block.resource}
              </a>
            </p>
          )}
        </div>
      </motion.div>
    </div>
  )
}

export default function DailyStudyPlan() {
  const history = useCareer('plans')
  const save = useCareerWrite('plans')
  const day = new Date().toLocaleDateString('sv-SE')
  const [selected, setSelected] = useState('')
  const row = history.data?.find((p) => p.day === (selected || day))
  const data = row?.plan
  const update = (changes) => save.mutate({ method: 'patch', id: row.id, data: changes })
  if (history.isPending) return <LoadingState>Loading plans...</LoadingState>
  if (history.isError)
    return (
      <ErrorState>
        Could not load plans. <button onClick={() => history.refetch()}>Retry</button>
      </ErrorState>
    )
  return (
    <div className="p-4 sm:p-8 max-w-3xl space-y-6 text-gray-900 dark:text-gray-100">
      <PageHeader title="Daily Study Plan" subtitle="Your last 30 plans and completed sessions." />
      <label className="block">
        Study day
        <select
          className="field-input"
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
        >
          <option value="">Today</option>
          {history.data
            .filter((p) => p.day !== day)
            .map((p) => (
              <option key={p.id} value={p.day}>
                {p.day}
              </option>
            ))}
        </select>
      </label>
      {save.isError && (
        <ErrorState>
          {save.error.response?.status === 503
            ? 'AI generation unavailable. Your previous plans remain saved.'
            : 'Unable to save plan changes.'}
        </ErrorState>
      )}
      {!row ? (
        <Button
          busy={save.isPending}
          onClick={() => save.mutate({ data: { day } }, { onSuccess: () => setSelected('') })}
        >
          Generate today’s plan
        </Button>
      ) : (
        <>
          <section className="surface space-y-3 p-4">
            <p>
              {row.completed.length} of {data.blocks.length} sessions completed
            </p>
            <progress
              className="w-full accent-violet-600"
              max={data.blocks.length}
              value={row.completed.length}
            />
            {row.day === day && (
              <form
                key={row.id}
                className="flex flex-wrap items-end gap-3"
                onSubmit={(e) => {
                  e.preventDefault()
                  update({ reminder: new FormData(e.currentTarget).get('time') || null })
                }}
              >
                <label>
                  Optional dashboard reminder (local time)
                  <input
                    type="time"
                    name="time"
                    className="field-input"
                    defaultValue={row.reminder || ''}
                  />
                </label>
                <Button type="submit" disabled={save.isPending}>
                  Save reminder
                </Button>
                <p className="text-sm">
                  {row.reminder
                    ? 'Reminder set for ' +
                      row.reminder +
                      '. Clear the time and save to turn it off.'
                    : 'Appears while your dashboard is open.'}
                </p>
              </form>
            )}
            <button
              className="underline text-sm"
              disabled={save.isPending}
              onClick={() => {
                if (window.confirm('Delete this study plan?'))
                  save.mutate(
                    { method: 'delete', id: row.id },
                    { onSuccess: () => setSelected('') },
                  )
              }}
            >
              Delete plan
            </button>
          </section>
          {/* Date + hours */}
          <motion.div initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }}>
            <div className="flex items-center gap-3 flex-wrap">
              <span className="text-xs bg-gray-800 border border-gray-700 text-gray-300 px-3 py-1 rounded-full font-mono">
                {data.date}
              </span>
              <span className="text-xs bg-violet-900/40 border border-violet-700 text-violet-300 px-3 py-1 rounded-full">
                {data.totalHours}h total
              </span>
              <ProviderBadge provider={data.provider} prefix="via" />
            </div>
            <h2 className="text-xl font-bold text-gray-900 dark:text-white mt-3">
              {data.greeting}
            </h2>
          </motion.div>

          {/* Focus Goal */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.08 }}
            className="bg-violet-950 border border-violet-700 rounded-2xl p-5 flex items-start gap-3"
          >
            <span className="text-2xl shrink-0">🎯</span>
            <div>
              <p className="text-violet-300 text-xs font-medium uppercase tracking-wide mb-1">
                Today's Focus Goal
              </p>
              <p className="text-white font-semibold">{data.focusGoal}</p>
            </div>
          </motion.div>

          {/* Timeline */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.12 }}
            className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6"
          >
            <h3 className="mb-5 text-xs font-medium uppercase tracking-wide text-gray-600 dark:text-gray-300">
              Schedule · {data.blocks.length} {data.blocks.length === 1 ? 'session' : 'sessions'}
            </h3>
            {data.blocks.map((block, i) => (
              <div key={i}>
                <label className="mb-2 flex items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    disabled={save.isPending}
                    checked={row.completed.includes(i)}
                    onChange={(e) =>
                      update({
                        completed: e.target.checked
                          ? [...row.completed, i]
                          : row.completed.filter((n) => n !== i),
                      })
                    }
                  />
                  Completed session {i + 1}
                </label>
                <TimeBlock block={block} index={i} total={data.blocks.length} />
              </div>
            ))}
          </motion.div>

          {/* Tip */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.2 }}
            className="bg-yellow-950 border border-yellow-800 rounded-2xl p-5 flex items-start gap-3"
          >
            <span className="text-xl shrink-0">💡</span>
            <div>
              <p className="text-yellow-300 text-xs font-medium uppercase tracking-wide mb-1">
                Tip
              </p>
              <p className="text-yellow-100 text-sm">{data.tip}</p>
            </div>
          </motion.div>

          {/* Estimated progress */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: 0.24 }}
            className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-5"
          >
            <p className="text-gray-500 dark:text-gray-400 text-xs font-medium uppercase tracking-wide mb-1">
              After Today
            </p>
            <p className="text-gray-900 dark:text-white text-sm">{data.estimatedProgress}</p>
          </motion.div>
        </>
      )}
    </div>
  )
}
