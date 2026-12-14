import { useNavigate } from 'react-router-dom'
import { Users, MapPin, BookOpen, DollarSign, TrendingUp, Plane, Hotel, ArrowRight, BarChart2 } from 'lucide-react'

const ANALYTICS = { totalUsers: 1248, totalBookings: 3892, totalDestinations: 8, totalRevenue: 487650 }

const RECENT_BOOKINGS = [
  { id: 'bk1', user: 'Sarah Johnson', type: 'hotel', name: 'Le Grand Paris Hotel', amount: 2240, status: 'paid' },
  { id: 'bk2', user: 'Marco Rossi', type: 'flight', name: 'Air France LHR→CDG', amount: 360, status: 'paid' },
  { id: 'bk3', user: 'Aisha Rahman', type: 'hotel', name: 'Burj Al Arab Tower', amount: 4000, status: 'pending' },
  { id: 'bk4', user: 'Emily Chen', type: 'flight', name: 'Singapore Airlines', amount: 680, status: 'cancelled' },
  { id: 'bk5', user: 'James Mitchell', type: 'hotel', name: 'Maldives Overwater', amount: 3800, status: 'paid' },
]

const STATUS_STYLE = { paid: 'bg-green-100 text-green-700', pending: 'bg-amber-100 text-amber-700', cancelled: 'bg-red-100 text-red-700' }

export default function AdminDashboard() {
  const navigate = useNavigate()

  const statCards = [
    { label: 'Total Users', value: ANALYTICS.totalUsers.toLocaleString(), icon: Users, color: 'bg-sky-100 text-sky-600', trend: '+12%' },
    { label: 'Total Bookings', value: ANALYTICS.totalBookings.toLocaleString(), icon: BookOpen, color: 'bg-purple-100 text-purple-600', trend: '+8%' },
    { label: 'Destinations', value: ANALYTICS.totalDestinations, icon: MapPin, color: 'bg-green-100 text-green-600', trend: '' },
    { label: 'Total Revenue', value: `$${(ANALYTICS.totalRevenue / 1000).toFixed(0)}K`, icon: DollarSign, color: 'bg-amber-100 text-amber-600', trend: '+15%' },
  ]

  return (
    <div className="p-6 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-800">Admin Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">Platform overview and analytics</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {statCards.map(({ label, value, icon: Icon, color, trend }) => (
          <div key={label} className="bg-white rounded-2xl border border-sky-100 shadow-sm p-5">
            <div className="flex justify-between items-start mb-3">
              <div className={`w-10 h-10 rounded-xl ${color} flex items-center justify-center`}><Icon className="w-5 h-5" /></div>
              {trend && <span className="text-green-600 text-xs font-bold bg-green-50 px-2 py-1 rounded-full flex items-center gap-0.5"><TrendingUp className="w-3 h-3" />{trend}</span>}
            </div>
            <div className="text-3xl font-bold text-slate-800 mb-1">{value}</div>
            <div className="text-slate-500 text-sm">{label}</div>
          </div>
        ))}
      </div>

      {/* Quick links */}
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {[
          { label: 'Manage Destinations', icon: MapPin, path: '/admin/destinations', color: 'bg-sky-50 border-sky-200 text-sky-700' },
          { label: 'Manage Hotels', icon: Hotel, path: '/admin/hotels', color: 'bg-purple-50 border-purple-200 text-purple-700' },
          { label: 'Manage Transport', icon: Plane, path: '/admin/transportation', color: 'bg-green-50 border-green-200 text-green-700' },
          { label: 'Manage Users', icon: Users, path: '/admin/users', color: 'bg-amber-50 border-amber-200 text-amber-700' },
          { label: 'View All Bookings', icon: BookOpen, path: '/admin/bookings', color: 'bg-red-50 border-red-200 text-red-700' },
          { label: 'Revenue Report', icon: BarChart2, path: '/admin', color: 'bg-slate-50 border-slate-200 text-slate-700' },
        ].map(({ label, icon: Icon, path, color }) => (
          <button key={label} onClick={() => navigate(path)} className={`flex items-center gap-3 p-4 rounded-xl border font-medium text-sm hover:shadow-sm transition-all text-left ${color}`}>
            <Icon className="w-5 h-5 shrink-0" /> {label} <ArrowRight className="w-4 h-4 ml-auto" />
          </button>
        ))}
      </div>

      {/* Recent bookings */}
      <div className="bg-white rounded-2xl border border-sky-100 shadow-sm overflow-hidden">
        <div className="flex justify-between items-center p-5 border-b border-sky-50">
          <h2 className="font-bold text-slate-800">Recent Bookings</h2>
          <button onClick={() => navigate('/admin/bookings')} className="text-sky-500 text-sm font-medium flex items-center gap-1">View All <ArrowRight className="w-3 h-3" /></button>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-sky-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-5 py-3 text-left">User</th>
                <th className="px-5 py-3 text-left">Booking</th>
                <th className="px-5 py-3 text-left">Type</th>
                <th className="px-5 py-3 text-right">Amount</th>
                <th className="px-5 py-3 text-left">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-50">
              {RECENT_BOOKINGS.map(b => (
                <tr key={b.id} className="hover:bg-sky-50/50 transition-colors">
                  <td className="px-5 py-4 font-medium text-slate-800">{b.user}</td>
                  <td className="px-5 py-4 text-slate-600">{b.name}</td>
                  <td className="px-5 py-4">
                    <span className={`text-xs font-bold px-2 py-1 rounded-full ${b.type === 'hotel' ? 'bg-purple-100 text-purple-700' : 'bg-sky-100 text-sky-700'}`}>{b.type}</span>
                  </td>
                  <td className="px-5 py-4 text-right font-bold text-sky-600">${b.amount.toLocaleString()}</td>
                  <td className="px-5 py-4">
                    <span className={`text-xs font-bold px-2 py-1 rounded-full ${STATUS_STYLE[b.status]}`}>{b.status}</span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
