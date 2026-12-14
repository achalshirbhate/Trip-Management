import { useNavigate } from 'react-router-dom'
import { CheckCircle, Plane, Hotel, Download, ArrowRight, Home } from 'lucide-react'

export default function BookingConfirmation() {
  const navigate = useNavigate()
  const confirmation = JSON.parse(sessionStorage.getItem('paymentConfirmation') || 'null')

  if (!confirmation) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <h2 className="text-xl font-bold text-slate-700 mb-3">No confirmation found</h2>
        <button onClick={() => navigate('/bookings')} className="text-sky-600 font-medium">Go to My Bookings</button>
      </div>
    </div>
  )

  const { booking } = confirmation
  const isHotel = booking.type === 'hotel'

  return (
    <div className="min-h-screen bg-sky-50/50 flex items-center justify-center py-10 px-4">
      <div className="max-w-lg w-full">
        {/* Success animation */}
        <div className="text-center mb-8">
          <div className="w-24 h-24 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
            <CheckCircle className="w-14 h-14 text-green-500" />
          </div>
          <h1 className="text-3xl font-bold text-slate-800 mb-2">Booking Confirmed!</h1>
          <p className="text-slate-500">Your booking has been successfully confirmed. Have a great trip!</p>
        </div>

        {/* Confirmation card */}
        <div className="bg-white rounded-2xl border border-sky-100 shadow-md overflow-hidden mb-6">
          <div className="bg-gradient-to-r from-sky-600 to-sky-800 p-5 text-white">
            <div className="flex items-center justify-between">
              <div>
                <p className="text-sky-200 text-xs mb-1">Confirmation Number</p>
                <p className="text-2xl font-bold font-mono tracking-wider">{confirmation.confirmationNo}</p>
              </div>
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${isHotel ? 'bg-purple-500/40' : 'bg-sky-500/40'}`}>
                {isHotel ? <Hotel className="w-6 h-6" /> : <Plane className="w-6 h-6" />}
              </div>
            </div>
          </div>
          <div className="p-6 space-y-3 text-sm">
            <div className="flex justify-between">
              <span className="text-slate-500">Booking Type</span>
              <span className="font-semibold text-slate-800 capitalize">{booking.type}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-slate-500">Name</span>
              <span className="font-semibold text-slate-800">{booking.item?.name || booking.item?.carrierName}</span>
            </div>
            {isHotel ? (
              <>
                <div className="flex justify-between">
                  <span className="text-slate-500">Check-in</span>
                  <span className="font-semibold">{booking.checkIn}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Check-out</span>
                  <span className="font-semibold">{booking.checkOut}</span>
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
                  <span className="font-semibold">{booking.item?.origin} → {booking.item?.destination}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-slate-500">Travelers</span>
                  <span className="font-semibold">{booking.travelers}</span>
                </div>
              </>
            )}
            <div className="flex justify-between">
              <span className="text-slate-500">Payment Status</span>
              <span className="font-bold text-green-600 flex items-center gap-1"><CheckCircle className="w-3.5 h-3.5" /> Paid</span>
            </div>
            <div className="border-t border-sky-100 pt-3 flex justify-between font-bold text-lg">
              <span className="text-slate-800">Amount Paid</span>
              <span className="text-sky-600">${confirmation.amount?.toLocaleString()}</span>
            </div>
          </div>
        </div>

        <div className="flex flex-col sm:flex-row gap-3">
          <button onClick={() => navigate('/bookings')} className="flex-1 bg-sky-500 hover:bg-sky-600 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2">
            <ArrowRight className="w-4 h-4" /> View My Bookings
          </button>
          <button onClick={() => navigate('/')} className="flex-1 border-2 border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2">
            <Home className="w-4 h-4" /> Go Home
          </button>
        </div>
      </div>
    </div>
  )
}
