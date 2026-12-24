export function Spinner() {
  return <span aria-hidden="true" className="inline-block size-4 rounded-full border-2 border-current border-t-transparent motion-safe:animate-spin" />
}

export function LoadingState({ children = 'Loading…' }) {
  return (
    <div role="status" className="flex h-64 items-center justify-center gap-3 text-sm text-violet-700 dark:text-violet-300">
      <Spinner /> {children}
    </div>
  )
}

export function ErrorState({ children, id }) {
  return (
    <p id={id} role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700 dark:border-red-800 dark:bg-red-950 dark:text-red-300">
      {children}
    </p>
  )
}

export function EmptyState({ children }) {
  return <p role="status" className="py-10 text-center text-sm text-gray-600 dark:text-gray-400">{children}</p>
}
