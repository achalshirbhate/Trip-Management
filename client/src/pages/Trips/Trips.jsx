import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, MapPin, Calendar, Users, Trash2, Eye, Plane } from 'lucide-react'
import { mockDestinations } from '../../utils/mockData'
import { toast } from 'react-toastify'

const SAMPLE_TRIPS = [
  { id: '1', destinationId: '1', departureDate: '2025-08-15', returnDate: '2025-08-22', travelers: 2, budget: 5000, status: 'planned' },
  { id: '2', destinationId: '2', departureDate: '2025-09-05', returnDate: '2025-09-12', travelers: 1, budget: 2000, status: 'planned' },
  { id: '3', destinationId: '3', departureDate: '2025-10-10', returnDate: '2025-10-20', travelers: 3, budget: 9000, status: 'planned' },
]

export default function Trips() {
  const navigate = useNavigate()
  const [trips, setTrips] = useState(() => {
    const stored = JSON.parse(localStorage.getItem('mockTrips') || '[]')
    return [...SAMPLE_TRIPS, ...stored]
  })

  function deleteTrip(id) {
    setTrips(ts => ts.filter(t => t.id !== id))
    toast.success('Trip deleted')
  }

  function getDestName(id) {
    return mockDestinations.find(d => d.id === id)?.name || 'Unknown'
  }

  function getDestImg(id) {
    return mockDestinations.find(d => d.id === id)?.images[0]
  }

  return (
    <div className="min-h-screen bg-sky-50/50 py-10">
      <div className="max-w-6xl mx-auto px-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">My Trips</h1>
            <p className="text-slate-500 mt-1">{trips.length} trip{trips.length !== 1 ? 's' : ''} planned</p>
          </div>
          <button onClick={() => navigate('/trips/new')} className="bg-sky-500 hover:bg-sky-600 text-white font-semibold px-5 py-3 rounded-xl flex items-center gap-2 transition-colors">
            <Plus className="w-4 h-4" /> Plan New Trip
          </button>
        </div>

        {trips.length === 0 ? (
          <div className="text-center py-24 bg-white rounded-2xl border border-sky-100">
            <Plane className="w-16 h-16 text-sky-200 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-slate-700 mb-2">No trips yet</h3>
            <p className="text-slate-500 mb-6">Start planning your first adventure!</p>
            <button onClick={() => navigate('/trips/new')} className="bg-sky-500 text-white px-6 py-3 rounded-xl hover:bg-sky-600 transition-colors font-semibold">Plan a Trip</button>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {trips.map(trip => (
              <div key={trip.id} className="bg-white rounded-2xl shadow-md border border-sky-100 overflow-hidden hover:shadow-xl transition-shadow group">
                <div className="relative h-44 overflow-hidden">
                  <img src={getDestImg(trip.destinationId)} alt={getDestName(trip.destinationId)} className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500" />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 to-transparent" />
                  <span className={`absolute top-3 right-3 text-xs font-bold px-2 py-1 rounded-full ${trip.status === 'planned' ? 'bg-green-100 text-green-700' : 'bg-slate-100 text-slate-600'}`}>{trip.status}</span>
                </div>
                <div className="p-5">
                  <h3 className="font-bold text-slate-800 text-lg mb-3 flex items-center gap-1">
                    <MapPin className="w-4 h-4 text-sky-500 shrink-0" />
                    {getDestName(trip.destinationId).split(',')[0]}
                  </h3>
                  <div className="space-y-1.5 text-sm text-slate-600 mb-4">
                    <div className="flex items-center gap-2"><Calendar className="w-4 h-4 text-sky-400" />{new Date(trip.departureDate).toLocaleDateString('en-US', { month:'short', day:'numeric' })} – {new Date(trip.returnDate).toLocaleDateString('en-US', { month:'short', day:'numeric', year:'numeric' })}</div>
                    <div className="flex items-center gap-2"><Users className="w-4 h-4 text-sky-400" />{trip.travelers} traveler{trip.travelers > 1 ? 's' : ''}</div>
                    <div className="flex items-center gap-2 font-semibold text-sky-600"><span className="text-sky-400 font-bold text-base">$</span>Budget: ${Number(trip.budget).toLocaleString()}</div>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => navigate(`/trips/${trip.id}`)} className="flex-1 bg-sky-50 hover:bg-sky-100 text-sky-600 font-medium py-2 rounded-xl flex items-center justify-center gap-1 transition-colors text-sm">
                      <Eye className="w-4 h-4" /> View
                    </button>
                    <button onClick={() => deleteTrip(trip.id)} className="p-2 bg-red-50 hover:bg-red-100 text-red-500 rounded-xl transition-colors">
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
