import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router-dom'
import { LayoutDashboard, MapPin, Hotel, Plane, Users, BookOpen, LogOut, Menu, X, Shield } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const NAV = [
  { label: 'Dashboard', icon: LayoutDashboard, path: '/admin' },
  { label: 'Destinations', icon: MapPin, path: '/admin/destinations' },
  { label: 'Hotels', icon: Hotel, path: '/admin/hotels' },
  { label: 'Transportation', icon: Plane, path: '/admin/transportation' },
  { label: 'Users', icon: Users, path: '/admin/users' },
  { label: 'Bookings', icon: BookOpen, path: '/admin/bookings' },
]

export default function AdminLayout({ children }) {
  const { logout, user } = useAuth()
  const navigate = useNavigate()
  const [sidebarOpen, setSidebarOpen] = useState(false)

  function handleLogout() { logout(); navigate('/') }

  const link = ({ isActive }) => `flex items-center gap-3 px-4 py-2.5 rounded-xl font-medium text-sm transition-colors ${isActive ? 'bg-sky-100 text-sky-700' : 'text-slate-600 hover:bg-sky-50 hover:text-sky-600'}`

  return (
    <div className="min-h-screen bg-sky-50/30 flex">
      {/* Sidebar */}
      <aside className={`fixed lg:sticky top-0 h-screen w-64 bg-white border-r border-sky-100 shadow-sm flex flex-col z-40 transition-transform duration-300 ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}`}>
        <div className="p-5 border-b border-sky-100">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 bg-sky-600 rounded-lg flex items-center justify-center"><Shield className="w-5 h-5 text-white" /></div>
            <div>
              <p className="font-bold text-slate-800 text-sm">WanderWay</p>
              <p className="text-sky-500 text-xs font-medium">Admin Panel</p>
            </div>
          </div>
        </div>
        <nav className="flex-1 p-4 space-y-1 overflow-y-auto">
          {NAV.map(({ label, icon: Icon, path }) => (
            <NavLink key={path} to={path} end={path === '/admin'} className={link} onClick={() => setSidebarOpen(false)}>
              <Icon className="w-4 h-4 shrink-0" /> {label}
            </NavLink>
          ))}
        </nav>
        <div className="p-4 border-t border-sky-100">
          <div className="flex items-center gap-3 px-2 mb-3">
            <div className="w-8 h-8 bg-sky-500 rounded-full flex items-center justify-center text-white text-xs font-bold">{user?.fullName?.[0] || 'A'}</div>
            <div className="min-w-0">
              <p className="font-semibold text-slate-800 text-xs truncate">{user?.fullName}</p>
              <p className="text-slate-400 text-xs truncate">{user?.email}</p>
            </div>
          </div>
          <button onClick={handleLogout} className="w-full flex items-center gap-2 px-4 py-2 text-red-500 hover:bg-red-50 rounded-xl text-sm font-medium transition-colors">
            <LogOut className="w-4 h-4" /> Logout
          </button>
        </div>
      </aside>

      {/* Overlay */}
      {sidebarOpen && <div className="fixed inset-0 bg-black/30 z-30 lg:hidden" onClick={() => setSidebarOpen(false)} />}

      {/* Main */}
      <div className="flex-1 flex flex-col min-w-0">
        <header className="bg-white border-b border-sky-100 px-6 py-4 flex items-center gap-4 lg:hidden sticky top-0 z-20">
          <button onClick={() => setSidebarOpen(true)} className="p-2 text-slate-600 hover:text-sky-600 hover:bg-sky-50 rounded-lg">
            <Menu className="w-5 h-5" />
          </button>
          <span className="font-bold text-slate-800">Admin Panel</span>
        </header>
        <main className="flex-1 overflow-auto">{children}</main>
      </div>
    </div>
  )
}
