import { useState, useEffect } from 'react'
import { getStats, getUsers, deleteUser, updateUserRole, getUserDetail } from '../../api/admin'
import { useToast } from '../../hooks/useToast'

export function useAdminUsers() {
  const notify = useToast()
  const [error, setError] = useState('')
  const [pendingDelete, setPendingDelete] = useState(null)
  const [stats, setStats] = useState(null)
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedUser, setSelectedUser] = useState(null)
  const [modalLoading, setModalLoading] = useState(false)
  const [actionLoading, setActionLoading] = useState(null)

  useEffect(() => {
    const controller = new AbortController()
    let active = true
    Promise.all([getStats(controller.signal), getUsers(controller.signal)])
      .then(([sRes, uRes]) => {
        if (!active) return
        setStats(sRes.data)
        setUsers(uRes.data)
      })
      .catch(() => { if (active) setError('Unable to load users. Refresh to try again.') })
      .finally(() => { if (active) setLoading(false) })
    return () => {
      active = false
      controller.abort()
    }
  }, [])

  const handleViewUser = async (id) => {
    setModalLoading(true)
    try {
      const res = await getUserDetail(id)
      setSelectedUser(res.data)
    } catch {
      notify('Unable to load user details.', 'error')
    } finally {
      setModalLoading(false)
    }
  }

  const handleDelete = async (id) => {
    setActionLoading(`delete-${id}`)
    try {
      await deleteUser(id)
      setUsers((prev) => prev.filter((u) => u.id !== id))
      if (selectedUser?.id === id) setSelectedUser(null)
      notify('User deleted.')
    } catch {
      setSelectedUser(null)
      notify('Unable to delete user.', 'error')
    } finally {
      setPendingDelete(null)
      setActionLoading(null)
    }
  }

  const handleRoleToggle = async (id, currentRole) => {
    const newRole = currentRole === 'admin' ? 'user' : 'admin'
    setActionLoading(`role-${id}`)
    try {
      const res = await updateUserRole(id, newRole)
      setUsers((prev) => prev.map((u) => (u.id === id ? { ...u, role: res.data.role } : u)))
      setSelectedUser(prev => prev?.id === id ? { ...prev, role: res.data.role } : prev)
      notify('User role updated.')
    } catch {
      setSelectedUser(null)
      notify('Unable to update user role.', 'error')
    } finally {
      setActionLoading(null)
    }
  }

  return {
    stats, users, loading, error, selectedUser, setSelectedUser, modalLoading, actionLoading,
    pendingDelete, setPendingDelete, handleViewUser, handleDelete, handleRoleToggle,
  }
}
