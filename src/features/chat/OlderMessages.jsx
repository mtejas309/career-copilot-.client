export default function OlderMessages({ busy, paging, loadOlder }) {
  return (
    <button type="button" disabled={busy} onClick={loadOlder}
      className="mx-auto mb-4 block rounded-lg px-4 py-2 text-sm font-medium text-violet-700 hover:underline disabled:opacity-60 dark:text-violet-300">
      {paging ? 'Loading earlier messages...' : 'Load older messages'}
    </button>
  )
}
