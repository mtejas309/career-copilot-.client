import { useEffect, useRef } from 'react'

export default function Modal({ label, onClose, children, wide = false }) {
  const ref = useRef(null)
  useEffect(() => {
    const dialog = ref.current
    dialog.showModal()
    dialog.querySelector('[data-initial-focus]')?.focus()
    return () => dialog.close()
  }, [])

  return (
    <dialog ref={ref} aria-label={label}
      onCancel={event => { event.preventDefault(); onClose() }}
      onClick={event => { if (event.target === event.currentTarget) onClose() }}
      className={`mx-auto my-auto max-h-[85dvh] w-[calc(100%-2rem)] rounded-2xl bg-transparent text-inherit shadow-2xl backdrop:bg-black/60 backdrop:backdrop-blur-sm ${wide ? 'max-w-2xl' : 'max-w-sm'}`}>
      <div className="surface">{children}</div>
    </dialog>
  )
}
