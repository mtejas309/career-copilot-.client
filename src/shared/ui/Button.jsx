import { Spinner } from './Feedback'

const variants = {
  primary: 'bg-brand text-white hover:bg-violet-500',
  danger: 'bg-red-600 text-white hover:bg-red-500',
  secondary: 'bg-gray-100 hover:bg-gray-200 text-gray-800 dark:bg-gray-800 dark:hover:bg-gray-700 dark:text-gray-200',
}

export default function Button({ children, variant = 'primary', type = 'button', busy, disabled, className = '', ...props }) {
  return (
    <button type={type} disabled={disabled || busy} aria-busy={busy}
      className={`inline-flex items-center justify-center gap-2 rounded-lg px-4 py-3 font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-50 ${variants[variant]} ${className}`}
      {...props}>
      {busy && <Spinner />}
      {children}
    </button>
  )
}
