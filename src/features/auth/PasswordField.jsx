import { useId, useState } from 'react'
import { Eye, EyeOff } from 'lucide-react'

export default function PasswordField({ register, invalid, ...input }) {
  const [visible, setVisible] = useState(false)
  const id = useId()
  const length = input.value.length
  const bytes = new TextEncoder().encode(input.value).length
  const show = visible && !input.disabled
  const hint = bytes > 72 ? 'Use at most 72 UTF-8 bytes.' : length < 8 ? 'Use at least 8 characters.'
    : length < 14 ? 'Try a longer, unique passphrase.' : 'Good length. Avoid reusing passwords.'
  return (
    <div>
      <label htmlFor={id} className="mb-2 block text-sm font-medium">Password</label>
      <div className="relative">
        <input {...input} id={id} type={show ? 'text' : 'password'} className="field-input pr-12"
          aria-invalid={invalid || (register && bytes > 72)}
          aria-describedby={invalid ? 'auth-error' : register ? id + '-hint' : undefined}
          placeholder={register ? 'At least 8 characters' : 'Your password'}
          minLength={register ? 8 : undefined} autoComplete={register ? 'new-password' : 'current-password'} />
        <button type="button" aria-label={show ? 'Hide password' : 'Show password'} disabled={input.disabled}
          onClick={() => setVisible(!visible)} className="absolute inset-y-0 right-0 grid w-12 place-items-center text-gray-500 dark:text-gray-300">
          {show ? <EyeOff size={18} /> : <Eye size={18} />}
        </button>
      </div>
      {register && <p id={id + '-hint'} className="mt-2 text-xs text-gray-600 dark:text-gray-300">{hint}</p>}
    </div>
  )
}
