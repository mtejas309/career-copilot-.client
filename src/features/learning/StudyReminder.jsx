import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { useCareer } from '../../api/career'

export function StudyReminder() {
  const plans = useCareer('plans')
  const [now, setNow] = useState(() => new Date())
  useEffect(() => {
    const timer = setInterval(() => setNow(new Date()), 30000)
    return () => clearInterval(timer)
  }, [])
  const day = now.toLocaleDateString('sv-SE')
  const today = plans.data?.find((p) => p.day === day)
  if (
    !today?.reminder ||
    today.completed.length === today.plan.blocks.length ||
    now.toTimeString().slice(0, 5) < today.reminder
  )
    return null
  return (
    <div role="status" className="bg-violet-100 px-5 py-2 text-sm text-violet-950">
      Time to study.{' '}
      <Link to="/dashboard/daily-plan" className="font-semibold underline">
        Continue your plan
      </Link>{' '}
      or clear the reminder on that page.
    </div>
  )
}
