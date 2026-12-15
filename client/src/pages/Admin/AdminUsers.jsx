import { useState, useEffect, useCallback } from 'react'
import {
  Users,
  CheckCircle,
  XCircle,
  Shield,
  User,
  Search,
  Loader2,
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  Eye,
  X,
} from 'lucide-react'
import { toast } from 'react-toastify'
import { adminAPI } from '../../api/index'
import { useAuth } from '../../context/AuthContext'

export default function AdminUsers() {
  const { user: currentAdmin } = useAuth()

  const [users, setUsers] = useState([])
  const [counts, setCounts] = useState({ total: 0, active: 0, inactive: 0, admins: 0 })
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 10, pages: 1 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [searchInput, setSearchInput] = useState('')
  const [q, setQ] = useState('')
  const [roleFilter, setRoleFilter] = useState('')
  const [statusFilter, setStatusFilter] = useState('')
  const [page, setPage] = useState(1)
  const [togglingId, setTogglingId] = useState(null)

  // Detail modal
  const [selectedUser, setSelectedUser] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)

  const fetchUsers = useCallback(async (paramsOverride = null) => {
    setLoading(true)
    setError(null)
    try {
      const params = paramsOverride || {
        page,
        limit: 10,
        ...(q ? { q } : {}),
        ...(roleFilter ? { role: roleFilter } : {}),
        ...(statusFilter !== '' ? { isActive: statusFilter } : {}),
      }
      const res = await adminAPI.getUsers(params)
      setUsers(res.data?.data ?? [])
      if (res.data?.counts) setCounts(res.data.counts)
      if (res.data?.pagination) setPagination(res.data.pagination)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load users.')
      setUsers([])
    } finally {
      setLoading(false)
    }
  }, [page, q, roleFilter, statusFilter])

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const res = await adminAPI.getUsers({
          page,
          limit: 10,
          ...(q ? { q } : {}),
          ...(roleFilter ? { role: roleFilter } : {}),
          ...(statusFilter !== '' ? { isActive: statusFilter } : {}),
        })
        if (!active) return
        setUsers(res.data?.data ?? [])
        if (res.data?.counts) setCounts(res.data.counts)
        if (res.data?.pagination) setPagination(res.data.pagination)
      } catch (err) {
        if (!active) return
        setError(err.response?.data?.message || 'Failed to load users.')
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => { active = false }
  }, [page, q, roleFilter, statusFilter])

  function handleSearchSubmit(e) {
    e.preventDefault()
    setPage(1)
    setLoading(true)
    setQ(searchInput.trim())
  }

  async function toggleStatus(targetUser) {
    const nextActive = !targetUser.isActive
    const actionLabel = nextActive ? 'activate' : 'deactivate'
    if (!window.confirm(`Are you sure you want to ${actionLabel} "${targetUser.fullName}" (${targetUser.email})?`)) {
      return
    }

    setTogglingId(targetUser._id)
    try {
      const res = await adminAPI.updateUserStatus(targetUser._id, { isActive: nextActive })
      const updated = res.data?.data
      if (updated) {
        setUsers((us) => us.map((u) => (u._id === targetUser._id ? updated : u)))
      }
      setCounts((c) => ({
        ...c,
        active: nextActive ? c.active + 1 : Math.max(0, c.active - 1),
        inactive: nextActive ? Math.max(0, c.inactive - 1) : c.inactive + 1,
      }))
      toast.success(`User ${nextActive ? 'activated' : 'deactivated'} successfully`)
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update user status.')
    } finally {
      setTogglingId(null)
    }
  }

  async function viewUserDetails(targetUser) {
    setSelectedUser(targetUser)
    setDetailLoading(true)
    try {
      const res = await adminAPI.getUserById(targetUser._id)
      setSelectedUser(res.data?.data ?? targetUser)
    } catch {
      // Keep basic info if detail fetch fails
    } finally {
      setDetailLoading(false)
    }
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Users</h1>
        <p className="text-slate-500 text-sm mt-1">
          {counts.total} registered users · {counts.active} active
        </p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Users', value: counts.total, color: 'text-sky-600' },
          { label: 'Active', value: counts.active, color: 'text-green-600' },
          { label: 'Inactive', value: counts.inactive, color: 'text-red-500' },
          { label: 'Admins', value: counts.admins, color: 'text-purple-600' },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-white rounded-xl border border-sky-100 shadow-sm p-4">
            <div className={`text-2xl font-bold ${color}`}>{value}</div>
            <div className="text-slate-500 text-xs mt-1">{label}</div>
          </div>
        ))}
      </div>

      {/* Search & filters */}
      <form
        onSubmit={handleSearchSubmit}
        className="bg-white rounded-2xl border border-sky-100 shadow-sm p-4 mb-6 grid grid-cols-1 sm:grid-cols-4 gap-3"
      >
        <div className="sm:col-span-2 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search by name or email..."
            className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-sky-400"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => { setRoleFilter(e.target.value); setPage(1); setLoading(true) }}
          className="border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-sky-400 bg-white"
        >
          <option value="">All Roles</option>
          <option value="user">User</option>
          <option value="admin">Admin</option>
        </select>
        <div className="flex gap-2">
          <select
            value={statusFilter}
            onChange={(e) => { setStatusFilter(e.target.value); setPage(1); setLoading(true) }}
            className="flex-1 border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-sky-400 bg-white"
          >
            <option value="">All Statuses</option>
            <option value="true">Active</option>
            <option value="false">Inactive</option>
          </select>
          <button
            type="submit"
            className="bg-sky-500 hover:bg-sky-600 text-white font-semibold px-4 py-2 rounded-xl text-sm transition-colors"
          >
            Filter
          </button>
        </div>
      </form>

      {loading && (
        <div className="flex justify-center py-16">
          <Loader2 className="w-8 h-8 text-sky-400 animate-spin" />
        </div>
      )}

      {error && !loading && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center">
          <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-2" />
          <p className="text-red-700 font-medium mb-4">{error}</p>
          <button
            onClick={() => fetchUsers()}
            className="bg-red-600 hover:bg-red-700 text-white text-sm font-medium px-5 py-2 rounded-xl"
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="bg-white rounded-2xl border border-sky-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-sky-50 text-slate-500 text-xs uppercase">
                  <tr>
                    <th className="px-5 py-3 text-left">User</th>
                    <th className="px-5 py-3 text-left hidden md:table-cell">Email</th>
                    <th className="px-5 py-3 text-left hidden lg:table-cell">Joined</th>
                    <th className="px-5 py-3 text-left">Role</th>
                    <th className="px-5 py-3 text-left">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sky-50">
                  {users.map((u) => {
                    const isSelf = currentAdmin?._id === u._id
                    return (
                      <tr key={u._id} className="hover:bg-sky-50/50 transition-colors">
                        <td className="px-5 py-4">
                          <div className="flex items-center gap-3">
                            <div className="w-9 h-9 bg-sky-100 rounded-full flex items-center justify-center text-sky-600 font-bold text-sm shrink-0">
                              {u.fullName?.[0]?.toUpperCase() || 'U'}
                            </div>
                            <div className="min-w-0">
                              <span className="font-medium text-slate-800 block truncate">{u.fullName}</span>
                              <span className="text-xs text-slate-400 md:hidden block truncate">{u.email}</span>
                            </div>
                          </div>
                        </td>
                        <td className="px-5 py-4 text-slate-500 hidden md:table-cell">{u.email}</td>
                        <td className="px-5 py-4 text-slate-500 hidden lg:table-cell">
                          {new Date(u.createdAt).toLocaleDateString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                          })}
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full ${
                              u.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-sky-100 text-sky-700'
                            }`}
                          >
                            {u.role === 'admin' ? <Shield className="w-3 h-3" /> : <User className="w-3 h-3" />} {u.role}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <span
                            className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full ${
                              u.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'
                            }`}
                          >
                            {u.isActive ? <CheckCircle className="w-3 h-3" /> : <XCircle className="w-3 h-3" />}
                            {u.isActive ? 'Active' : 'Inactive'}
                          </span>
                        </td>
                        <td className="px-5 py-4">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              onClick={() => viewUserDetails(u)}
                              aria-label={`View ${u.fullName}`}
                              className="p-1.5 text-slate-400 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition-colors"
                            >
                              <Eye className="w-4 h-4" />
                            </button>
                            {!isSelf && (
                              <button
                                onClick={() => toggleStatus(u)}
                                disabled={togglingId === u._id}
                                className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors disabled:opacity-50 ${
                                  u.isActive
                                    ? 'bg-red-50 text-red-600 hover:bg-red-100'
                                    : 'bg-green-50 text-green-600 hover:bg-green-100'
                                }`}
                              >
                                {togglingId === u._id ? 'Updating...' : u.isActive ? 'Deactivate' : 'Activate'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    )
                  })}
                  {users.length === 0 && (
                    <tr>
                      <td colSpan={6} className="px-5 py-12 text-center text-slate-400">
                        <Users className="w-10 h-10 text-sky-200 mx-auto mb-2" />
                        No users match your filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {pagination.pages > 1 && (
            <div className="flex items-center justify-center gap-3 mt-6">
              <button
                onClick={() => { setPage((p) => Math.max(1, p - 1)); setLoading(true) }}
                disabled={page <= 1}
                className="flex items-center gap-1 px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:border-sky-400 disabled:opacity-40 text-sm font-medium"
              >
                <ChevronLeft className="w-4 h-4" /> Previous
              </button>
              <span className="text-sm text-slate-600 font-medium">
                Page {page} of {pagination.pages}
              </span>
              <button
                onClick={() => { setPage((p) => Math.min(pagination.pages, p + 1)); setLoading(true) }}
                disabled={page >= pagination.pages}
                className="flex items-center gap-1 px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:border-sky-400 disabled:opacity-40 text-sm font-medium"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}

      {/* User Detail Modal */}
      {selectedUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-sky-100 shadow-2xl max-w-md w-full p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-800">{selectedUser.fullName}</h2>
                <p className="text-sm text-slate-500">{selectedUser.email}</p>
              </div>
              <button
                onClick={() => setSelectedUser(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {detailLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-6 h-6 text-sky-500 animate-spin" />
              </div>
            ) : (
              <div className="space-y-3 text-sm">
                <div className="flex justify-between"><span className="text-slate-500">Phone</span><span className="font-medium">{selectedUser.phone || '—'}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Role</span><span className="font-medium capitalize">{selectedUser.role}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Status</span><span className="font-medium">{selectedUser.isActive ? 'Active' : 'Inactive'}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Registered</span><span className="font-medium">{new Date(selectedUser.createdAt).toLocaleDateString()}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Trips</span><span className="font-semibold text-sky-600">{selectedUser.tripsCount ?? '—'}</span></div>
                <div className="flex justify-between"><span className="text-slate-500">Bookings</span><span className="font-semibold text-sky-600">{selectedUser.bookingsCount ?? '—'}</span></div>
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
