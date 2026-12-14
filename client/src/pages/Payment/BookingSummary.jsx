import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { CreditCard, Shield, CheckCircle, Plane, Hotel, Calendar, Users, ArrowLeft, Lock } from 'lucide-react'
import { toast } from 'react-toastify'

export default function BookingSummary() {
  const navigate = useNavigate()
  const [loading, setLoading] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm()
  const booking = JSON.parse(sessionStorage.getItem('pendingBooking') || 'null')

  if (!booking) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <h2 className="text-xl font-bold text-slate-700 mb-3">No booking selected</h2>
        <button onClick={() => navigate('/hotels')} className="text-sky-600 font-medium hover:text-sky-700 flex items-center gap-2 mx-auto"><ArrowLeft className="w-4 h-4" /> Browse Hotels</button>
      </div>
    </div>
  )

  const isHotel = booking.type === 'hotel'

  async function onSubmit(cardData) {
    setLoading(true)
    // Simulate payment — card data is NOT stored
    await new Promise(r => setTimeout(r, 1500))
    const confirmation = { confirmationNo: `WW-${Date.now().toString().slice(-8)}`, booking, amount: booking.totalPrice, paidAt: new Date().toISOString() }
    sessionStorage.setItem('paymentConfirmation', JSON.stringify(confirmation))
    sessionStorage.removeItem('pendingBooking')
    toast.success('Payment successful!')
    navigate('/bookings/confirmation')
    setLoading(false)
  }

  return (
    <div className="min-h-screen bg-sky-50/50 py-10">
      <div className="max-w-4xl mx-auto px-4">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-slate-500 hover:text-sky-600 mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <h1 className="text-3xl font-bold text-slate-800 mb-8">Booking Summary</h1>

        <div className="grid grid-cols-1 lg:grid-cols-5 gap-6">
          {/* Summary card */}
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white rounded-2xl border border-sky-100 shadow-sm p-6">
              <div className={`w-12 h-12 rounded-xl flex items-center justify-center mb-4 ${isHotel ? 'bg-purple-100 text-purple-600' : 'bg-sky-100 text-sky-600'}`}>
                {isHotel ? <Hotel className="w-6 h-6" /> : <Plane className="w-6 h-6" />}
              </div>
              <h2 className="font-bold text-slate-800 text-lg mb-4">{booking.item.name || booking.item.carrierName}</h2>
              <div className="space-y-2 text-sm">
                {isHotel ? (
                  <>
                    <div className="flex justify-between"><span className="text-slate-500">Check-in</span><span className="font-medium">{booking.checkIn}</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">Check-out</span><span className="font-medium">{booking.checkOut}</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">Nights</span><span className="font-medium">{booking.nights}</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">Guests</span><span className="font-medium">{booking.guests}</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">Rate/night</span><span className="font-medium">${booking.item.pricePerNight}</span></div>
                  </>
                ) : (
                  <>
                    <div className="flex justify-between"><span className="text-slate-500">Type</span><span className="font-medium capitalize">{booking.item.type}</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">Route</span><span className="font-medium">{booking.item.origin} → {booking.item.destination}</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">Travelers</span><span className="font-medium">{booking.travelers}</span></div>
                    <div className="flex justify-between"><span className="text-slate-500">Price/person</span><span className="font-medium">${booking.item.pricePerPerson}</span></div>
                  </>
                )}
                <div className="border-t border-sky-100 pt-3 mt-3 flex justify-between font-bold text-lg">
                  <span className="text-slate-800">Total</span>
                  <span className="text-sky-600">${booking.totalPrice.toLocaleString()}</span>
                </div>
              </div>
            </div>

            <div className="bg-sky-50 border border-sky-200 rounded-xl p-4 flex gap-2 text-sm text-sky-700">
              <Shield className="w-5 h-5 shrink-0 mt-0.5" />
              <span>Your payment is secured with 256-bit SSL encryption. Demo only — no real charges.</span>
            </div>
          </div>

          {/* Payment form */}
          <div className="lg:col-span-3 bg-white rounded-2xl border border-sky-100 shadow-sm p-6">
            <h2 className="font-bold text-slate-800 text-lg mb-6 flex items-center gap-2"><CreditCard className="w-5 h-5 text-sky-500" /> Demo Payment</h2>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Card Holder Name</label>
                <input {...register('cardHolder', { required: 'Required' })} placeholder="John Doe" className={`w-full border rounded-xl px-4 py-3 outline-none text-sm ${errors.cardHolder ? 'border-red-400' : 'border-slate-200 focus:border-sky-400'}`} />
                {errors.cardHolder && <p className="text-red-500 text-xs mt-1">{errors.cardHolder.message}</p>}
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Card Number</label>
                <input {...register('cardNumber', { required: 'Required' })} placeholder="•••• •••• •••• ••••" maxLength={19} className="w-full border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-sky-400 text-sm font-mono" />
                <p className="text-xs text-slate-400 mt-1 flex items-center gap-1"><Lock className="w-3 h-3" /> Card number is never stored</p>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">Expiry</label>
                  <input {...register('expiry', { required: 'Required' })} placeholder="MM/YY" maxLength={5} className="w-full border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-sky-400 text-sm" />
                </div>
                <div>
                  <label className="text-sm font-medium text-slate-700 block mb-1">CVV</label>
                  <input {...register('cvv', { required: 'Required' })} placeholder="•••" maxLength={4} className="w-full border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-sky-400 text-sm" type="password" />
                </div>
              </div>

              <button type="submit" disabled={loading} className="w-full bg-sky-500 hover:bg-sky-600 disabled:bg-sky-300 text-white font-bold py-4 rounded-xl transition-colors flex items-center justify-center gap-2 text-lg">
                {loading ? 'Processing...' : `Pay $${booking.totalPrice.toLocaleString()}`}
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  )
}
