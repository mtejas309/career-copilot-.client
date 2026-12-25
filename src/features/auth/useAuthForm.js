import { AuthProtectionError } from '../../api/authEncryption'
import { useState } from 'react'
import { useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/authContextValue'
import { signup, login as signIn } from '../../api/auth'

function parseError(err) {
  if (err instanceof AuthProtectionError) return { message: err.message, field: null }
  if (!err.response) {
    return { message: 'Cannot connect to server. Check your internet connection.', field: null }
  }

  const { status, data } = err.response
  const issue = data?.errors?.[0]
  const serverMsg = [issue?.msg, issue, data?.message, data?.error].find(value => typeof value === 'string')
  if (issue && status < 500) return { message: serverMsg || 'Validation error.', field: issue.param || issue.path }

  if (status === 401) return { message: serverMsg || 'Incorrect email or password.', field: 'password' }
  if (status === 403) return { message: serverMsg || 'Your account has been suspended.' }
  if (status === 404) return { message: serverMsg || 'No account found with that email address.', field: 'email' }
  if (status === 400) return { message: serverMsg || 'Please check your input and try again.', field: null }
  if (status === 409) return { message: serverMsg || 'An account with this email already exists.', field: 'email' }
  if (status === 422) return { message: serverMsg || 'Invalid input. Check all fields and try again.', field: null }
  if (status === 429) return { message: serverMsg || 'Too many requests. Please wait a moment.', field: null }
  if (status >= 500) return { message: 'Server error. Please try again in a moment.', field: null }

  return { message: serverMsg || 'Something went wrong. Please try again.', field: null }
}

export function useAuthForm(register) {
  const { login } = useAuth()
  const { state } = useLocation()
  const navigate = useNavigate()

  const [form, setForm] = useState(register ? { name: '', email: '', password: '' } : { email: '', password: '' })
  const [error, setError] = useState('')
  const [fieldError, setFieldError] = useState(null)  // 'name' | 'email' | 'password' | null
  const [loading, setLoading] = useState(false)

  const handleChange = (e) => {
    setForm({ ...form, [e.target.name]: e.target.value })
    setError('')
    setFieldError(null)
  }

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (loading) return
    if (register && new TextEncoder().encode(form.password).length > 72) {
      setFieldError('password')
      setError('Use a password of at most 72 UTF-8 bytes.')
      return
    }
    setError('')
    setFieldError(null)
    setLoading(true)
    setForm(current => ({ ...current, password: '' }))
    try {
      const res = await (register ? signup : signIn)(form)
      login(res.data.token, res.data.user)
      const from = state?.from
      const protectedPath = typeof from === 'string' && /^\/dashboard(?:[/?#]|$)/.test(from)
      navigate(protectedPath ? from : '/dashboard', { replace: true })
    } catch (err) {
      const { message, field } = parseError(err)
      setError(message)
      setFieldError(field)
    } finally {
      setLoading(false)
    }
  }

  return { form, loading, error, fieldError, handleChange, handleSubmit }
}
