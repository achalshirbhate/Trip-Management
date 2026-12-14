import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plane, Hotel, Calendar, DollarSign, XCircle, CheckCircle, Clock, ArrowRight } from 'lucide-react'
import { toast } from 'react-toastify'

const MOCK_BOOKINGS = [
  { id: 'bk1', bookingType: 'hotel', name: 'Le Grand Paris Hotel', destination: 'Paris, France', checkIn: '2025-08-15', checkOut: '2025-08-22', totalPrice: 2240, status: 'paid', travelDate: '2025-08-15', confirmationNo: 'WW-20250001' },
  { id: 'bk2', bookingType: 'transportation', name: 'Air France • LHR → CDG', destination: 'Paris, France', travelDate: '2025-08-15', totalPrice: 360, status: 'paid', confirmationNo: 'WW-20250002' },
  { id: 'bk3', bookingType: 'hotel', name: 'Bali Ubud Resort', destination: 'Bali, Indonesia', checkIn: '2025-09-05', checkOut: '2025-09-12', totalPrice: 1960, status: 'pending', travelDate: '2025-09-05', confirmationNo: 'WW-20250003' },
  { id: 'bk4', bookingType: 'transportation', name: 'Singapore Airlines • LHR → Bali', destination: 'Bali, Indonesia', travelDate: '2024-12-20', totalPrice: 680, status: 'paid', confirmationNo: 'WW-20241001' },
  { id: 'bk5', bookingType: 'hotel', name: 'Tokyo Skyline Hotel', destination: 'Tokyo, Japan', checkIn: '2024-11-10', checkOut: '2024-11-16', totalPrice: 1500, status: 'cancelled', travelDate: '2024-11-10', confirmationNo: 'WW-20241002' },
]

const STATUS_STYLE = { paid: 'bg-green-100 text-green-700', pending: 'bg-amber-100 text-amber-700', cancelled: 'bg-red-100 text-red-700' }
const STATUS_ICON = { paid: CheckCircle, pending: Clock, cancelled: XCircle }

export default function MyBookings() {
  const navigate = useNavigate()
  const [bookings, setBookings] = useState(MOCK_BOOKINGS)
  const [tab, setTab] = useState('upcoming')

  const upcoming = bookings.filter(b => new Date(b.travelDate) >= new Date() && b.status !== 'cancelled')
  const previous = bookings.filter(b => new Date(b.travelDate) < new Date() || b.status === 'cancelled')
  const display = tab === 'upcoming' ? upcoming : previous

  function cancelBooking(id) {
    const booking = bookings.find(b => b.id === id)
    if (new Date(booking.travelDate) < new Date()) { toast.error('Cannot cancel a past booking'); return }
    setBookings(bs => bs.map(b => b.id === id ? { ...b, status: 'cancelled' } : b))
    toast.success('Booking cancelled successfully')
  }

  return (
    <div className="min-h-screen bg-sky-50/50 py-10">
      <div className="max-w-5xl mx-auto px-4">
        <div className="mb-8">
          <h1 className="text-3xl font-bold text-slate-800">My Bookings</h1>
          <p className="text-slate-500 mt-1">{bookings.length} total bookings</p>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 bg-white rounded-xl border border-sky-100 p-1 shadow-sm w-fit">
          {['upcoming', 'previous'].map(t => (
            <button key={t} onClick={() => setTab(t)} className={`px-5 py-2 rounded-lg font-semibold text-sm capitalize transition-colors ${tab === t ? 'bg-sky-500 text-white shadow-sm' : 'text-slate-500 hover:text-sky-600'}`}>
              {t} ({t === 'upcoming' ? upcoming.length : previous.length})
            </button>
          ))}
        </div>

        {display.length === 0 ? (
          <div className="text-center py-20 bg-white rounded-2xl border border-sky-100">
            <Plane className="w-16 h-16 text-sky-200 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-slate-700 mb-2">No {tab} bookings</h3>
            <p className="text-slate-500 mb-6">{tab === 'upcoming' ? 'Start planning your next trip!' : 'Your past bookings will appear here.'}</p>
            {tab === 'upcoming' && <button onClick={() => navigate('/hotels')} className="bg-sky-500 text-white px-6 py-3 rounded-xl hover:bg-sky-600 transition-colors font-semibold">Book Now</button>}
          </div>
        ) : (
          <div className="space-y-4">
            {display.map(booking => {
              const StatusIcon = STATUS_ICON[booking.status]
              const isHotel = booking.bookingType === 'hotel'
              return (
                <div key={booking.id} className="bg-white rounded-2xl border border-sky-100 shadow-sm hover:shadow-md transition-shadow p-5 sm:p-6">
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div className={`p-3 rounded-xl ${isHotel ? 'bg-purple-100 text-purple-600' : 'bg-sky-100 text-sky-600'}`}>
                        {isHotel ? <Hotel className="w-6 h-6" /> : <Plane className="w-6 h-6" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <h3 className="font-bold text-slate-800">{booking.name}</h3>
                          <span className={`text-xs font-bold px-2 py-0.5 rounded-full flex items-center gap-1 ${STATUS_STYLE[booking.status]}`}>
                            <StatusIcon className="w-3 h-3" /> {booking.status}
                          </span>
                        </div>
                        <p className="text-slate-500 text-sm mb-2">{booking.destination}</p>
                        <div className="flex flex-wrap gap-4 text-xs text-slate-500">
                          <span className="flex items-center gap-1"><Calendar className="w-3 h-3" />
                            {isHotel ? `${booking.checkIn} → ${booking.checkOut}` : booking.travelDate}
                          </span>
                          <span className="text-sky-500 font-medium">#{booking.confirmationNo}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 sm:flex-col sm:items-end">
                      <div className="text-right">
                        <div className="text-xl font-bold text-sky-600">${booking.totalPrice.toLocaleString()}</div>
                        <div className="text-xs text-slate-400">Total</div>
                      </div>
                      {booking.status !== 'cancelled' && tab === 'upcoming' && (
                        <button onClick={() => cancelBooking(booking.id)} className="text-red-500 hover:text-red-700 border border-red-200 hover:bg-red-50 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1">
                          <XCircle className="w-4 h-4" /> Cancel
                        </button>
                      )}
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
