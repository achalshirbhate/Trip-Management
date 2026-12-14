import { useState, useEffect, useCallback } from 'react'
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import {
  CreditCard,
  Shield,
  CheckCircle,
  Plane,
  Hotel,
  ArrowLeft,
  Lock,
  Loader2,
  AlertCircle,
  Briefcase,
} from 'lucide-react'
import { toast } from 'react-toastify'
import { bookingsAPI, paymentsAPI } from '../../api/index'
import { useAuth } from '../../context/AuthContext'

function formatDate(dateStr) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export default function BookingSummary() {
  const navigate = useNavigate()
  const location = useLocation()
  const [searchParams] = useSearchParams()
  const { user } = useAuth()

  const bookingId =
    searchParams.get('bookingId') ||
    location.state?.bookingId ||
    sessionStorage.getItem('pendingBookingId') ||
    ''

  const [booking, setBooking] = useState(null)
  const [fetching, setFetching] = useState(Boolean(bookingId))
  const [fetchError, setFetchError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [paymentError, setPaymentError] = useState(null)
  const [simulateFailure, setSimulateFailure] = useState(false)

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm()

  const fetchBooking = useCallback(async () => {
    if (!bookingId) {
      setFetching(false)
      return
    }
    setFetching(true)
    setFetchError(null)
    try {
      const res = await bookingsAPI.getById(bookingId)
      const data = res.data?.data ?? res.data
      setBooking(data)
      const defaultName = data?.travelerDetails?.fullName || user?.fullName || ''
      if (defaultName) setValue('cardHolder', defaultName)
    } catch (err) {
      setFetchError(err.response?.data?.message || 'Unable to load booking summary.')
      setBooking(null)
    } finally {
      setFetching(false)
    }
  }, [bookingId, user, setValue])

  useEffect(() => {
    fetchBooking()
  }, [fetchBooking])

  async function onSubmit(cardData) {
    if (!booking) return
    setSubmitting(true)
    setPaymentError(null)

    // Extract ONLY last 4 digits on client; raw cardNumber, expiry, and CVV are NEVER sent to backend
    const digitsOnly = String(cardData.cardNumber || '').replace(/\D/g, '')
    const cardLastFour = digitsOnly.slice(-4)

    try {
      let paymentId = null

      try {
        const createRes = await paymentsAPI.create({
          bookingId: booking._id,
          cardHolderName: cardData.cardHolder?.trim() || '',
          cardLastFour,
          paymentMethod: 'demo_card',
        })
        paymentId = createRes.data?.data?._id
      } catch (createErr) {
        // If a pending payment already exists (e.g., interrupted previous attempt), retrieve it and verify
        if (createErr.response?.status === 409 && createErr.response?.data?.data?._id) {
          paymentId = createErr.response.data.data._id
        } else {
          throw createErr
        }
      }

      const verifyRes = await paymentsAPI.verify({
        paymentId,
        bookingId: booking._id,
        simulateFailure,
      })

      const confirmedPayment = verifyRes.data?.data
      sessionStorage.removeItem('pendingBookingId')
      sessionStorage.setItem('lastConfirmationBookingId', booking._id)
      toast.success('Payment verified and booking confirmed!')
      navigate(
        `/bookings/confirmation?bookingId=${booking._id}&paymentId=${confirmedPayment?._id || paymentId}`,
        {
          state: { bookingId: booking._id, paymentId: confirmedPayment?._id || paymentId },
        }
      )
    } catch (err) {
      const msg = err.response?.data?.message || 'Payment verification failed. Please try again.'
      setPaymentError(msg)
      toast.error(msg)
      // Refresh booking status from MongoDB (e.g., paymentStatus: 'failed')
      await fetchBooking()
    } finally {
      setSubmitting(false)
    }
  }

  if (fetching) {
    return (
      <div className="min-h-screen bg-sky-50/50 flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-sky-500 animate-spin" />
      </div>
    )
  }

  if (fetchError) {
    return (
      <div className="min-h-screen bg-sky-50/50 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl border border-sky-100 shadow-sm p-8 max-w-md w-full text-center">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-slate-800 mb-2">Unable to load booking</h2>
          <p className="text-slate-500 text-sm mb-6">{fetchError}</p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => navigate('/bookings')}
              className="text-sky-600 border border-sky-200 hover:bg-sky-50 px-4 py-2 rounded-xl text-sm font-medium"
            >
              My Bookings
            </button>
            <button
              onClick={fetchBooking}
              className="bg-sky-500 hover:bg-sky-600 text-white px-4 py-2 rounded-xl text-sm font-medium"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    )
  }

  if (!booking) {
    return (
      <div className="min-h-screen bg-sky-50/50 flex items-center justify-center px-4">
        <div className="text-center bg-white rounded-2xl border border-sky-100 p-8 max-w-md w-full">
          <h2 className="text-xl font-bold text-slate-700 mb-3">No booking selected</h2>
          <p className="text-slate-500 text-sm mb-6">
            Choose a hotel or transportation option to start a booking.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 justify-center">
            <button
              onClick={() => navigate('/hotels')}
              className="bg-sky-500 hover:bg-sky-600 text-white font-medium px-5 py-2.5 rounded-xl"
            >
              Browse Hotels
            </button>
            <button
              onClick={() => navigate('/bookings')}
              className="border border-sky-200 text-sky-600 hover:bg-sky-50 font-medium px-5 py-2.5 rounded-xl"
            >
              My Bookings
            </button>
          </div>
        </div>
      </div>
    )
  }

  const isHotel = booking.bookingType === 'hotel'
  const hotel = booking.hotelId
  const transport = booking.transportationId
  const itemName = isHotel ? hotel?.name || 'Hotel Booking' : transport?.carrierName || 'Transportation Booking'
  const isAlreadyPaid = booking.paymentStatus === 'paid' || booking.status === 'paid'
  const isCancelled = booking.status === 'cancelled'

  return (
    <div className="min-h-screen bg-sky-50/50 py-10">
      <div className="max-w-4xl mx-auto px-4">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-slate-500 hover:text-sky-600 mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <div className="flex flex-wrap items-center justify-between gap-2 mb-8">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">Booking Summary</h1>
            <p className="text-sm text-slate-500 mt-1">
              Booking Reference: <span className="font-mono font-semibold text-sky-700">{booking.confirmationNumber}</span>
            </p>
          </div>
          <span className="inline-flex items-center gap-1.5 text-xs font-semibold bg-amber-100 text-amber-800 px-3 py-1.5 rounded-full">
            Demo Payment Simulation Mode
          </span>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Summary card */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white rounded-2xl border border-sky-100 shadow-sm p-6">
              <div
                className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${
                  isHotel ? 'bg-purple-100 text-purple-600' : 'bg-sky-100 text-sky-600'
                }`}
              >
                {isHotel ? <Hotel className="w-6 h-6" /> : <Plane className="w-6 h-6" />}
              </div>
              <h2 className="font-bold text-slate-800 text-lg mb-1">{itemName}</h2>
              {isHotel && hotel?.destinationId?.name && (
                <p className="text-xs text-sky-600 mb-4">{hotel.destinationId.name}</p>
              )}
              {!isHotel && transport && (
                <p className="text-xs text-sky-600 mb-4 capitalize">
                  {transport.type} • {transport.origin} → {transport.destination}
                </p>
              )}

              <div className="space-y-2.5 text-sm mt-3">
                {isHotel ? (
                  <>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Check-in</span>
                      <span className="font-medium">{formatDate(booking.checkIn)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Check-out</span>
                      <span className="font-medium">{formatDate(booking.checkOut)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Nights</span>
                      <span className="font-medium">{booking.nights || 1}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Guests</span>
                      <span className="font-medium">{booking.guests}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Rate / night</span>
                      <span className="font-medium">${hotel?.pricePerNight ?? 0}</span>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Type</span>
                      <span className="font-medium capitalize">{transport?.type}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Route</span>
                      <span className="font-medium">
                        {transport?.origin} → {transport?.destination}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Departure</span>
                      <span className="font-medium">{formatDate(booking.travelDate || transport?.departureTime)}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Travelers</span>
                      <span className="font-medium">{booking.travelers}</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">Price / person</span>
                      <span className="font-medium">${transport?.pricePerPerson ?? 0}</span>
                    </div>
                  </>
                )}

                {booking.tripId && (
                  <div className="flex justify-between items-center pt-1">
                    <span className="text-slate-500 flex items-center gap-1">
                      <Briefcase className="w-3.5 h-3.5 text-sky-500" /> Linked Trip
                    </span>
                    <span className="font-medium text-sky-700 truncate max-w-[140px]">
                      {booking.tripId.title || booking.tripId.destinationId?.name || 'Trip'}
                    </span>
                  </div>
                )}

                <div className="flex justify-between">
                  <span className="text-slate-500">Payment Status</span>
                  <span className="font-semibold capitalize text-slate-700">{booking.paymentStatus}</span>
                </div>

                <div className="border-t border-sky-100 pt-3 mt-3 flex justify-between font-bold text-lg">
                  <span className="text-slate-800">Total (Verified)</span>
                  <span className="text-sky-600">${Number(booking.totalPrice).toLocaleString()}</span>
                </div>
              </div>
            </div>

            <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 flex gap-2 text-sm text-sky-700">
              <Shield className="w-5 h-5 shrink-0 mt-0.5" />
              <span>
                Demo payment simulation only — no real charges occur, and raw card numbers or CVV are never transmitted or stored.
              </span>
            </div>
          </div>

          {/* Payment form */}
          <div className="lg:col-span-3 bg-white rounded-2xl border border-sky-100 shadow-sm p-6">
            <h2 className="font-bold text-slate-800 text-lg mb-4 flex items-center gap-2">
              <CreditCard className="w-5 h-5 text-sky-500" /> Demo Payment Checkout
            </h2>

            {isAlreadyPaid ? (
              <div className="bg-green-50 border border-green-200 rounded-xl p-5 text-center space-y-4">
                <CheckCircle className="w-12 h-12 text-green-500 mx-auto" />
                <div>
                  <h3 className="font-bold text-green-800 text-lg">Already Paid</h3>
                  <p className="text-sm text-green-700 mt-1">
                    Payment for this booking has already been verified and confirmed.
                  </p>
                </div>
                <button
                  onClick={() => navigate(`/bookings/confirmation?bookingId=${booking._id}`)}
                  className="bg-green-600 hover:bg-green-700 text-white font-semibold px-6 py-2.5 rounded-xl transition-colors"
                >
                  View Confirmation
                </button>
              </div>
            ) : isCancelled ? (
              <div className="bg-red-50 border border-red-200 rounded-xl p-5 text-center space-y-3">
                <AlertCircle className="w-10 h-10 text-red-500 mx-auto" />
                <h3 className="font-bold text-red-800">Booking Cancelled</h3>
                <p className="text-sm text-red-600">
                  This booking has been cancelled and cannot be paid.
                </p>
                <button
                  onClick={() => navigate('/bookings')}
                  className="bg-slate-700 hover:bg-slate-800 text-white font-medium px-5 py-2 rounded-xl text-sm"
                >
                  Back to My Bookings
                </button>
              </div>
            ) : (
              <>
                {(paymentError || booking.paymentStatus === 'failed') && (
                  <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm mb-4">
                    {paymentError || 'Previous payment attempt failed. Please verify your details and try again.'}
                  </div>
                )}

                <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
                  <div>
                    <label className="text-sm font-medium text-slate-700 block mb-1">Card Holder Name</label>
                    <input
                      {...register('cardHolder', { required: 'Card holder name is required' })}
                      placeholder="John Doe"
                      className={`w-full border rounded-xl px-4 py-3 outline-none text-sm ${
                        errors.cardHolder ? 'border-red-400' : 'border-slate-200 focus:border-sky-400'
                      }`}
                    />
                    {errors.cardHolder && <p className="text-red-500 text-xs mt-1">{errors.cardHolder.message}</p>}
                  </div>

                  <div>
                    <label className="text-sm font-medium text-slate-700 block mb-1">Demo Card Number</label>
                    <input
                      {...register('cardNumber', {
                        required: 'Card number is required',
                        validate: (v) => {
                          const digits = String(v || '').replace(/\D/g, '')
                          return (digits.length >= 13 && digits.length <= 19) || 'Enter 13–19 digits (use ending in 0000 to test decline)'
                        },
                      })}
                      placeholder="4111 1111 1111 4242"
                      maxLength={19}
                      className={`w-full border rounded-xl px-4 py-3 outline-none text-sm font-mono ${
                        errors.cardNumber ? 'border-red-400' : 'border-slate-200 focus:border-sky-400'
                      }`}
                    />
                    {errors.cardNumber && <p className="text-red-500 text-xs mt-1">{errors.cardNumber.message}</p>}
                    <p className="text-xs text-slate-400 mt-1 flex items-center gap-1">
                      <Lock className="w-3 h-3" /> Raw card number is never sent to or stored on the server
                    </p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-slate-700 block mb-1">Expiry</label>
                      <input
                        {...register('expiry', {
                          required: 'Expiry is required',
                          pattern: { value: /^(0[1-9]|1[0-2])\/\d{2}$/, message: 'Use MM/YY format' },
                        })}
                        placeholder="12/28"
                        maxLength={5}
                        className={`w-full border rounded-xl px-4 py-3 outline-none text-sm ${
                          errors.expiry ? 'border-red-400' : 'border-slate-200 focus:border-sky-400'
                        }`}
                      />
                      {errors.expiry && <p className="text-red-500 text-xs mt-1">{errors.expiry.message}</p>}
                    </div>
                    <div>
                      <label className="text-sm font-medium text-slate-700 block mb-1">CVV</label>
                      <input
                        {...register('cvv', {
                          required: 'CVV is required',
                          pattern: { value: /^\d{3,4}$/, message: 'Enter 3 or 4 digits' },
                        })}
                        placeholder="•••"
                        maxLength={4}
                        type="password"
                        className={`w-full border rounded-xl px-4 py-3 outline-none text-sm ${
                          errors.cvv ? 'border-red-400' : 'border-slate-200 focus:border-sky-400'
                        }`}
                      />
                      {errors.cvv && <p className="text-red-500 text-xs mt-1">{errors.cvv.message}</p>}
                    </div>
                  </div>

                  <label className="flex items-center gap-2 text-xs text-slate-600 bg-slate-50 border border-slate-200 rounded-xl px-3 py-2.5 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={simulateFailure}
                      onChange={(e) => setSimulateFailure(e.target.checked)}
                      className="rounded border-slate-300 text-sky-600 focus:ring-sky-500"
                    />
                    Simulate declined payment (demo test mode)
                  </label>

                  <button
                    type="submit"
                    disabled={submitting}
                    className="w-full bg-sky-500 hover:bg-sky-600 disabled:bg-sky-300 text-white font-bold py-4 rounded-xl transition-colors flex items-center justify-center gap-2 text-lg"
                  >
                    {submitting ? <Loader2 className="w-5 h-5 animate-spin" /> : null}
                    {submitting ? 'Verifying Demo Payment...' : `Pay $${Number(booking.totalPrice).toLocaleString()}`}
                  </button>
                </form>
              </>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}
