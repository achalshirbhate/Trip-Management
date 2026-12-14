import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, MapPin, Calendar, Users, DollarSign, Edit3, Save, X, Map } from 'lucide-react'
import { mockDestinations } from '../../utils/mockData'
import { aggregateBookingCosts, computeBudgetStatus } from '../../utils/budgetCalculator'
import { toast } from 'react-toastify'

const SAMPLE_TRIPS = {
  '1': { id: '1', destinationId: '1', departureDate: '2025-08-15', returnDate: '2025-08-22', travelers: 2, budget: 5000, status: 'planned' },
  '2': { id: '2', destinationId: '2', departureDate: '2025-09-05', returnDate: '2025-09-12', travelers: 1, budget: 2000, status: 'planned' },
  '3': { id: '3', destinationId: '3', departureDate: '2025-10-10', returnDate: '2025-10-20', travelers: 3, budget: 9000, status: 'planned' },
}

const SAMPLE_BOOKINGS = [
  { id: 'b1', type: 'hotel', name: 'Le Grand Paris Hotel', totalPrice: 1920 },
  { id: 'b2', type: 'flight', name: 'Air France LHR→CDG', totalPrice: 360 },
]

export default function TripDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const [editing, setEditing] = useState(false)

  const stored = JSON.parse(localStorage.getItem('mockTrips') || '[]').find(t => t.id === id)
  const baseTrip = SAMPLE_TRIPS[id] || stored
  const [trip, setTrip] = useState(baseTrip)
  const [form, setForm] = useState({ ...baseTrip })

  if (!trip) return (
    <div className="min-h-screen flex items-center justify-center">
      <div className="text-center">
        <h2 className="text-xl font-bold text-slate-700 mb-3">Trip not found</h2>
        <button onClick={() => navigate('/trips')} className="text-sky-600 flex items-center gap-2 mx-auto hover:text-sky-700"><ArrowLeft className="w-4 h-4" /> Back to Trips</button>
      </div>
    </div>
  )

  const dest = mockDestinations.find(d => d.id === trip.destinationId)
  const totalSpend = aggregateBookingCosts(SAMPLE_BOOKINGS)
  const { remaining, isOverBudget, percentage } = computeBudgetStatus(totalSpend, Number(trip.budget))

  function saveEdit() {
    setTrip({ ...form })
    setEditing(false)
    toast.success('Trip updated!')
  }

  return (
    <div className="min-h-screen bg-sky-50/50 py-10">
      <div className="max-w-5xl mx-auto px-4">
        <button onClick={() => navigate('/trips')} className="flex items-center gap-2 text-slate-500 hover:text-sky-600 mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to My Trips
        </button>

        {/* Hero */}
        <div className="relative rounded-2xl overflow-hidden h-64 mb-8">
          <img src={dest?.images[0]} alt={dest?.name} className="w-full h-full object-cover" />
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/70 to-transparent" />
          <div className="absolute bottom-6 left-6 text-white">
            <div className="flex items-center gap-2 text-sky-300 text-sm mb-1"><MapPin className="w-4 h-4" />{dest?.name}</div>
            <h1 className="text-3xl font-bold">{dest?.name?.split(',')[0]} Trip</h1>
          </div>
          <div className="absolute top-4 right-4 flex gap-2">
            {!editing ? (
              <button onClick={() => setEditing(true)} className="bg-white/20 backdrop-blur-sm border border-white/30 text-white px-3 py-2 rounded-xl hover:bg-white/30 transition-colors flex items-center gap-2">
                <Edit3 className="w-4 h-4" /> Edit
              </button>
            ) : (
              <>
                <button onClick={saveEdit} className="bg-green-500 text-white px-3 py-2 rounded-xl flex items-center gap-2"><Save className="w-4 h-4" /> Save</button>
                <button onClick={() => setEditing(false)} className="bg-white/20 backdrop-blur-sm border border-white/30 text-white px-3 py-2 rounded-xl"><X className="w-4 h-4" /></button>
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Trip info */}
          <div className="lg:col-span-2 space-y-5">
            <div className="bg-white rounded-2xl border border-sky-100 shadow-sm p-6">
              <h2 className="font-bold text-slate-800 text-lg mb-5">Trip Details</h2>
              {editing ? (
                <div className="space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-slate-600 block mb-1">Departure</label>
                      <input type="date" value={form.departureDate} onChange={e => setForm(f => ({ ...f, departureDate: e.target.value }))} className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm" />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-slate-600 block mb-1">Return</label>
                      <input type="date" value={form.returnDate} onChange={e => setForm(f => ({ ...f, returnDate: e.target.value }))} className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm" />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-slate-600 block mb-1">Travelers</label>
                      <input type="number" min="1" value={form.travelers} onChange={e => setForm(f => ({ ...f, travelers: e.target.value }))} className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm" />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-slate-600 block mb-1">Budget ($)</label>
                      <input type="number" min="0" value={form.budget} onChange={e => setForm(f => ({ ...f, budget: e.target.value }))} className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm" />
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { icon: Calendar, label: 'Departure', value: new Date(trip.departureDate).toLocaleDateString('en-US', { weekday:'short', year:'numeric', month:'long', day:'numeric' }) },
                    { icon: Calendar, label: 'Return', value: new Date(trip.returnDate).toLocaleDateString('en-US', { weekday:'short', year:'numeric', month:'long', day:'numeric' }) },
                    { icon: Users, label: 'Travelers', value: `${trip.travelers} person${trip.travelers > 1 ? 's' : ''}` },
                    { icon: DollarSign, label: 'Budget', value: `$${Number(trip.budget).toLocaleString()}` },
                  ].map(({ icon: Icon, label, value }) => (
                    <div key={label} className="bg-sky-50 rounded-xl p-4">
                      <div className="flex items-center gap-2 text-sky-500 text-xs font-medium mb-1"><Icon className="w-3.5 h-3.5" />{label}</div>
                      <p className="font-semibold text-slate-800 text-sm">{value}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Bookings */}
            <div className="bg-white rounded-2xl border border-sky-100 shadow-sm p-6">
              <h2 className="font-bold text-slate-800 text-lg mb-4">Bookings</h2>
              <div className="space-y-3">
                {SAMPLE_BOOKINGS.map(b => (
                  <div key={b.id} className="flex items-center justify-between bg-sky-50 rounded-xl p-4">
                    <div>
                      <span className={`text-xs font-bold px-2 py-0.5 rounded-full mr-2 ${b.type === 'hotel' ? 'bg-purple-100 text-purple-700' : 'bg-sky-100 text-sky-700'}`}>{b.type}</span>
                      <span className="text-slate-700 font-medium text-sm">{b.name}</span>
                    </div>
                    <span className="text-sky-600 font-bold">${b.totalPrice.toLocaleString()}</span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Budget + Actions */}
          <div className="space-y-5">
            {/* Budget Tracker */}
            <div className="bg-white rounded-2xl border border-sky-100 shadow-sm p-6">
              <h2 className="font-bold text-slate-800 mb-4 flex items-center gap-2"><DollarSign className="w-5 h-5 text-sky-500" /> Budget Tracker</h2>
              <div className="mb-4">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-slate-500">Spent</span>
                  <span className="font-bold text-slate-800">${totalSpend.toLocaleString()}</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-3 mb-2">
                  <div className={`h-3 rounded-full transition-all ${isOverBudget ? 'bg-red-500' : 'bg-sky-500'}`} style={{ width: `${percentage}%` }} />
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Budget</span>
                  <span className="font-bold text-slate-800">${Number(trip.budget).toLocaleString()}</span>
                </div>
              </div>
              {isOverBudget ? (
                <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-600 font-medium">⚠️ Over budget by ${Math.abs(remaining).toLocaleString()}</div>
              ) : (
                <div className="bg-green-50 border border-green-200 rounded-xl p-3 text-sm text-green-600 font-medium">✅ Remaining: ${remaining.toLocaleString()}</div>
              )}
            </div>

            {/* Actions */}
            <div className="bg-white rounded-2xl border border-sky-100 shadow-sm p-6 space-y-2">
              <h2 className="font-bold text-slate-800 mb-3">Actions</h2>
              <button onClick={() => navigate(`/itinerary/${trip.id}`)} className="w-full bg-sky-500 hover:bg-sky-600 text-white font-medium py-3 rounded-xl flex items-center justify-center gap-2 transition-colors">
                <Map className="w-4 h-4" /> View Itinerary
              </button>
              <button onClick={() => navigate('/hotels')} className="w-full border border-sky-200 text-sky-600 hover:bg-sky-50 font-medium py-3 rounded-xl flex items-center justify-center gap-2 transition-colors">
                Book a Hotel
              </button>
              <button onClick={() => navigate('/transportation')} className="w-full border border-sky-200 text-sky-600 hover:bg-sky-50 font-medium py-3 rounded-xl flex items-center justify-center gap-2 transition-colors">
                Book Transport
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
