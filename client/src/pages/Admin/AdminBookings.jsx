import { useState } from 'react'
import { Plane, Hotel, CheckCircle, Clock, XCircle } from 'lucide-react'
import { toast } from 'react-toastify'

const MOCK_BOOKINGS = [
  { id: 'bk1', user: 'Sarah Johnson', bookingType: 'hotel', name: 'Le Grand Paris Hotel', destination: 'Paris', amount: 2240, status: 'paid', date: '2025-08-15' },
  { id: 'bk2', user: 'Marco Rossi', bookingType: 'transportation', name: 'Air France LHR→CDG', destination: 'Paris', amount: 360, status: 'paid', date: '2025-08-15' },
  { id: 'bk3', user: 'Aisha Rahman', bookingType: 'hotel', name: 'Burj Al Arab Tower', destination: 'Dubai', amount: 4000, status: 'pending', date: '2025-10-15' },
  { id: 'bk4', user: 'Emily Chen', bookingType: 'hotel', name: 'Tokyo Skyline Hotel', destination: 'Tokyo', amount: 1500, status: 'cancelled', date: '2025-01-10' },
  { id: 'bk5', user: 'James Mitchell', bookingType: 'hotel', name: 'Maldives Overwater', destination: 'Maldives', amount: 3800, status: 'paid', date: '2025-11-20' },
  { id: 'bk6', user: 'Sarah Johnson', bookingType: 'transportation', name: 'Singapore Airlines', destination: 'Bali', amount: 680, status: 'pending', date: '2025-09-05' },
]

const STATUS_STYLE = { paid: 'bg-green-100 text-green-700', pending: 'bg-amber-100 text-amber-700', cancelled: 'bg-red-100 text-red-700' }

export default function AdminBookings() {
  const [bookings, setBookings] = useState(MOCK_BOOKINGS)
  const [filter, setFilter] = useState('all')

  function updateStatus(id, newStatus) {
    setBookings(bs => bs.map(b => b.id === id ? { ...b, status: newStatus } : b))
    toast.success('Booking status updated!')
  }

  const filtered = filter === 'all' ? bookings : bookings.filter(b => b.status === filter)

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">All Bookings</h1>
        <p className="text-slate-500 text-sm mt-1">{bookings.length} total bookings</p>
      </div>

      {/* Filter tabs */}
      <div className="flex gap-2 mb-6 flex-wrap">
        {['all', 'paid', 'pending', 'cancelled'].map(s => (
          <button key={s} onClick={() => setFilter(s)} className={`px-4 py-2 rounded-xl font-medium text-sm capitalize transition-colors ${filter === s ? 'bg-sky-500 text-white shadow-sm' : 'bg-white text-slate-500 border border-slate-200 hover:border-sky-300'}`}>
            {s} ({s === 'all' ? bookings.length : bookings.filter(b => b.status === s).length})
          </button>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-sky-100 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-sky-50 text-slate-500 text-xs uppercase">
            <tr>
              <th className="px-5 py-3 text-left">User</th>
              <th className="px-5 py-3 text-left">Booking</th>
              <th className="px-5 py-3 text-left hidden md:table-cell">Type</th>
              <th className="px-5 py-3 text-left hidden lg:table-cell">Date</th>
              <th className="px-5 py-3 text-right hidden sm:table-cell">Amount</th>
              <th className="px-5 py-3 text-left">Status</th>
              <th className="px-5 py-3 text-right">Update</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sky-50">
            {filtered.map(b => (
              <tr key={b.id} className="hover:bg-sky-50/50 transition-colors">
                <td className="px-5 py-4 font-medium text-slate-800">{b.user}</td>
                <td className="px-5 py-4 text-slate-600 max-w-xs truncate">{b.name}</td>
                <td className="px-5 py-4 hidden md:table-cell">
                  <span className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full ${b.bookingType === 'hotel' ? 'bg-purple-100 text-purple-700' : 'bg-sky-100 text-sky-700'}`}>
                    {b.bookingType === 'hotel' ? <Hotel className="w-3 h-3" /> : <Plane className="w-3 h-3" />} {b.bookingType}
                  </span>
                </td>
                <td className="px-5 py-4 text-slate-500 hidden lg:table-cell">{b.date}</td>
                <td className="px-5 py-4 text-right font-bold text-sky-600 hidden sm:table-cell">${b.amount.toLocaleString()}</td>
                <td className="px-5 py-4">
                  <span className={`text-xs font-bold px-2 py-1 rounded-full ${STATUS_STYLE[b.status]}`}>{b.status}</span>
                </td>
                <td className="px-5 py-4 text-right">
                  <select value={b.status} onChange={e => updateStatus(b.id, e.target.value)} className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 outline-none focus:border-sky-400 text-slate-700 cursor-pointer">
                    <option value="paid">paid</option>
                    <option value="pending">pending</option>
                    <option value="cancelled">cancelled</option>
                  </select>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
