import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router-dom'
import { Plane, Menu, X, Bell, User, ChevronDown, LogOut, LayoutDashboard, Briefcase, BookOpen, Shield } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function Navbar() {
  const { isAuthenticated, isAdmin, user, logout, unreadCount } = useAuth()
  const navigate = useNavigate()
  const [menuOpen, setMenuOpen] = useState(false)
  const [dropOpen, setDropOpen] = useState(false)

  function handleLogout() {
    logout()
    navigate('/')
    setDropOpen(false)
    setMenuOpen(false)
  }

  const navLink = 'text-slate-700 hover:text-sky-600 font-medium transition-colors duration-200'
  const activeLink = 'text-sky-600 font-semibold'

  return (
    <nav className="bg-white shadow-sm border-b border-sky-100 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link to="/" className="flex items-center gap-2 text-sky-600 font-bold text-xl">
            <Plane className="w-6 h-6 text-sky-500" />
            <span>WanderWay</span>
          </Link>

          {/* Desktop nav */}
          <div className="hidden md:flex items-center gap-6">
            <NavLink to="/" end className={({ isActive }) => isActive ? activeLink : navLink}>Home</NavLink>
            <NavLink to="/explore" className={({ isActive }) => isActive ? activeLink : navLink}>Explore</NavLink>
            <NavLink to="/transportation" className={({ isActive }) => isActive ? activeLink : navLink}>Transportation</NavLink>
            <NavLink to="/hotels" className={({ isActive }) => isActive ? activeLink : navLink}>Hotels</NavLink>
          </div>

          {/* Desktop right side */}
          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated ? (
              <>
                <Link
                  to="/notifications"
                  aria-label="Notifications"
                  className="relative p-2 text-slate-600 hover:text-sky-600 transition-colors"
                >
                  <Bell className="w-5 h-5" />
                  {unreadCount > 0 && (
                    <span className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 bg-sky-500 text-white text-[10px] font-bold rounded-full flex items-center justify-center leading-none">
                      {unreadCount > 99 ? '99+' : unreadCount}
                    </span>
                  )}
                </Link>
                <div className="relative">
                  <button
                    onClick={() => setDropOpen(o => !o)}
                    className="flex items-center gap-2 bg-sky-50 hover:bg-sky-100 text-slate-700 px-3 py-2 rounded-lg transition-colors"
                  >
                    <div className="w-7 h-7 rounded-full bg-sky-500 flex items-center justify-center text-white text-xs font-bold">
                      {user?.fullName?.[0]?.toUpperCase() || 'U'}
                    </div>
                    <span className="text-sm font-medium">{user?.fullName?.split(' ')[0]}</span>
                    <ChevronDown className="w-4 h-4" />
                  </button>
                  {dropOpen && (
                    <div className="absolute right-0 top-12 w-52 bg-white rounded-xl shadow-xl border border-sky-100 py-2 z-50">
                      <Link to="/dashboard" onClick={() => setDropOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-sky-50"><LayoutDashboard className="w-4 h-4" /> Dashboard</Link>
                      <Link to="/trips" onClick={() => setDropOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-sky-50"><Briefcase className="w-4 h-4" /> My Trips</Link>
                      <Link to="/bookings" onClick={() => setDropOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-sky-50"><BookOpen className="w-4 h-4" /> My Bookings</Link>
                      <Link to="/profile" onClick={() => setDropOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-slate-700 hover:bg-sky-50"><User className="w-4 h-4" /> Profile</Link>
                      {isAdmin && <Link to="/admin" onClick={() => setDropOpen(false)} className="flex items-center gap-2 px-4 py-2 text-sm text-sky-600 hover:bg-sky-50 font-medium"><Shield className="w-4 h-4" /> Admin</Link>}
                      <div className="border-t border-sky-100 mt-1 pt-1">
                        <button onClick={handleLogout} className="flex items-center gap-2 px-4 py-2 text-sm text-red-500 hover:bg-red-50 w-full"><LogOut className="w-4 h-4" /> Logout</button>
                      </div>
                    </div>
                  )}
                </div>
              </>
            ) : (
              <>
                <Link to="/login" className="text-sky-600 font-medium hover:text-sky-700 px-4 py-2 rounded-lg hover:bg-sky-50 transition-colors">Login</Link>
                <Link to="/register" className="bg-sky-500 hover:bg-sky-600 text-white font-medium px-4 py-2 rounded-lg transition-colors">Register</Link>
              </>
            )}
          </div>

          {/* Mobile hamburger */}
          <button className="md:hidden p-2 text-slate-700" onClick={() => setMenuOpen(o => !o)}>
            {menuOpen ? <X className="w-6 h-6" /> : <Menu className="w-6 h-6" />}
          </button>
        </div>
      </div>

      {/* Mobile menu */}
      {menuOpen && (
        <div className="md:hidden border-t border-sky-100 bg-white px-4 pt-3 pb-4 space-y-2">
          <NavLink to="/" end className="block py-2 text-slate-700 hover:text-sky-600 font-medium" onClick={() => setMenuOpen(false)}>Home</NavLink>
          <NavLink to="/explore" className="block py-2 text-slate-700 hover:text-sky-600 font-medium" onClick={() => setMenuOpen(false)}>Explore</NavLink>
          <NavLink to="/transportation" className="block py-2 text-slate-700 hover:text-sky-600 font-medium" onClick={() => setMenuOpen(false)}>Transportation</NavLink>
          <NavLink to="/hotels" className="block py-2 text-slate-700 hover:text-sky-600 font-medium" onClick={() => setMenuOpen(false)}>Hotels</NavLink>
          {isAuthenticated ? (
            <>
              <NavLink to="/dashboard" className="block py-2 text-slate-700 hover:text-sky-600 font-medium" onClick={() => setMenuOpen(false)}>Dashboard</NavLink>
              <NavLink to="/trips" className="block py-2 text-slate-700 hover:text-sky-600 font-medium" onClick={() => setMenuOpen(false)}>My Trips</NavLink>
              <NavLink to="/bookings" className="block py-2 text-slate-700 hover:text-sky-600 font-medium" onClick={() => setMenuOpen(false)}>My Bookings</NavLink>
              <NavLink to="/notifications" className="flex items-center justify-between py-2 text-slate-700 hover:text-sky-600 font-medium" onClick={() => setMenuOpen(false)}>
                <span>Notifications</span>
                {unreadCount > 0 && (
                  <span className="bg-sky-500 text-white text-xs font-bold px-2 py-0.5 rounded-full">
                    {unreadCount}
                  </span>
                )}
              </NavLink>
              <NavLink to="/profile" className="block py-2 text-slate-700 hover:text-sky-600 font-medium" onClick={() => setMenuOpen(false)}>Profile</NavLink>
              {isAdmin && <NavLink to="/admin" className="block py-2 text-sky-600 font-medium" onClick={() => setMenuOpen(false)}>Admin</NavLink>}
              <button onClick={handleLogout} className="block w-full text-left py-2 text-red-500 font-medium">Logout</button>
            </>
          ) : (
            <div className="flex gap-3 pt-2">
              <Link to="/login" className="flex-1 text-center border border-sky-500 text-sky-600 py-2 rounded-lg font-medium" onClick={() => setMenuOpen(false)}>Login</Link>
              <Link to="/register" className="flex-1 text-center bg-sky-500 text-white py-2 rounded-lg font-medium" onClick={() => setMenuOpen(false)}>Register</Link>
            </div>
          )}
        </div>
      )}
    </nav>
  )
}
