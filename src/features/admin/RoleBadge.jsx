export default function RoleBadge({ role }) {
  const colors = role === 'admin'
    ? 'bg-violet-50 dark:bg-violet-900/50 border-violet-300 dark:border-violet-700 text-violet-700 dark:text-violet-300'
    : 'bg-gray-100 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-600 dark:text-gray-400'

  return <span className={`rounded-full border px-2.5 py-1 text-xs font-medium ${colors}`}>{role}</span>
}
