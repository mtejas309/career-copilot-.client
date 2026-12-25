import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/authContextValue'
import LoadingScreen from '../../shared/ui/LoadingScreen'
import Button from '../../shared/ui/Button'
import { ErrorState } from '../../shared/ui/Feedback'

export default function ProtectedRoute({ children }) {
  const location = useLocation()
  const { user, loading, error, retry, logout } = useAuth()
  if (loading) return <LoadingScreen />
  if (error) return (
    <main className="mx-auto max-w-lg space-y-4 p-8">
      <ErrorState>{error}</ErrorState>
      <div className="flex gap-3">
        <Button onClick={() => retry()}>Retry session</Button>
        <Button variant="secondary" onClick={logout}>Sign out</Button>
      </div>
    </main>
  )
  const from = location.pathname + location.search + location.hash
  return user?.id ? children : <Navigate to="/login" state={{ from }} replace />
}
