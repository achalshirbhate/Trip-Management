import { useState, useEffect } from 'react'
import {
  Bell,
  CheckCircle,
  XCircle,
  Info,
  Trash2,
  Loader2,
  AlertCircle,
  AlertTriangle,
  CheckCheck,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react'
import { toast } from 'react-toastify'
import { notificationsAPI } from '../../api/index'
import { useAuth } from '../../context/AuthContext'

const TYPE_CONFIG = {
  booking_confirmed: { icon: CheckCircle, color: 'text-green-500', bg: 'bg-green-50', label: 'Booking Confirmed' },
  payment_confirmed: { icon: CheckCircle, color: 'text-green-500', bg: 'bg-green-50', label: 'Payment Confirmed' },
  booking_cancelled: { icon: XCircle, color: 'text-red-500', bg: 'bg-red-50', label: 'Booking Cancelled' },
  payment_failed: { icon: AlertTriangle, color: 'text-amber-500', bg: 'bg-amber-50', label: 'Payment Failed' },
  default: { icon: Info, color: 'text-sky-500', bg: 'bg-sky-50', label: 'Notification' },
}

export default function Notifications() {
  const { setUnreadCount } = useAuth()
  const [notifications, setNotifications] = useState([])
  const [localUnread, setLocalUnread] = useState(0)
  const [filter, setFilter] = useState('all')
  const [page, setPage] = useState(1)
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 20, pages: 1 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [markingAll, setMarkingAll] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  async function loadNotifications(targetPage = page, targetFilter = filter) {
    setLoading(true)
    setError(null)
    try {
      const params = { page: targetPage, limit: 20 }
      if (targetFilter === 'unread') params.isRead = 'false'
      const res = await notificationsAPI.getAll(params)
      const list = res.data?.data ?? []
      const unread = res.data?.unreadCount ?? 0
      setNotifications(Array.isArray(list) ? list : [])
      setLocalUnread(unread)
      setUnreadCount(unread)
      if (res.data?.pagination) setPagination(res.data.pagination)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load notifications.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const params = { page, limit: 20 }
        if (filter === 'unread') params.isRead = 'false'
        const res = await notificationsAPI.getAll(params)
        if (!active) return
        const list = res.data?.data ?? []
        const unread = res.data?.unreadCount ?? 0
        setNotifications(Array.isArray(list) ? list : [])
        setLocalUnread(unread)
        setUnreadCount(unread)
        if (res.data?.pagination) setPagination(res.data.pagination)
      } catch (err) {
        if (!active) return
        setError(err.response?.data?.message || 'Failed to load notifications.')
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => { active = false }
  }, [page, filter, setUnreadCount])

  async function markRead(notification) {
    if (notification.isRead) return
    try {
      const res = await notificationsAPI.markRead(notification._id)
      const unread = res.data?.unreadCount ?? Math.max(0, localUnread - 1)
      setLocalUnread(unread)
      setUnreadCount(unread)
      if (filter === 'unread') {
        setNotifications((ns) => ns.filter((n) => n._id !== notification._id))
      } else {
        setNotifications((ns) =>
          ns.map((n) => (n._id === notification._id ? { ...n, isRead: true } : n))
        )
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to mark notification as read')
    }
  }

  async function markAllRead() {
    setMarkingAll(true)
    try {
      await notificationsAPI.markAllRead()
      setLocalUnread(0)
      setUnreadCount(0)
      if (filter === 'unread') {
        setNotifications([])
      } else {
        setNotifications((ns) => ns.map((n) => ({ ...n, isRead: true })))
      }
      toast.success('All notifications marked as read')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to mark all notifications as read')
    } finally {
      setMarkingAll(false)
    }
  }

  async function deleteNotification(id) {
    setDeletingId(id)
    try {
      const res = await notificationsAPI.delete(id)
      const unread = res.data?.unreadCount ?? localUnread
      setLocalUnread(unread)
      setUnreadCount(unread)
      setNotifications((ns) => ns.filter((n) => n._id !== id))
      setPagination((p) => ({ ...p, total: Math.max(0, (p.total || 1) - 1) }))
      toast.success('Notification deleted')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete notification')
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <div className="min-h-screen bg-sky-50/50 py-10">
      <div className="max-w-3xl mx-auto px-4">
        <div className="flex flex-col sm:flex-row sm:justify-between sm:items-center gap-4 mb-6">
          <div>
            <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-3">
              <Bell className="w-8 h-8 text-sky-500" /> Notifications
              {localUnread > 0 && (
                <span className="bg-sky-500 text-white text-sm font-bold min-w-[28px] h-7 px-2 rounded-full flex items-center justify-center">
                  {localUnread}
                </span>
              )}
            </h1>
            <p className="text-slate-500 mt-1">
              {loading ? 'Loading notifications...' : `${pagination.total ?? notifications.length} notifications`}
            </p>
          </div>
          {localUnread > 0 && (
            <button
              onClick={markAllRead}
              disabled={markingAll}
              className="text-sky-600 font-medium text-sm hover:text-sky-700 border border-sky-200 bg-white hover:bg-sky-50 disabled:opacity-50 px-4 py-2 rounded-xl transition-colors flex items-center gap-2 self-start sm:self-auto"
            >
              {markingAll ? <Loader2 className="w-4 h-4 animate-spin" /> : <CheckCheck className="w-4 h-4" />}
              Mark all read
            </button>
          )}
        </div>

        {/* Filter tabs */}
        <div className="flex gap-2 mb-6 bg-white rounded-xl border border-sky-100 p-1 shadow-sm w-fit">
          {[
            { key: 'all', label: 'All' },
            { key: 'unread', label: `Unread (${localUnread})` },
          ].map((t) => (
            <button
              key={t.key}
              onClick={() => { setFilter(t.key); setPage(1); setLoading(true) }}
              className={`px-4 py-1.5 rounded-lg font-semibold text-sm transition-colors ${
                filter === t.key ? 'bg-sky-500 text-white shadow-sm' : 'text-slate-500 hover:text-sky-600'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>

        {loading && (
          <div className="flex justify-center py-20">
            <Loader2 className="w-10 h-10 text-sky-400 animate-spin" />
          </div>
        )}

        {!loading && error && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center">
            <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-2" />
            <p className="text-red-700 font-medium mb-4">{error}</p>
            <button
              onClick={() => loadNotifications(page, filter)}
              className="bg-red-600 hover:bg-red-700 text-white text-sm font-medium px-5 py-2 rounded-xl"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && notifications.length === 0 && (
          <div className="text-center py-20 bg-white rounded-2xl border border-sky-100">
            <Bell className="w-16 h-16 text-sky-200 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-slate-700 mb-2">All caught up!</h3>
            <p className="text-slate-500">
              {filter === 'unread' ? 'No unread notifications.' : 'No notifications at the moment.'}
            </p>
          </div>
        )}

        {!loading && !error && notifications.length > 0 && (
          <>
            <div className="space-y-3">
              {notifications.map((notification) => {
                const cfg = TYPE_CONFIG[notification.type] || TYPE_CONFIG.default
                const Icon = cfg.icon
                return (
                  <div
                    key={notification._id}
                    onClick={() => markRead(notification)}
                    className={`bg-white rounded-2xl border shadow-sm p-5 cursor-pointer transition-all hover:shadow-md ${
                      notification.isRead ? 'border-slate-100 opacity-80' : 'border-sky-200 ring-1 ring-sky-100'
                    }`}
                  >
                    <div className="flex items-start gap-4">
                      <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${cfg.bg}`}>
                        <Icon className={`w-5 h-5 ${cfg.color}`} />
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                            {cfg.label}
                          </span>
                          {!notification.isRead && (
                            <span className="text-[10px] font-bold bg-sky-100 text-sky-700 px-2 py-0.5 rounded-full">
                              New
                            </span>
                          )}
                        </div>
                        <p
                          className={`text-sm leading-relaxed ${
                            notification.isRead ? 'text-slate-500' : 'text-slate-800 font-medium'
                          }`}
                        >
                          {notification.message}
                        </p>
                        <p className="text-xs text-slate-400 mt-1.5">
                          {new Date(notification.createdAt).toLocaleString('en-US', {
                            month: 'short',
                            day: 'numeric',
                            year: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                        </p>
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        {!notification.isRead && <span className="w-2.5 h-2.5 bg-sky-500 rounded-full" />}
                        <button
                          onClick={(e) => {
                            e.stopPropagation()
                            deleteNotification(notification._id)
                          }}
                          disabled={deletingId === notification._id}
                          aria-label="Delete notification"
                          className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          {deletingId === notification._id ? (
                            <Loader2 className="w-4 h-4 animate-spin" />
                          ) : (
                            <Trash2 className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {pagination.pages > 1 && (
              <div className="flex items-center justify-center gap-3 mt-8">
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
      </div>
    </div>
  )
}
