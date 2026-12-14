import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Plane,
  Hotel,
  Calendar,
  XCircle,
  CheckCircle,
  Clock,
  CreditCard,
  Loader2,
  AlertCircle,
  Briefcase,
  Receipt,
  Users,
} from 'lucide-react'
import { toast } from 'react-toastify'
import { bookingsAPI } from '../../api/index'

const STATUS_STYLE = {
  paid: 'bg-green-100 text-green-700',
  confirmed: 'bg-green-100 text-green-700',
  pending: 'bg-amber-100 text-amber-700',
  cancelled: 'bg-red-100 text-red-700',
}

const STATUS_ICON = {
  paid: CheckCircle,
  confirmed: CheckCircle,
  pending: Clock,
  cancelled: XCircle,
}

const PAYMENT_STYLE = {
  paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  unpaid: 'bg-slate-100 text-slate-600 border-slate-200',
  failed: 'bg-red-50 text-red-700 border-red-200',
  refunded: 'bg-purple-50 text-purple-700 border-purple-200',
}

function formatDate(dateStr) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export default function MyBookings() {
  const navigate = useNavigate()
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [tab, setTab] = useState('upcoming')
  const [cancellingId, setCancellingId] = useState(null)

  const fetchBookings = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await bookingsAPI.getAll({ limit: 100 })
      const data = res.data?.data ?? res.data ?? []
      setBookings(Array.isArray(data) ? data : [])
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load your bookings.')
      setBookings([])
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    fetchBookings()
  }, [fetchBookings])

  const todayStart = new Date()
  todayStart.setHours(0, 0, 0, 0)

  const isUpcomingBooking = (b) => {
    if (b.category) return b.category === 'upcoming'
    const travel = b.travelDate || b.checkIn
    return b.status !== 'cancelled' && (!travel || new Date(travel) >= todayStart)
  }

  const upcoming = bookings.filter(isUpcomingBooking)
  const previous = bookings.filter((b) => !isUpcomingBooking(b))
  const display = tab === 'upcoming' ? upcoming : previous

  async function cancelBooking(booking) {
    if (booking.isPastTravelDate) {
      toast.error('Cannot cancel a booking whose travel date has already passed')
      return
    }
    const label =
      booking.bookingType === 'hotel'
        ? booking.hotelId?.name || 'this hotel booking'
        : booking.transportationId?.carrierName || 'this transportation booking'
    if (!window.confirm(`Cancel "${label}"?`)) return

    setCancellingId(booking._id)
    try {
      const res = await bookingsAPI.cancel(booking._id)
      const updated = res.data?.data
      if (updated) {
        setBookings((bs) => bs.map((b) => (b._id === booking._id ? updated : b)))
      } else {
        await fetchBookings()
      }
      toast.success('Booking cancelled successfully')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to cancel booking')
    } finally {
      setCancellingId(null)
    }
  }

  function renderBookingName(booking) {
    if (booking.bookingType === 'hotel') {
      return booking.hotelId?.name || 'Hotel Reservation'
    }
    const t = booking.transportationId
    return t ? `${t.carrierName} • ${t.origin} → ${t.destination}` : 'Transportation Reservation'
  }

  function renderDestination(booking) {
    if (booking.bookingType === 'hotel') {
      return booking.hotelId?.destinationId?.name || 'Hotel Stay'
    }
    const t = booking.transportationId
    return t ? `${t.type?.toUpperCase()} • ${t.destination}` : 'Journey'
  }

  return (
    <div className="min-h-screen bg-sky-50/50 py-10">
      <div className="max-w-5xl mx-auto px-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">My Bookings</h1>
            <p className="text-slate-500 mt-1">
              {loading ? 'Loading bookings...' : `${bookings.length} total booking${bookings.length !== 1 ? 's' : ''}`}
            </p>
          </div>
          <div className="flex gap-2">
            <button
              onClick={() => navigate('/hotels')}
              className="bg-sky-500 hover:bg-sky-600 text-white font-semibold px-4 py-2.5 rounded-xl text-sm transition-colors"
            >
              Book Hotel
            </button>
            <button
              onClick={() => navigate('/transportation')}
              className="border border-sky-200 bg-white text-sky-600 hover:bg-sky-50 font-semibold px-4 py-2.5 rounded-xl text-sm transition-colors"
            >
              Book Transport
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="flex gap-2 mb-6 bg-white rounded-xl border border-sky-100 p-1 shadow-sm w-fit">
          {['upcoming', 'previous'].map((t) => (
            <button
              key={t}
              onClick={() => setTab(t)}
              className={`px-5 py-2 rounded-lg font-semibold text-sm capitalize transition-colors ${
                tab === t ? 'bg-sky-500 text-white shadow-sm' : 'text-slate-500 hover:text-sky-600'
              }`}
            >
              {t} ({t === 'upcoming' ? upcoming.length : previous.length})
            </button>
          ))}
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex justify-center py-24">
            <Loader2 className="w-10 h-10 text-sky-400 animate-spin" />
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center">
            <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-2" />
            <p className="text-red-700 font-medium mb-4">{error}</p>
            <button
              onClick={fetchBookings}
              className="bg-red-600 hover:bg-red-700 text-white text-sm font-medium px-5 py-2 rounded-xl"
            >
              Retry
            </button>
          </div>
        )}

        {/* Empty */}
        {!loading && !error && display.length === 0 && (
          <div className="text-center py-20 bg-white rounded-2xl border border-sky-100">
            <Plane className="w-16 h-16 text-sky-200 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-slate-700 mb-2">No {tab} bookings</h3>
            <p className="text-slate-500 mb-6">
              {tab === 'upcoming' ? 'Start planning your next trip!' : 'Your past and cancelled bookings will appear here.'}
            </p>
            {tab === 'upcoming' && (
              <button
                onClick={() => navigate('/hotels')}
                className="bg-sky-500 text-white px-6 py-3 rounded-xl hover:bg-sky-600 transition-colors font-semibold"
              >
                Book Now
              </button>
            )}
          </div>
        )}

        {/* List */}
        {!loading && !error && display.length > 0 && (
          <div className="space-y-4">
            {display.map((booking) => {
              const StatusIcon = STATUS_ICON[booking.status] || Clock
              const isHotel = booking.bookingType === 'hotel'
              const isPaid = booking.paymentStatus === 'paid'
              const canPay = booking.status !== 'cancelled' && !isPaid && tab === 'upcoming'
              const canCancel = booking.status !== 'cancelled' && tab === 'upcoming'

              return (
                <div
                  key={booking._id}
                  className="bg-white rounded-2xl border border-sky-100 shadow-sm hover:shadow-md transition-shadow p-5 sm:p-6"
                >
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="flex items-start gap-4">
                      <div
                        className={`p-3 rounded-xl shrink-0 ${
                          isHotel ? 'bg-purple-100 text-purple-600' : 'bg-sky-100 text-sky-600'
                        }`}
                      >
                        {isHotel ? <Hotel className="w-6 h-6" /> : <Plane className="w-6 h-6" />}
                      </div>
                      <div>
                        <div className="flex items-center gap-2 flex-wrap mb-1">
                          <h3 className="font-bold text-slate-800">{renderBookingName(booking)}</h3>
                          <span
                            className={`text-xs font-bold px-2 py-0.5 rounded-full flex items-center gap-1 capitalize ${
                              STATUS_STYLE[booking.status] || 'bg-slate-100 text-slate-600'
                            }`}
                          >
                            <StatusIcon className="w-3 h-3" /> {booking.status}
                          </span>
                          <span
                            className={`text-xs font-medium px-2 py-0.5 rounded-full border capitalize ${
                              PAYMENT_STYLE[booking.paymentStatus] || PAYMENT_STYLE.unpaid
                            }`}
                          >
                            Payment: {booking.paymentStatus}
                          </span>
                        </div>
                        <p className="text-slate-500 text-sm mb-2">{renderDestination(booking)}</p>
                        <div className="flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
                          <span className="flex items-center gap-1">
                            <Calendar className="w-3 h-3 text-sky-400" />
                            {isHotel
                              ? `${formatDate(booking.checkIn)} → ${formatDate(booking.checkOut)}`
                              : formatDate(booking.travelDate || booking.transportationId?.departureTime)}
                          </span>
                          <span className="flex items-center gap-1">
                            <Users className="w-3 h-3 text-sky-400" />
                            {isHotel
                              ? `${booking.guests} guest${booking.guests !== 1 ? 's' : ''}`
                              : `${booking.travelers} traveler${booking.travelers !== 1 ? 's' : ''}`}
                          </span>
                          {booking.confirmationNumber && (
                            <span className="text-sky-600 font-mono font-medium">
                              #{booking.confirmationNumber}
                            </span>
                          )}
                          {booking.paymentId?.confirmationNumber && (
                            <span className="text-emerald-600 font-mono font-medium">
                              Pay #{booking.paymentId.confirmationNumber}
                            </span>
                          )}
                          {booking.tripId && (
                            <button
                              onClick={() => navigate(`/trips/${booking.tripId._id}`)}
                              className="text-sky-600 hover:underline flex items-center gap-1 font-medium"
                            >
                              <Briefcase className="w-3 h-3" />
                              {booking.tripId.title || booking.tripId.destinationId?.name || 'Linked Trip'}
                            </button>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center justify-between sm:flex-col sm:items-end gap-3 shrink-0">
                      <div className="sm:text-right">
                        <div className="text-xl font-bold text-sky-600">
                          ${Number(booking.totalPrice).toLocaleString()}
                        </div>
                        <div className="text-xs text-slate-400">Total</div>
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {canPay && (
                          <button
                            onClick={() => navigate(`/bookings/summary?bookingId=${booking._id}`)}
                            className="bg-sky-500 hover:bg-sky-600 text-white px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1"
                          >
                            <CreditCard className="w-3.5 h-3.5" /> Pay Now
                          </button>
                        )}
                        {isPaid && (
                          <button
                            onClick={() => navigate(`/bookings/confirmation?bookingId=${booking._id}`)}
                            className="bg-emerald-50 hover:bg-emerald-100 text-emerald-700 border border-emerald-200 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1"
                          >
                            <Receipt className="w-3.5 h-3.5" /> Receipt
                          </button>
                        )}
                        {canCancel && (
                          <button
                            onClick={() => cancelBooking(booking)}
                            disabled={cancellingId === booking._id}
                            className="text-red-500 hover:text-red-700 border border-red-200 hover:bg-red-50 disabled:opacity-50 px-3 py-1.5 rounded-lg text-sm font-medium transition-colors flex items-center gap-1"
                          >
                            {cancellingId === booking._id ? (
                              <Loader2 className="w-4 h-4 animate-spin" />
                            ) : (
                              <XCircle className="w-4 h-4" />
                            )}
                            Cancel
                          </button>
                        )}
                      </div>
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
