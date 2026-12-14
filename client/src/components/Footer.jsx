import { Link } from 'react-router-dom'
import { Plane, Mail, Phone, MapPin } from 'lucide-react'

function IconFacebook() {
  return (
    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M22 12c0-5.523-4.477-10-10-10S2 6.477 2 12c0 4.991 3.657 9.128 8.438 9.878v-6.987H7.898v-2.89h2.54V9.845c0-2.506 1.492-3.89 3.777-3.89 1.094 0 2.238.195 2.238.195v2.46h-1.26c-1.243 0-1.63.771-1.63 1.562V12h2.773l-.443 2.89h-2.33v6.988C18.343 21.128 22 16.991 22 12z" />
    </svg>
  )
}

function IconTwitter() {
  return (
    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  )
}

function IconInstagram() {
  return (
    <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zM12 0C8.741 0 8.333.014 7.053.072 2.695.272.273 2.69.073 7.052.014 8.333 0 8.741 0 12c0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98C8.333 23.986 8.741 24 12 24c3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98C15.668.014 15.259 0 12 0zm0 5.838a6.162 6.162 0 100 12.324 6.162 6.162 0 000-12.324zM12 16a4 4 0 110-8 4 4 0 010 8zm6.406-11.845a1.44 1.44 0 100 2.881 1.44 1.44 0 000-2.881z" />
    </svg>
  )
}

export default function Footer() {
  return (
    <footer className="bg-sky-900 text-white">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-10">
          {/* Brand */}
          <div className="lg:col-span-2">
            <div className="flex items-center gap-2 mb-4">
              <Plane className="w-7 h-7 text-sky-300" />
              <span className="text-2xl font-bold">WanderWay</span>
            </div>
            <p className="text-sky-200 text-sm leading-relaxed mb-5">
              Your all-in-one travel companion. Discover destinations, plan trips, book transportation & hotels, and manage everything from one platform.
            </p>
            <div className="flex gap-3">
              <a href="#" className="bg-sky-800 hover:bg-sky-700 p-2 rounded-lg transition-colors"><IconFacebook /></a>
              <a href="#" className="bg-sky-800 hover:bg-sky-700 p-2 rounded-lg transition-colors"><IconTwitter /></a>
              <a href="#" className="bg-sky-800 hover:bg-sky-700 p-2 rounded-lg transition-colors"><IconInstagram /></a>
            </div>
          </div>

          {/* Explore */}
          <div>
            <h3 className="font-semibold text-sky-200 mb-4 uppercase text-xs tracking-wider">Explore</h3>
            <ul className="space-y-2 text-sm text-sky-300">
              <li><Link to="/explore" className="hover:text-white transition-colors">Destinations</Link></li>
              <li><Link to="/hotels" className="hover:text-white transition-colors">Hotels</Link></li>
              <li><Link to="/transportation" className="hover:text-white transition-colors">Transportation</Link></li>
            </ul>
          </div>

          {/* Plan */}
          <div>
            <h3 className="font-semibold text-sky-200 mb-4 uppercase text-xs tracking-wider">Plan</h3>
            <ul className="space-y-2 text-sm text-sky-300">
              <li><Link to="/trips/new" className="hover:text-white transition-colors">Create Trip</Link></li>
              <li><Link to="/trips" className="hover:text-white transition-colors">My Trips</Link></li>
              <li><Link to="/bookings" className="hover:text-white transition-colors">My Bookings</Link></li>
            </ul>
          </div>

          {/* Contact */}
          <div>
            <h3 className="font-semibold text-sky-200 mb-4 uppercase text-xs tracking-wider">Contact</h3>
            <ul className="space-y-3 text-sm text-sky-300">
              <li className="flex items-center gap-2"><Mail className="w-4 h-4 shrink-0" /><span>hello@wanderway.com</span></li>
              <li className="flex items-center gap-2"><Phone className="w-4 h-4 shrink-0" /><span>+1 800 123 4567</span></li>
              <li className="flex items-start gap-2"><MapPin className="w-4 h-4 shrink-0 mt-0.5" /><span>123 Travel St, San Francisco, CA</span></li>
            </ul>
          </div>
        </div>

        <div className="border-t border-sky-800 mt-12 pt-6 flex flex-col sm:flex-row justify-between items-center gap-3 text-sm text-sky-400">
          <p>© {new Date().getFullYear()} WanderWay. All rights reserved.</p>
          <div className="flex gap-4">
            <a href="#" className="hover:text-white transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-white transition-colors">Terms of Service</a>
          </div>
        </div>
      </div>
    </footer>
  )
}
