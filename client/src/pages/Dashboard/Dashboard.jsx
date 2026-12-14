import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { tripsAPI, bookingsAPI, notificationsAPI, userAPI } from '../../api/index'
import {
  Plane,
  MapPin,
  BookOpen,
  Compass,
  Plus,
  ArrowRight,
  Calendar,
  TrendingUp,
  Loader2,
  Bell,
} from 'lucide-react'

const STATUS_BADGE = {
  planning: 'bg-sky-100 text-sky-700',
  upcoming: 'bg-green-100 text-green-700',
  completed: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-red-100 text-red-700',
}

function formatDateRange(dep, ret) {
  if (!dep || !ret) return ''
  const d1 = new Date(dep).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
  const d2 = new Date(ret).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
  return `${d1} – ${d2}`
}

export default function Dashboard() {
  const { user, updateUser, setUnreadCount } = useAuth()
  const navigate = useNavigate()

  const [profileUser, setProfileUser] = useState(user)
  const [trips, setTrips] = useState([])
  const [totalTrips, setTotalTrips] = useState(0)
  const [upcomingBookingsCount, setUpcomingBookingsCount] = useState(0)
  const [notifications, setNotifications] = useState([])
  const [unreadNotifications, setUnreadNotifications] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  async function retryDashboard() {
    setLoading(true)
    setError(null)
    try {
      const [profileRes, tripsRes, bookingsRes, notifRes] = await Promise.all([
        userAPI.getProfile().catch(() => null),
        tripsAPI.getAll({ limit: 50, sortBy: 'createdAt', order: 'desc' }),
        bookingsAPI.getAll({ limit: 100 }).catch(() => ({ data: { data: [] } })),
        notificationsAPI.getAll({ limit: 4 }).catch(() => ({ data: { data: [], unreadCount: 0 } })),
      ])

      const freshUser = profileRes?.data?.user || profileRes?.data?.data
      if (freshUser) {
        setProfileUser(freshUser)
        updateUser(freshUser)
      }

      const tripData = tripsRes.data?.data ?? []
      const tripList = Array.isArray(tripData) ? tripData : []
      setTrips(tripList)
      setTotalTrips(tripsRes.data?.pagination?.total ?? tripList.length)

      const bkData = bookingsRes.data?.data ?? []
      const bkList = Array.isArray(bkData) ? bkData : []
      const upcomingCount = bkList.filter((b) => b.category === 'upcoming').length
      setUpcomingBookingsCount(upcomingCount)

      const notifData = notifRes.data?.data ?? []
      const unread = notifRes.data?.unreadCount ?? 0
      setNotifications(Array.isArray(notifData) ? notifData : [])
      setUnreadNotifications(unread)
      setUnreadCount(unread)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load your dashboard.')
      setTrips([])
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const [profileRes, tripsRes, bookingsRes, notifRes] = await Promise.all([
          userAPI.getProfile().catch(() => null),
          tripsAPI.getAll({ limit: 50, sortBy: 'createdAt', order: 'desc' }),
          bookingsAPI.getAll({ limit: 100 }).catch(() => ({ data: { data: [] } })),
          notificationsAPI.getAll({ limit: 4 }).catch(() => ({ data: { data: [], unreadCount: 0 } })),
        ])
        if (!active) return

        const freshUser = profileRes?.data?.user || profileRes?.data?.data
        if (freshUser) {
          setProfileUser(freshUser)
          updateUser(freshUser)
        }

        const tripData = tripsRes.data?.data ?? []
        const tripList = Array.isArray(tripData) ? tripData : []
        setTrips(tripList)
        setTotalTrips(tripsRes.data?.pagination?.total ?? tripList.length)

        const bkData = bookingsRes.data?.data ?? []
        const bkList = Array.isArray(bkData) ? bkData : []
        setUpcomingBookingsCount(bkList.filter((b) => b.category === 'upcoming').length)

        const notifData = notifRes.data?.data ?? []
        const unread = notifRes.data?.unreadCount ?? 0
        setNotifications(Array.isArray(notifData) ? notifData : [])
        setUnreadNotifications(unread)
        setUnreadCount(unread)
      } catch (err) {
        if (!active) return
        setError(err.response?.data?.message || 'Failed to load your dashboard.')
        setTrips([])
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => { active = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)

  const upcomingTripsCount = trips.filter(
    (t) => t.status !== 'cancelled' && t.status !== 'completed' && new Date(t.returnDate) >= todayStart
  ).length

  const activeUser = profileUser || user
  const stats = [
    { label: 'My Trips', value: loading ? '…' : totalTrips, icon: Plane, color: 'bg-sky-100 text-sky-600', bg: 'bg-sky-50' },
    { label: 'Upcoming Trips', value: loading ? '…' : upcomingTripsCount, icon: Calendar, color: 'bg-green-100 text-green-600', bg: 'bg-green-50' },
    { label: 'Upcoming Bookings', value: loading ? '…' : upcomingBookingsCount, icon: BookOpen, color: 'bg-purple-100 text-purple-600', bg: 'bg-purple-50' },
    { label: 'Saved Places', value: loading ? '…' : (activeUser?.savedDestinations?.length ?? 0), icon: Compass, color: 'bg-amber-100 text-amber-600', bg: 'bg-amber-50' },
  ]

  const recentTrips = trips.slice(0, 5)
  const recentActivity = notifications.length > 0
    ? notifications.map((n) => ({
        id: n._id,
        text: n.message,
        time: n.createdAt
          ? new Date(n.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
          : '',
      }))
    : trips.slice(0, 4).map((t) => ({
        id: t._id,
        text: `Trip ${t.status === 'cancelled' ? 'cancelled' : 'planned'}: ${t.title || t.destinationId?.name || 'Trip'}`,
        time: t.createdAt
          ? new Date(t.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
          : '',
      }))

  return (
    <div className="min-h-screen bg-sky-50/50">
      <div className="max-w-7xl mx-auto px-4 py-10">
        {/* Welcome */}
        <div className="bg-gradient-to-r from-sky-600 to-sky-800 rounded-2xl p-8 mb-8 text-white relative overflow-hidden">
          <div className="absolute right-0 top-0 w-64 h-full opacity-10">
            <Plane className="w-full h-full" />
          </div>
          <div className="relative z-10 flex flex-col md:flex-row md:items-center md:justify-between gap-6">
            <div>
              <p className="text-sky-200 text-sm mb-1">Welcome back,</p>
              <h1 className="text-3xl font-bold mb-2">{activeUser?.fullName || 'Traveler'}</h1>
              <p className="text-sky-200 mb-6">Ready for your next adventure? Let&apos;s make it unforgettable.</p>
              <div className="flex flex-wrap gap-3">
                <button
                  onClick={() => navigate('/trips/new')}
                  className="bg-white text-sky-700 font-bold px-6 py-3 rounded-xl hover:bg-sky-50 transition-colors flex items-center gap-2"
                >
                  <Plus className="w-4 h-4" /> Plan a New Trip
                </button>
                <button
                  onClick={() => navigate('/notifications')}
                  className="bg-white/15 hover:bg-white/25 border border-white/25 text-white font-semibold px-5 py-3 rounded-xl transition-colors flex items-center gap-2"
                >
                  <Bell className="w-4 h-4" />
                  <span>{unreadNotifications} Unread Notification{unreadNotifications !== 1 ? 's' : ''}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          {stats.map(({ label, value, icon: Icon, color, bg }) => (
            <div key={label} className={`${bg} rounded-2xl p-5 border border-white shadow-sm`}>
              <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center mb-3`}>
                <Icon className="w-5 h-5" />
              </div>
              <div className="text-3xl font-bold text-slate-800 mb-1">{value}</div>
              <div className="text-slate-500 text-sm">{label}</div>
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Recent Trips */}
          <div className="lg:col-span-2 bg-white rounded-2xl shadow-sm border border-sky-100 overflow-hidden">
            <div className="flex items-center justify-between p-6 border-b border-sky-50">
              <h2 className="font-bold text-slate-800 text-lg">My Recent Trips</h2>
              <button
                onClick={() => navigate('/trips')}
                className="text-sky-500 text-sm font-medium hover:text-sky-600 flex items-center gap-1"
              >
                View All <ArrowRight className="w-3 h-3" />
              </button>
            </div>

            {loading ? (
              <div className="flex justify-center py-12">
                <Loader2 className="w-8 h-8 text-sky-400 animate-spin" />
              </div>
            ) : error ? (
              <div className="p-6 text-center">
                <p className="text-red-500 text-sm mb-3">{error}</p>
                <button
                  onClick={retryDashboard}
                  className="bg-sky-500 text-white text-sm px-4 py-2 rounded-lg hover:bg-sky-600 transition-colors"
                >
                  Retry
                </button>
              </div>
            ) : recentTrips.length === 0 ? (
              <div className="p-10 text-center">
                <Plane className="w-10 h-10 text-sky-200 mx-auto mb-3" />
                <p className="text-slate-600 font-medium mb-1">No trips planned yet</p>
                <p className="text-slate-400 text-sm mb-4">Create your first trip to see it here.</p>
                <button
                  onClick={() => navigate('/trips/new')}
                  className="bg-sky-500 text-white text-sm font-semibold px-4 py-2 rounded-xl hover:bg-sky-600 transition-colors"
                >
                  Plan a Trip
                </button>
              </div>
            ) : (
              <div className="divide-y divide-sky-50">
                {recentTrips.map((trip) => {
                  const destName = trip.destinationId?.name || 'Destination'
                  const label = trip.title ? `${trip.title} — ${destName}` : destName
                  return (
                    <button
                      key={trip._id}
                      onClick={() => navigate(`/trips/${trip._id}`)}
                      className="w-full flex items-center justify-between p-5 hover:bg-sky-50/50 transition-colors text-left"
                    >
                      <div className="flex items-center gap-4 min-w-0">
                        <div className="w-10 h-10 bg-sky-100 rounded-xl flex items-center justify-center shrink-0">
                          <MapPin className="w-5 h-5 text-sky-600" />
                        </div>
                        <div className="min-w-0">
                          <p className="font-semibold text-slate-800 truncate">{label}</p>
                          <p className="text-slate-500 text-sm">{formatDateRange(trip.departureDate, trip.returnDate)}</p>
                        </div>
                      </div>
                      <div className="text-right shrink-0 ml-3">
                        <span
                          className={`text-xs font-medium px-2 py-1 rounded-full capitalize ${
                            STATUS_BADGE[trip.status] || 'bg-slate-100 text-slate-600'
                          }`}
                        >
                          {trip.status}
                        </span>
                        <p className="text-slate-500 text-xs mt-1">
                          Budget: ${Number(trip.budget).toLocaleString()}
                        </p>
                      </div>
                    </button>
                  )
                })}
              </div>
            )}
          </div>

          {/* Quick actions + Activity */}
          <div className="space-y-5">
            <div className="bg-white rounded-2xl shadow-sm border border-sky-100 p-5">
              <h2 className="font-bold text-slate-800 mb-4">Quick Actions</h2>
              <div className="space-y-2">
                {[
                  { label: 'Plan a Trip', icon: Plus, path: '/trips/new', color: 'bg-sky-500 text-white hover:bg-sky-600' },
                  { label: 'Explore Destinations', icon: Compass, path: '/explore', color: 'bg-sky-50 text-sky-600 hover:bg-sky-100 border border-sky-200' },
                  { label: 'Book a Hotel', icon: MapPin, path: '/hotels', color: 'bg-sky-50 text-sky-600 hover:bg-sky-100 border border-sky-200' },
                  { label: 'Find Transport', icon: Plane, path: '/transportation', color: 'bg-sky-50 text-sky-600 hover:bg-sky-100 border border-sky-200' },
                ].map(({ label, icon: Icon, path, color }) => (
                  <button
                    key={label}
                    onClick={() => navigate(path)}
                    className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-colors ${color}`}
                  >
                    <Icon className="w-4 h-4" /> {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-sky-100 p-5">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-slate-800 flex items-center gap-2">
                  <TrendingUp className="w-4 h-4 text-sky-500" /> Recent Activity
                </h2>
                <button
                  onClick={() => navigate('/notifications')}
                  className="text-xs font-semibold text-sky-600 hover:text-sky-700"
                >
                  Notifications ({unreadNotifications})
                </button>
              </div>
              {recentActivity.length === 0 ? (
                <p className="text-slate-400 text-sm">No recent activity yet.</p>
              ) : (
                <div className="space-y-3">
                  {recentActivity.map((a) => (
                    <div key={a.id} className="flex gap-3">
                      <div className="w-2 h-2 bg-sky-400 rounded-full mt-2 shrink-0" />
                      <div>
                        <p className="text-sm text-slate-700">{a.text}</p>
                        {a.time && <p className="text-xs text-slate-400 mt-0.5">{a.time}</p>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
