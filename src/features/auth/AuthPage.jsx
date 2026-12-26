import BrandMark, { Wordmark } from '../../shared/ui/BrandMark'
import PasswordField from './PasswordField'
import { Link } from 'react-router-dom'
import { m as motion } from 'framer-motion'
import Button from '../../shared/ui/Button'
import FormField from '../../shared/ui/FormField'
import { ErrorState } from '../../shared/ui/Feedback'
import { useAuthForm } from './useAuthForm'

export default function AuthPage({ register = false }) {
  const { form, loading, error, fieldError, handleChange, handleSubmit } = useAuthForm(register)
  const field = name => ({
    name, value: form[name], onChange: handleChange, required: true, disabled: loading,
    invalid: fieldError === name, 'aria-describedby': fieldError === name && error ? 'auth-error' : undefined,
  })

  return (
    <div className="min-h-dvh bg-linear-to-br from-violet-50 via-white to-indigo-50 dark:from-gray-950 dark:via-gray-950 dark:to-indigo-950 py-8 dark:bg-gray-950 flex items-center justify-center px-4 transition-colors duration-300">
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.3 }}
        className="w-full max-w-md"
      >
        <div className="text-center mb-8">
          <Link to="/" className="inline-flex items-center gap-2 text-gray-900 dark:text-white font-bold text-2xl mb-6">
            <BrandMark size={44} />
            <Wordmark />
          </Link>
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{register ? 'Create your account' : 'Welcome back'}</h1>
          <p className="text-gray-500 dark:text-gray-400 mt-2">{register ? 'Start your AI-powered career journey' : 'Log in to continue your journey'}</p>
        </div>

        <div className="surface p-5 shadow-xl shadow-violet-900/5 sm:p-8">
          <form onSubmit={handleSubmit} className="space-y-5">
            {error && <ErrorState id="auth-error">{error}</ErrorState>}
            {register && (
              <FormField {...field('name')} label="Full Name" type="text" placeholder="John Doe" autoComplete="name" />
            )}
            <FormField {...field('email')} label="Email" type="email" placeholder="you@example.com" autoComplete="email">
              {register && fieldError === 'email' && (
                <Link to="/login" className="text-sm underline">Log in instead →</Link>
              )}
            </FormField>
            <PasswordField key={String(loading)} {...field('password')} register={register} />
            <Button type="submit" busy={loading} className="w-full">
              {loading
                ? (register ? 'Creating account…' : 'Logging in…')
                : (register ? 'Create Account →' : 'Log In →')}
            </Button>
          </form>
        </div>
        <p className="mt-6 text-center text-sm text-gray-500">
          {register ? 'Already have an account? ' : "Don't have an account? "}
          <Link to={register ? '/login' : '/signup'} className="text-brand hover:underline dark:text-violet-400">
            {register ? 'Log in' : 'Sign up free'}
          </Link>
        </p>
      </motion.div>
    </div>
  )
}
