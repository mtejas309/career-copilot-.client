import LoadingScreen from '../../shared/ui/LoadingScreen'
import { Navigate } from 'react-router-dom'
import { useAuth } from '../../context/authContextValue'

export default function AdminRoute({ children }) {
  const { user, loading, error } = useAuth()

  if (loading) return <LoadingScreen />

  if (error || !user?.id) return <Navigate to="/login" replace />
  if (user.role !== 'admin') return <Navigate to="/dashboard" replace />

  return children
}
