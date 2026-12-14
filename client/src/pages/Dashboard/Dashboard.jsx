import { useNavigate } from 'react-router-dom'
import { useAuth } from '../../context/AuthContext'
import { Plane, MapPin, BookOpen, Compass, Plus, ArrowRight, Calendar, TrendingUp } from 'lucide-react'
import { mockDestinations } from '../../utils/mockData'

export default function Dashboard() {
  const { user } = useAuth()
  const navigate = useNavigate()

  // Mock stats
  const stats = [
    { label: 'My Trips', value: 3, icon: Plane, color: 'bg-sky-100 text-sky-600', bg: 'bg-sky-50' },
    { label: 'Upcoming Trips', value: 2, icon: Calendar, color: 'bg-green-100 text-green-600', bg: 'bg-green-50' },
    { label: 'Total Bookings', value: 5, icon: BookOpen, color: 'bg-purple-100 text-purple-600', bg: 'bg-purple-50' },
    { label: 'Saved Places', value: 4, icon: Compass, color: 'bg-amber-100 text-amber-600', bg: 'bg-amber-50' },
  ]

  const recentTrips = [
    { id: '1', destination: 'Paris, France', dates: 'Aug 15 – Aug 22, 2025', status: 'Planned', budget: 2500 },
    { id: '2', destination: 'Bali, Indonesia', dates: 'Sep 5 – Sep 12, 2025', status: 'Planned', budget: 2000 },
    { id: '3', destination: 'Tokyo, Japan', dates: 'Oct 10 – Oct 20, 2025', status: 'Planned', budget: 3500 },
  ]

  const recentActivity = [
    { text: 'Hotel booked at Le Grand Paris Hotel', time: '2 hours ago', type: 'hotel' },
    { text: 'Flight booked: London → Paris', time: '1 day ago', type: 'flight' },
    { text: 'Trip created: Bali Wellness Retreat', time: '3 days ago', type: 'trip' },
  ]

  return (
    <div className="min-h-screen bg-sky-50/50">
      <div className="max-w-7xl mx-auto px-4 py-10">
        {/* Welcome */}
        <div className="bg-gradient-to-r from-sky-600 to-sky-800 rounded-2xl p-8 mb-8 text-white relative overflow-hidden">
          <div className="absolute right-0 top-0 w-64 h-full opacity-10">
            <Plane className="w-full h-full" />
          </div>
          <div className="relative z-10">
            <p className="text-sky-200 text-sm mb-1">Welcome back,</p>
            <h1 className="text-3xl font-bold mb-2">{user?.fullName || 'Traveler'} ✈️</h1>
            <p className="text-sky-200 mb-6">Ready for your next adventure? Let's make it unforgettable.</p>
            <button onClick={() => navigate('/trips/new')} className="bg-white text-sky-700 font-bold px-6 py-3 rounded-xl hover:bg-sky-50 transition-colors flex items-center gap-2">
              <Plus className="w-4 h-4" /> Plan a New Trip
            </button>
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
              <button onClick={() => navigate('/trips')} className="text-sky-500 text-sm font-medium hover:text-sky-600 flex items-center gap-1">
                View All <ArrowRight className="w-3 h-3" />
              </button>
            </div>
            <div className="divide-y divide-sky-50">
              {recentTrips.map(trip => (
                <button
                  key={trip.id}
                  onClick={() => navigate(`/trips/${trip.id}`)}
                  className="w-full flex items-center justify-between p-5 hover:bg-sky-50/50 transition-colors text-left"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 bg-sky-100 rounded-xl flex items-center justify-center">
                      <MapPin className="w-5 h-5 text-sky-600" />
                    </div>
                    <div>
                      <p className="font-semibold text-slate-800">{trip.destination}</p>
                      <p className="text-slate-500 text-sm">{trip.dates}</p>
                    </div>
                  </div>
                  <div className="text-right">
                    <span className="bg-green-100 text-green-700 text-xs font-medium px-2 py-1 rounded-full">{trip.status}</span>
                    <p className="text-slate-500 text-xs mt-1">Budget: ${trip.budget.toLocaleString()}</p>
                  </div>
                </button>
              ))}
            </div>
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
                  <button key={label} onClick={() => navigate(path)} className={`w-full flex items-center gap-3 px-4 py-3 rounded-xl font-medium text-sm transition-colors ${color}`}>
                    <Icon className="w-4 h-4" /> {label}
                  </button>
                ))}
              </div>
            </div>

            <div className="bg-white rounded-2xl shadow-sm border border-sky-100 p-5">
              <h2 className="font-bold text-slate-800 mb-4 flex items-center gap-2"><TrendingUp className="w-4 h-4 text-sky-500" /> Recent Activity</h2>
              <div className="space-y-3">
                {recentActivity.map((a, i) => (
                  <div key={i} className="flex gap-3">
                    <div className="w-2 h-2 bg-sky-400 rounded-full mt-2 shrink-0" />
                    <div>
                      <p className="text-sm text-slate-700">{a.text}</p>
                      <p className="text-xs text-slate-400 mt-0.5">{a.time}</p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
