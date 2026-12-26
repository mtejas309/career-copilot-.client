import { useId } from 'react'

export default function FormField({ label, invalid, children, ...input }) {
  const id = useId()
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium text-gray-700 dark:text-gray-300">{label}</label>
      <input {...input} id={id} aria-invalid={invalid} className="field-input" />
      {children}
    </div>
  )
}
