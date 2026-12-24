import { Navigate } from 'react-router-dom'
import { useAuth } from '../context/authContextValue'
import LoadingScreen from './LoadingScreen'

export default function ProtectedRoute({ children }) {
  const { user, loading } = useAuth()

  if (loading) return <LoadingScreen />

  return user ? children : <Navigate to="/login" replace />
}
