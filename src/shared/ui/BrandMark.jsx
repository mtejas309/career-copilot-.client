export default function BrandMark({ size = 32, className = '', label = '' }) {
  return (
    <img
      src="/roleward.svg"
      width={size}
      height={size}
      alt={label}
      className={`shrink-0 ${className}`}
    />
  )
}

export function Wordmark({ className = '' }) {
  return (
    <span
      className={`whitespace-nowrap font-bold tracking-[-0.045em] text-gray-950 dark:text-white ${className}`}
    >
      Role<span className="text-violet-700 dark:text-violet-400">ward</span>
    </span>
  )
}
