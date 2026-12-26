import { useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { adminStats, adminUsers, deleteUser, updateUserRole, getUserDetail } from '../../api/admin'
import { useToast } from '../../hooks/useToast'

export function useAdminUsers(fullList) {
  const notify = useToast()
  const [pendingDelete, setPendingDelete] = useState(null)
  const [requestedPage, setPage] = useState(1)
  const statsQuery = useQuery(adminStats)
  const stats = statsQuery.data
  const count = Math.max(1, Math.ceil((stats?.totalUsers ?? 0) / 20))
  const page = stats ? Math.min(requestedPage, count) : 1
  // Search and continuous scrolling need the full array until server-side filtering exists.
  const list = useQuery(adminUsers(fullList ? null : page, 20))
  const users = list.data ?? []
  const pagination = fullList ? null : { page, count, setPage, items: users }
  const [selectedUser, setSelectedUser] = useState(null)
  const [modalLoading, setModalLoading] = useState(false)
  const [actionLoading, setActionLoading] = useState(null)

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
    stats, users, pagination, loading: statsQuery.isPending, fetchingRows: list.isPending,
    error: statsQuery.error ? 'Unable to load statistics. Refresh to try again.' : '',
    listError: list.error, retryList: list.refetch, selectedUser, setSelectedUser, modalLoading, actionLoading,
    pendingDelete, setPendingDelete, handleViewUser, handleDelete, handleRoleToggle,
  }
}
