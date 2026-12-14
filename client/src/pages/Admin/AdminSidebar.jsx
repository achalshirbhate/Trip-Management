import { Link, useLocation } from 'react-router-dom'
import { LayoutDashboard, MapPin, Hotel, Bus, Users, BookOpen } from 'lucide-react'

const NAV = [
  { label: 'Overview',       to: '/admin',               icon: LayoutDashboard },
  { label: 'Destinations',   to: '/admin/destinations',  icon: MapPin },
  { label: 'Hotels',         to: '/admin/hotels',        icon: Hotel },
  { label: 'Transportation', to: '/admin/transportation',icon: Bus },
  { label: 'Users',          to: '/admin/users',         icon: Users },
  { label: 'Bookings',       to: '/admin/bookings',      icon: BookOpen },
]

export default function AdminSidebar() {
  const { pathname } = useLocation()

  return (
    <aside className="w-60 bg-sky-800 text-white shrink-0 flex flex-col min-h-screen">
      <div className="p-6 border-b border-sky-700">
        <p className="text-xs font-semibold text-sky-300 uppercase tracking-widest mb-1">Admin Panel</p>
        <p className="font-bold text-white">WanderWay</p>
      </div>
      <nav className="p-3 space-y-1 flex-1">
        {NAV.map(({ label, to, icon: Icon }) => {
          const active = pathname === to
          return (
            <Link
              key={to}
              to={to}
              className={`flex items-center gap-3 px-4 py-2.5 rounded-lg text-sm font-medium transition-colors ${
                active ? 'bg-sky-600 text-white' : 'text-sky-100 hover:bg-sky-700'
              }`}
            >
              <Icon className="w-4 h-4" /> {label}
            </Link>
          )
        })}
      </nav>
      <div className="p-4 border-t border-sky-700">
        <Link to="/" className="text-xs text-sky-400 hover:text-white transition-colors">
          ← Back to Site
        </Link>
      </div>
    </aside>
  )
}
