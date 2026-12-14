import { useState, useEffect, useCallback } from 'react'
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import { CheckCircle, Plane, Hotel, ArrowRight, Home, Loader2, AlertCircle, Shield } from 'lucide-react'
import { bookingsAPI, paymentsAPI } from '../../api/index'

function formatDate(dateStr) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export default function BookingConfirmation() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()

  const bookingId =
    searchParams.get('bookingId') ||
    location.state?.bookingId ||
    sessionStorage.getItem('lastConfirmationBookingId') ||
    ''
  const paymentId = searchParams.get('paymentId') || location.state?.paymentId || ''

  const [booking, setBooking] = useState(null)
  const [payment, setPayment] = useState(null)
  const [loading, setLoading] = useState(Boolean(bookingId || paymentId))
  const [error, setError] = useState(null)

  const loadConfirmation = useCallback(async () => {
    if (!bookingId && !paymentId) {
      setLoading(false)
      return
    }
    setLoading(true)
    setError(null)
    try {
      let fetchedBooking = null
      let fetchedPayment = null

      if (bookingId) {
        const [bkRes, payRes] = await Promise.all([
          bookingsAPI.getById(bookingId),
          paymentsAPI.getByBooking(bookingId),
        ])
        fetchedBooking = bkRes.data?.data ?? bkRes.data
        const payments = payRes.data?.data ?? []
        fetchedPayment =
          (paymentId ? payments.find((p) => p._id === paymentId) : null) ||
          payRes.data?.confirmedPayment ||
          payRes.data?.latestPayment ||
          null
      } else if (paymentId) {
        const payRes = await paymentsAPI.getById(paymentId)
        fetchedPayment = payRes.data?.data ?? payRes.data
        const bId =
          typeof fetchedPayment?.bookingId === 'object'
            ? fetchedPayment.bookingId?._id
            : fetchedPayment?.bookingId
        if (bId) {
          const bkRes = await bookingsAPI.getById(bId)
          fetchedBooking = bkRes.data?.data ?? bkRes.data
        }
      }

      setBooking(fetchedBooking)
      setPayment(fetchedPayment)
    } catch (err) {
      setError(err.response?.data?.message || 'Unable to load booking confirmation.')
    } finally {
      setLoading(false)
    }
  }, [bookingId, paymentId])

  useEffect(() => {
    loadConfirmation()
  }, [loadConfirmation])

  if (loading) {
    return (
      <div className="min-h-screen bg-sky-50/50 flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-sky-500 animate-spin" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-sky-50/50 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl border border-sky-100 p-8 max-w-md w-full text-center">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-slate-800 mb-2">Unable to load confirmation</h2>
          <p className="text-slate-500 text-sm mb-6">{error}</p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => navigate('/bookings')}
              className="border border-sky-200 text-sky-600 px-4 py-2 rounded-xl text-sm font-medium"
            >
              My Bookings
            </button>
            <button
              onClick={loadConfirmation}
              className="bg-sky-500 text-white px-4 py-2 rounded-xl text-sm font-medium"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (!booking || !payment) {
    return (
      <div className="min-h-screen bg-sky-50/50 flex items-center justify-center px-4">
        <div className="text-center bg-white rounded-2xl border border-sky-100 p-8 max-w-md w-full">
          <h2 className="text-xl font-bold text-slate-700 mb-3">No confirmation found</h2>
          <p className="text-slate-500 text-sm mb-6">
            View your confirmed bookings and receipts in My Bookings.
          </p>
          <button
            onClick={() => navigate('/bookings')}
            className="bg-sky-500 hover:bg-sky-600 text-white font-medium px-6 py-2.5 rounded-xl"
          >
            Go to My Bookings
          </button>
        </div>
      </div>
    )
  }

  const isHotel = booking.bookingType === 'hotel'
  const hotel = booking.hotelId
  const transport = booking.transportationId
  const itemName = isHotel ? hotel?.name || 'Hotel Stay' : transport?.carrierName || 'Transportation'

  return (
    <div className="min-h-screen bg-sky-50/50 flex items-center justify-center py-10 px-4">
      <div className="max-w-lg w-full">
        {/* Success banner */}
        <div className="text-center mb-8">
          <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-14 h-14 text-green-500" />
          </div>
          <h1 className="text-3xl font-bold text-slate-800 mb-2">Booking Confirmed!</h1>
          <p className="text-slate-500">
            Your payment has been verified and saved. Have a wonderful trip!
          </p>
        </div>

        {/* Confirmation card */}
        <div className="bg-white rounded-2xl border border-sky-100 shadow-md overflow-hidden mb-6">
          <div className="bg-gradient-to-r from-sky-600 to-sky-800 p-5 text-white">
            <div className="flex items-center justify-between gap-4">
              <div>
                <p className="text-sky-200 text-xs mb-1">Payment Confirmation Number</p>
                <p className="text-2xl font-bold font-mono tracking-wider">{payment.confirmationNumber}</p>
                <p className="text-sky-200 text-xs mt-1 font-mono">
                  Ref: {payment.transactionRef} • Booking: {booking.confirmationNumber}
                </p>
              </div>
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center shrink-0 ${
                  isHotel ? 'bg-purple-500/40' : 'bg-sky-500/40'
                }`}
              >
                {isHotel ? <Hotel className="w-6 h-6" /> : <Plane className="w-6 h-6" />}
              </div>
            </div>
          </div>

          <div className="p-6 space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Booking Type</span>
              <span className="font-semibold text-slate-800 capitalize">{booking.bookingType}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Name</span>
              <span className="font-semibold text-slate-800">{itemName}</span>
            </div>
            {isHotel ? (
              <>
                {hotel?.destinationId?.name && (
                  <div className="flex justify-between">
                    <span className="text-slate-500">Destination</span>
                    <span className="font-semibold">{hotel.destinationId.name}</span>
                  </div>
                )}
                <div className="flex justify-between">
                  <span className="text-slate-500">Check-in</span>
                  <span className="font-semibold">{formatDate(booking.checkIn)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Check-out</span>
                  <span className="font-semibold">{formatDate(booking.checkOut)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Guests</span>
                  <span className="font-semibold">{booking.guests}</span>
                </div>
              </>
            ) : (
              <>
                <div className="flex justify-between">
                  <span className="text-slate-500">Route</span>
                  <span className="font-semibold">
                    {transport?.origin} → {transport?.destination}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Travel Date</span>
                  <span className="font-semibold">{formatDate(booking.travelDate || transport?.departureTime)}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Travelers</span>
                  <span className="font-semibold">{booking.travelers}</span>
                </div>
              </>
            )}

            {payment.cardLastFour && (
              <div className="flex justify-between">
                <span className="text-slate-500">Card Used (Demo)</span>
                <span className="font-mono text-slate-700">•••• {payment.cardLastFour}</span>
              </div>
            )}

            <div className="flex justify-between">
              <span className="text-slate-500">Payment Status</span>
              <span className="font-bold text-green-600 flex items-center gap-1 capitalize">
                <CheckCircle className="w-3.5 h-3.5" /> {payment.status} ({booking.paymentStatus})
              </span>
            </div>

            <div className="border-t border-sky-100 pt-3 flex justify-between font-bold text-lg">
              <span className="text-slate-800">Amount Paid</span>
              <span className="text-sky-600">${Number(payment.amount).toLocaleString()}</span>
            </div>

            {payment.isDemo && (
              <div className="bg-sky-50 border border-sky-100 rounded-xl p-3 text-xs text-sky-700 flex items-center gap-2">
                <Shield className="w-4 h-4 shrink-0" />
                Demo simulation receipt — no real financial transaction occurred.
              </div>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button
            onClick={() => navigate('/bookings')}
            className="flex-1 bg-sky-500 hover:bg-sky-600 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            <ArrowRight className="w-4 h-4" /> View My Bookings
          </button>
          <button
            onClick={() => navigate('/')}
            className="flex-1 border-2 border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
          >
            <Home className="w-4 h-4" /> Go Home
          </button>
        </div>
      </div>
    </div>
  )
}
