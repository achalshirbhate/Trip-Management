import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Users,
  MapPin,
  BookOpen,
  DollarSign,
  Plane,
  Hotel,
  ArrowRight,
  BarChart2,
  Briefcase,
  Bus,
  Loader2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react'
import { adminAPI } from '../../api/index'

const STATUS_STYLE = {
  paid: 'bg-green-100 text-green-700',
  confirmed: 'bg-emerald-100 text-emerald-700',
  pending: 'bg-amber-100 text-amber-700',
  cancelled: 'bg-red-100 text-red-700',
}

export default function AdminDashboard() {
  const navigate = useNavigate()
  const [analytics, setAnalytics] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  async function loadAnalytics() {
    setLoading(true)
    setError(null)
    try {
      const res = await adminAPI.getAnalytics()
      setAnalytics(res.data?.data ?? res.data)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load platform analytics.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const res = await adminAPI.getAnalytics()
        if (!active) return
        setAnalytics(res.data?.data ?? res.data)
      } catch (err) {
        if (!active) return
        setError(err.response?.data?.message || 'Failed to load platform analytics.')
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => { active = false }
  }, [])

  if (loading) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[60vh]">
        <Loader2 className="w-10 h-10 text-sky-500 animate-spin" />
      </div>
    )
  }

  if (error || !analytics) {
    return (
      <div className="p-6 flex items-center justify-center min-h-[60vh]">
        <div className="bg-white rounded-2xl border border-sky-100 p-8 max-w-md w-full text-center">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-slate-800 mb-2">Unable to load analytics</h2>
          <p className="text-slate-500 text-sm mb-6">{error || 'Unexpected error'}</p>
          <button
            onClick={loadAnalytics}
            className="bg-sky-500 hover:bg-sky-600 text-white font-medium px-5 py-2.5 rounded-xl inline-flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4" /> Retry
          </button>
        </div>
      </div>
    )
  }

  const statCards = [
    {
      label: 'Total Users',
      value: (analytics.totalUsers ?? 0).toLocaleString(),
      sub: `${analytics.activeUsers ?? 0} active · ${analytics.inactiveUsers ?? 0} inactive`,
      icon: Users,
      color: 'bg-sky-100 text-sky-600',
    },
    {
      label: 'Total Bookings',
      value: (analytics.totalBookings ?? 0).toLocaleString(),
      sub: `${analytics.upcomingBookings ?? 0} upcoming · ${analytics.previousBookings ?? 0} previous`,
      icon: BookOpen,
      color: 'bg-purple-100 text-purple-600',
    },
    {
      label: 'Total Trips',
      value: (analytics.totalTrips ?? 0).toLocaleString(),
      sub: `${analytics.totalDestinations ?? 0} destinations · ${analytics.totalHotels ?? 0} hotels · ${analytics.totalTransportation ?? 0} transport`,
      icon: Briefcase,
      color: 'bg-green-100 text-green-600',
    },
    {
      label: 'Total Revenue',
      value: `$${Number(analytics.totalRevenue || 0).toLocaleString()}`,
      sub: `${analytics.successfulPayments ?? 0} paid · ${analytics.pendingPayments ?? 0} pending · ${analytics.failedPayments ?? 0} failed`,
      icon: DollarSign,
      color: 'bg-amber-100 text-amber-600',
    },
  ]

  const totalBk = Math.max(analytics.totalBookings || 0, 1)
  const bookingBars = [
    { label: 'Confirmed / Paid', count: analytics.confirmedBookings ?? 0, color: 'bg-green-500' },
    { label: 'Pending', count: analytics.pendingBookings ?? 0, color: 'bg-amber-400' },
    { label: 'Cancelled', count: analytics.cancelledBookings ?? 0, color: 'bg-red-400' },
  ]

  const totalPay = Math.max(
    (analytics.successfulPayments ?? 0) + (analytics.pendingPayments ?? 0) + (analytics.failedPayments ?? 0),
    1
  )
  const paymentBars = [
    { label: 'Successful', count: analytics.successfulPayments ?? 0, color: 'bg-emerald-500' },
    { label: 'Pending', count: analytics.pendingPayments ?? 0, color: 'bg-amber-400' },
    { label: 'Failed', count: analytics.failedPayments ?? 0, color: 'bg-red-500' },
  ]

  const recentBookings = analytics.recentBookings || []
  const recentUsers = analytics.recentRegistrations || []

  function bookingTitle(b) {
    if (b.bookingType === 'hotel') return b.hotelId?.name || 'Hotel Booking'
    const t = b.transportationId
    return t ? `${t.carrierName} (${t.origin} → ${t.destination})` : 'Transportation Booking'
  }

  return (
    <div className="p-6 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Admin Dashboard</h1>
          <p className="text-slate-500 text-sm mt-1">Live platform overview and MongoDB analytics</p>
        </div>
        <button
          onClick={loadAnalytics}
          className="self-start sm:self-auto inline-flex items-center gap-2 text-sm font-medium text-sky-600 border border-sky-200 bg-white hover:bg-sky-50 px-3.5 py-2 rounded-xl transition-colors"
        >
          <RefreshCw className="w-4 h-4" /> Refresh
        </button>
      </div>

      {/* Primary Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map(({ label, value, sub, icon: Icon, color }) => (
          <div key={label} className="bg-white rounded-2xl border border-sky-100 shadow-sm p-5">
            <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center mb-3`}>
              <Icon className="w-5 h-5" />
            </div>
            <div className="text-3xl font-bold text-slate-800 mb-1">{value}</div>
            <div className="text-slate-600 font-medium text-sm">{label}</div>
            <div className="text-slate-400 text-xs mt-1">{sub}</div>
          </div>
        ))}
      </div>

      {/* Status & Payment Summaries */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        <div className="bg-white rounded-2xl border border-sky-100 shadow-sm p-5">
          <h2 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
            <BarChart2 className="w-4 h-4 text-sky-500" /> Booking Status Summary
          </h2>
          <div className="space-y-3">
            {bookingBars.map(({ label, count, color }) => {
              const pct = analytics.totalBookings ? Math.round((count / totalBk) * 100) : 0
              return (
                <div key={label}>
                  <div className="flex justify-between text-xs font-medium text-slate-600 mb-1">
                    <span>{label}</span>
                    <span>{count} ({pct}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2.5">
                    <div className={`${color} h-2.5 rounded-full transition-all`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-sky-100 shadow-sm p-5">
          <h2 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
            <DollarSign className="w-4 h-4 text-sky-500" /> Payment Summary
          </h2>
          <div className="space-y-3">
            {paymentBars.map(({ label, count, color }) => {
              const totalSum = (analytics.successfulPayments ?? 0) + (analytics.pendingPayments ?? 0) + (analytics.failedPayments ?? 0)
              const pct = totalSum ? Math.round((count / totalPay) * 100) : 0
              return (
                <div key={label}>
                  <div className="flex justify-between text-xs font-medium text-slate-600 mb-1">
                    <span>{label}</span>
                    <span>{count} ({pct}%)</span>
                  </div>
                  <div className="w-full bg-slate-100 rounded-full h-2.5">
                    <div className={`${color} h-2.5 rounded-full transition-all`} style={{ width: `${pct}%` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
        {[
          { label: `Destinations (${analytics.totalDestinations ?? 0})`, icon: MapPin, path: '/admin/destinations', color: 'bg-sky-50 border-sky-200 text-sky-700' },
          { label: `Hotels (${analytics.totalHotels ?? 0})`, icon: Hotel, path: '/admin/hotels', color: 'bg-purple-50 border-purple-200 text-purple-700' },
          { label: `Transportation (${analytics.totalTransportation ?? 0})`, icon: Bus, path: '/admin/transportation', color: 'bg-green-50 border-green-200 text-green-700' },
          { label: 'Manage Users', icon: Users, path: '/admin/users', color: 'bg-amber-50 border-amber-200 text-amber-700' },
          { label: 'View All Bookings', icon: BookOpen, path: '/admin/bookings', color: 'bg-rose-50 border-rose-200 text-rose-700' },
        ].map(({ label, icon: Icon, path, color }) => (
          <button
            key={label}
            onClick={() => navigate(path)}
            className={`flex items-center gap-3 p-4 rounded-xl border font-medium text-sm hover:shadow-sm transition-all text-left ${color}`}
          >
            <Icon className="w-5 h-5 shrink-0" /> {label} <ArrowRight className="w-4 h-4 ml-auto" />
          </button>
        ))}
      </div>

      {/* Recent Bookings & Recent Registrations */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 bg-white rounded-2xl border border-sky-100 shadow-sm overflow-hidden">
          <div className="flex justify-between items-center p-5 border-b border-sky-50">
            <h2 className="font-bold text-slate-800">Recent Bookings</h2>
            <button
              onClick={() => navigate('/admin/bookings')}
              className="text-sky-500 hover:text-sky-600 text-sm font-medium flex items-center gap-1"
            >
              View All <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          {recentBookings.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-sm">No bookings recorded yet.</div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-sky-50 text-slate-500 text-xs uppercase">
                  <tr>
                    <th className="px-5 py-3 text-left">User</th>
                    <th className="px-5 py-3 text-left">Booking</th>
                    <th className="px-5 py-3 text-left hidden sm:table-cell">Type</th>
                    <th className="px-5 py-3 text-right">Amount</th>
                    <th className="px-5 py-3 text-left">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sky-50">
                  {recentBookings.map((b) => (
                    <tr key={b._id} className="hover:bg-sky-50/50 transition-colors">
                      <td className="px-5 py-4 font-medium text-slate-800">
                        {b.userId?.fullName || 'Unknown User'}
                      </td>
                      <td className="px-5 py-4 text-slate-600 max-w-[200px] truncate">
                        {bookingTitle(b)}
                      </td>
                      <td className="px-5 py-4 hidden sm:table-cell">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full capitalize ${
                            b.bookingType === 'hotel' ? 'bg-purple-100 text-purple-700' : 'bg-sky-100 text-sky-700'
                          }`}
                        >
                          {b.bookingType === 'hotel' ? <Hotel className="w-3 h-3" /> : <Plane className="w-3 h-3" />}
                          {b.bookingType}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-right font-bold text-sky-600">
                        ${Number(b.totalPrice || 0).toLocaleString()}
                      </td>
                      <td className="px-5 py-4">
                        <span
                          className={`text-xs font-bold px-2 py-1 rounded-full capitalize ${
                            STATUS_STYLE[b.status] || 'bg-slate-100 text-slate-700'
                          }`}
                        >
                          {b.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="bg-white rounded-2xl border border-sky-100 shadow-sm overflow-hidden">
          <div className="flex justify-between items-center p-5 border-b border-sky-50">
            <h2 className="font-bold text-slate-800">Recent Registrations</h2>
            <button
              onClick={() => navigate('/admin/users')}
              className="text-sky-500 hover:text-sky-600 text-sm font-medium flex items-center gap-1"
            >
              Users <ArrowRight className="w-3 h-3" />
            </button>
          </div>
          {recentUsers.length === 0 ? (
            <div className="p-8 text-center text-slate-400 text-sm">No registered users yet.</div>
          ) : (
            <div className="divide-y divide-sky-50">
              {recentUsers.map((u) => (
                <div key={u._id} className="p-4 flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-9 h-9 bg-sky-100 rounded-full flex items-center justify-center text-sky-600 font-bold text-sm shrink-0">
                      {u.fullName?.[0]?.toUpperCase() || 'U'}
                    </div>
                    <div className="min-w-0">
                      <p className="font-medium text-slate-800 text-sm truncate">{u.fullName}</p>
                      <p className="text-xs text-slate-400 truncate">{u.email}</p>
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span
                      className={`text-[11px] font-bold px-2 py-0.5 rounded-full ${
                        u.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'
                      }`}
                    >
                      {u.isActive ? 'Active' : 'Inactive'}
                    </span>
                    <p className="text-[11px] text-slate-400 mt-1">
                      {new Date(u.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
