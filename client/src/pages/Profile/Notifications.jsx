import { useState } from 'react'
import { Bell, CheckCircle, XCircle, Info, Trash2 } from 'lucide-react'
import { toast } from 'react-toastify'

const MOCK_NOTIFICATIONS = [
  { id: '1', message: 'Your booking at Le Grand Paris Hotel has been confirmed. Confirmation: WW-20250001', type: 'booking_confirmed', isRead: false, createdAt: '2025-07-10T10:00:00' },
  { id: '2', message: 'Your flight Air France LHR→CDG has been confirmed. Confirmation: WW-20250002', type: 'booking_confirmed', isRead: false, createdAt: '2025-07-10T10:05:00' },
  { id: '3', message: 'Your booking at Tokyo Skyline Hotel has been cancelled.', type: 'booking_cancelled', isRead: true, createdAt: '2025-06-20T14:30:00' },
  { id: '4', message: 'Your Bali Ubud Resort booking is confirmed! Check-in Sep 5.', type: 'booking_confirmed', isRead: true, createdAt: '2025-07-01T09:00:00' },
]

const TYPE_CONFIG = {
  booking_confirmed: { icon: CheckCircle, color: 'text-green-500', bg: 'bg-green-50' },
  booking_cancelled: { icon: XCircle, color: 'text-red-500', bg: 'bg-red-50' },
  default: { icon: Info, color: 'text-sky-500', bg: 'bg-sky-50' },
}

export default function Notifications() {
  const [notifications, setNotifications] = useState(MOCK_NOTIFICATIONS)

  function markRead(id) {
    setNotifications(ns => ns.map(n => n.id === id ? { ...n, isRead: true } : n))
  }

  function markAllRead() {
    setNotifications(ns => ns.map(n => ({ ...n, isRead: true })))
    toast.success('All notifications marked as read')
  }

  function deleteNotification(id) {
    setNotifications(ns => ns.filter(n => n.id !== id))
  }

  const unreadCount = notifications.filter(n => !n.isRead).length

  return (
    <div className="min-h-screen bg-sky-50/50 py-10">
      <div className="max-w-3xl mx-auto px-4">
        <div className="flex justify-between items-center mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-800 flex items-center gap-3">
              <Bell className="w-8 h-8 text-sky-500" /> Notifications
              {unreadCount > 0 && <span className="bg-sky-500 text-white text-sm font-bold w-7 h-7 rounded-full flex items-center justify-center">{unreadCount}</span>}
            </h1>
            <p className="text-slate-500 mt-1">{notifications.length} total notifications</p>
          </div>
          {unreadCount > 0 && (
            <button onClick={markAllRead} className="text-sky-600 font-medium text-sm hover:text-sky-700 border border-sky-200 hover:bg-sky-50 px-3 py-2 rounded-lg transition-colors">Mark all read</button>
          )}
        </div>

        {notifications.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-sky-100">
            <Bell className="w-16 h-16 text-sky-200 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-slate-700 mb-2">All caught up!</h3>
            <p className="text-slate-500">No notifications at the moment.</p>
          </div>
        ) : (
          <div className="space-y-3">
            {notifications.map(notification => {
              const cfg = TYPE_CONFIG[notification.type] || TYPE_CONFIG.default
              const Icon = cfg.icon
              return (
                <div
                  key={notification.id}
                  onClick={() => markRead(notification.id)}
                  className={`bg-white rounded-2xl border shadow-sm p-5 cursor-pointer transition-all hover:shadow-md ${notification.isRead ? 'border-slate-100 opacity-75' : 'border-sky-200'}`}
                >
                  <div className="flex items-start gap-4">
                    <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${cfg.bg}`}>
                      <Icon className={`w-5 h-5 ${cfg.color}`} />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className={`text-sm leading-relaxed ${notification.isRead ? 'text-slate-500' : 'text-slate-700 font-medium'}`}>{notification.message}</p>
                      <p className="text-xs text-slate-400 mt-1">{new Date(notification.createdAt).toLocaleString('en-US', { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}</p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      {!notification.isRead && <span className="w-2.5 h-2.5 bg-sky-500 rounded-full" />}
                      <button onClick={e => { e.stopPropagation(); deleteNotification(notification.id) }} className="p-1.5 text-slate-300 hover:text-red-400 hover:bg-red-50 rounded-lg transition-colors">
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
