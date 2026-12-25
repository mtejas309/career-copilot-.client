import { Navigate, useLocation } from 'react-router-dom'
import { useAuth } from '../../context/authContextValue'
import LoadingScreen from '../../shared/ui/LoadingScreen'

export default function ProtectedRoute({ children }) {
  const location = useLocation()
  const { user, loading } = useAuth()

  if (loading) return <LoadingScreen />

  return user ? children : <Navigate to="/login" state={{ from: location.pathname }} replace />
}
