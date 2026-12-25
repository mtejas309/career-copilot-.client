import WindowedTable from '../../shared/ui/WindowedTable'
import RoleBadge from './RoleBadge'
import { useMemo, useState } from 'react'
import { useAdminUsers } from './useAdminUsers'
import { filterUsers } from './filterUsers'
import DataTable from '../../shared/ui/DataTable'
import SearchField from '../../shared/ui/SearchField'
import ConfirmDialog from '../../shared/ui/ConfirmDialog'
import { ErrorState } from '../../shared/ui/Feedback'
import AdminUserModal from './AdminUserModal'
import { m as motion } from 'framer-motion'
import { SkeletonStatCard, SkeletonTableRow } from '../../shared/ui/Skeleton'

function StatCard({ label, value, icon, index }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay: index * 0.07 }}
      className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl p-6"
    >
      <div className="flex items-center justify-between mb-3">
        <span className="text-gray-500 dark:text-gray-400 text-sm">{label}</span>
        <span className="text-2xl">{icon}</span>
      </div>
      <p className="text-3xl font-bold text-gray-900 dark:text-white">{value ?? '—'}</p>
    </motion.div>
  )
}

export default function AdminDashboard() {
  const [continuous, setContinuous] = useState(false)
  const [search, setSearch] = useState('')
  const {
    stats, users, loading, error, pagination, fetchingRows, listError, retryList, selectedUser, setSelectedUser, modalLoading, actionLoading,
    pendingDelete, setPendingDelete, handleViewUser, handleDelete, handleRoleToggle,
  } = useAdminUsers(continuous || Boolean(search.trim()))

  const rows = useMemo(() => filterUsers(users, search), [users, search])
  const Table = continuous && rows.length > 20 ? WindowedTable : DataTable

  if (error) return <div className="p-4 sm:p-8"><ErrorState>{error}</ErrorState></div>
  if (loading) {
    return (
      <div className="p-4 sm:p-8">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
          {[1, 2, 3, 4].map((i) => <SkeletonStatCard key={i} />)}
        </div>
        <div className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800">
            <div className="animate-pulse bg-gray-200 dark:bg-gray-800 rounded h-4 w-24" />
          </div>
          <table className="w-full">
            <tbody>
              {[1, 2, 3, 4, 5].map((i) => <SkeletonTableRow key={i} />)}
            </tbody>
          </table>
        </div>
      </div>
    )
  }

  return (
    <div className="p-4 sm:p-8">
      <div className="mb-8">
        <p className="text-gray-500 dark:text-gray-400 text-sm">Manage users and monitor platform usage.</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-10">
        <StatCard label="Total Users" value={stats?.totalUsers} icon="👥" index={0} />
        <StatCard label="Resumes" value={stats?.totalResumes} icon="📄" index={1} />
        <StatCard label="Roadmaps" value={stats?.totalRoadmaps} icon="🗺️" index={2} />
        <StatCard label="Chat Messages" value={stats?.totalMessages} icon="💬" index={3} />
      </div>

      {/* Users Table */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.3 }}
        className="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 rounded-2xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-800 flex items-center justify-between">
          <h2 className="text-gray-900 dark:text-white font-semibold">All Users</h2>
          <span className="text-gray-500 text-sm">{stats.totalUsers} total</span>
        </div>

        <div className="px-6 py-4">
          <SearchField label="Search users" placeholder="Name, email or role"
            onSearch={setSearch} />
          {(continuous || stats.totalUsers > 20) && (
            <label className="mt-3 flex items-center gap-2 text-sm">
              <input type="checkbox" checked={continuous} onChange={event => setContinuous(event.target.checked)} />
              Continuous scrolling
            </label>
          )}
        </div>
        {listError ? (
          <ErrorState>Unable to load users. <button className="underline" onClick={() => retryList()}>Retry</button></ErrorState>
        ) : fetchingRows ? (
          <p role="status" className="px-6 py-10">Loading users...</p>
        ) : <Table pagination={pagination} key={search} label="Users" empty="No users found."
          headers={['User', 'Role', 'Resumes', 'Roadmaps', 'Messages', 'Joined', 'Actions']}
          rows={rows}
          renderRow={(u, index) => (
            <tr aria-rowindex={Table === WindowedTable ? index + 2 : undefined} key={u.id} className="border-b border-gray-100 dark:border-gray-800/50 hover:bg-gray-50 dark:hover:bg-gray-800/30 transition-colors">
              <td className="px-6 py-4">
                <div>
                  <p className="text-gray-900 dark:text-white font-medium">{u.name}</p>
                  <p className="text-gray-500 text-xs">{u.email}</p>
                </div>
              </td>
              <td className="px-6 py-4">
                <RoleBadge role={u.role} />
              </td>
              <td className="px-6 py-4 text-gray-600 dark:text-gray-300">{u._count?.resumes ?? 0}</td>
              <td className="px-6 py-4 text-gray-600 dark:text-gray-300">{u._count?.roadmaps ?? 0}</td>
              <td className="px-6 py-4 text-gray-600 dark:text-gray-300">{u._count?.chatMessages ?? 0}</td>
              <td className="px-6 py-4 text-gray-500 text-xs">
                {new Date(u.createdAt).toLocaleDateString()}
              </td>
              <td className="px-6 py-4">
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => handleViewUser(u.id)}
                    disabled={modalLoading || Boolean(actionLoading)}
                    className="text-xs text-violet-600 dark:text-violet-400 hover:text-violet-700 dark:hover:text-violet-300 transition-colors"
                  >
                    View
                  </button>
                  <span className="text-gray-300 dark:text-gray-700">·</span>
                  <button
                    onClick={() => handleRoleToggle(u.id, u.role)}
                    disabled={modalLoading || Boolean(actionLoading)}
                    className="text-xs text-blue-500 dark:text-blue-400 hover:text-blue-600 dark:hover:text-blue-300 disabled:opacity-40 transition-colors"
                  >
                    {actionLoading === `role-${u.id}` ? '…' : u.role === 'admin' ? 'Demote' : 'Promote'}
                  </button>
                  <span className="text-gray-300 dark:text-gray-700">·</span>
                  <button
                    onClick={() => setPendingDelete(u.id)}
                    disabled={modalLoading || Boolean(actionLoading)}
                    className="text-xs text-red-500 dark:text-red-400 hover:text-red-600 dark:hover:text-red-300 disabled:opacity-40 transition-colors"
                  >
                    {actionLoading === `delete-${u.id}` ? '…' : 'Delete'}
                  </button>
                </div>
              </td>
            </tr>
          )}
        />}
      </motion.div>

      {pendingDelete !== null && (
        <ConfirmDialog title="Delete user?" confirmLabel="Delete user" busy={Boolean(actionLoading)}
          onCancel={() => setPendingDelete(null)} onConfirm={() => handleDelete(pendingDelete)}>
          Delete {users.find(user => user.id === pendingDelete)?.email} and all their data? This cannot be undone.
        </ConfirmDialog>
      )}

      {selectedUser && (
        <AdminUserModal
          user={selectedUser}
          onClose={() => setSelectedUser(null)}
          onDelete={setPendingDelete}
          onRoleToggle={handleRoleToggle}
          actionLoading={actionLoading}
        />
      )}
    </div>
  )
}
