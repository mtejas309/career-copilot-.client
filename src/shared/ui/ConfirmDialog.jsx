import Modal from './Modal'
import Button from './Button'

export default function ConfirmDialog({ title, children, icon, confirmLabel, onCancel, onConfirm, busy }) {
  return (
    <Modal label={title} onClose={() => { if (!busy) onCancel() }}>
      <div className="p-8 text-center">
        {icon && <div aria-hidden="true" className="mx-auto mb-5 grid size-14 place-items-center rounded-2xl bg-red-50 text-2xl dark:bg-red-900/40">{icon}</div>}
        <h2 className="mb-2 text-xl font-bold">{title}</h2>
        <p className="mb-8 text-sm text-gray-600 dark:text-gray-400">{children}</p>
        <div className="flex flex-col gap-3">
          <Button variant="danger" busy={busy} onClick={onConfirm}>{confirmLabel}</Button>
          <Button variant="secondary" data-initial-focus disabled={busy} onClick={onCancel}>Cancel</Button>
        </div>
      </div>
    </Modal>
  )
}
