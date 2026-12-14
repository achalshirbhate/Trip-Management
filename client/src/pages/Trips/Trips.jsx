import { useState, useEffect, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, MapPin, Calendar, Users, Trash2, Eye, Plane, ChevronLeft, ChevronRight } from 'lucide-react'
import { tripsAPI } from '../../api/index'
import { toast } from 'react-toastify'

const STATUS_BADGE = {
  planning: 'bg-sky-100 text-sky-700',
  upcoming: 'bg-green-100 text-green-700',
  completed: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-red-100 text-red-700',
}

export default function Trips() {
  const navigate = useNavigate()
  const [trips, setTrips] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [deletingId, setDeletingId] = useState(null)
  const [page, setPage] = useState(1)
  const [sortBy, setSortBy] = useState('createdAt')
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 12, pages: 1 })

  const fetchTrips = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await tripsAPI.getAll({ page, limit: 12, sortBy, order: sortBy === 'departureDate' ? 'asc' : 'desc' })
      const data = res.data?.data ?? res.data ?? []
      setTrips(Array.isArray(data) ? data : [])
      if (res.data?.pagination) setPagination(res.data.pagination)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load trips.')
    } finally {
      setLoading(false)
    }
  }, [page, sortBy])

  useEffect(() => {
    fetchTrips()
  }, [fetchTrips])

  async function deleteTrip(trip) {
    const label = trip.title || trip.destinationId?.name || 'this trip'
    if (!window.confirm(`Delete "${label}"? This cannot be undone.`)) return

    setDeletingId(trip._id)
    try {
      await tripsAPI.delete(trip._id)
      toast.success('Trip deleted')
      if (trips.length === 1 && page > 1) {
        setPage(p => p - 1)
      } else {
        await fetchTrips()
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete trip.')
    } finally {
      setDeletingId(null)
    }
  }

  function getDestName(trip) {
    return trip.destinationId?.name || 'Unknown Destination'
  }

  function getDestImg(trip) {
    return trip.destinationId?.images?.[0] || null
  }

  function formatDate(dateStr) {
    if (!dateStr) return ''
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', timeZone: 'UTC' })
  }

  function formatDateFull(dateStr) {
    if (!dateStr) return ''
    return new Date(dateStr).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
  }

  const totalCount = pagination.total ?? trips.length

  return (
    <div className="min-h-screen bg-sky-50/50 py-10">
      <div className="max-w-6xl mx-auto px-4">
        {/* Header */}
        <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-8 gap-4">
          <div>
            <h1 className="text-3xl font-bold text-slate-800">My Trips</h1>
            <p className="text-slate-500 mt-1">{totalCount} trip{totalCount !== 1 ? 's' : ''} planned</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <select
              value={sortBy}
              onChange={e => { setSortBy(e.target.value); setPage(1) }}
              aria-label="Sort trips"
              className="bg-white border border-slate-200 rounded-xl px-3 py-2.5 text-sm text-slate-700 outline-none focus:border-sky-400"
            >
              <option value="createdAt">Sort: Recently Created</option>
              <option value="departureDate">Sort: Departure Date</option>
              <option value="budget">Sort: Budget</option>
            </select>
            <button
              onClick={() => navigate('/trips/new')}
              className="bg-sky-500 hover:bg-sky-600 text-white font-semibold px-5 py-3 rounded-xl flex items-center gap-2 transition-colors"
            >
              <Plus className="w-4 h-4" /> Plan New Trip
            </button>
          </div>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex justify-center py-24">
            <div className="w-10 h-10 border-4 border-sky-200 border-t-sky-500 rounded-full animate-spin" />
          </div>
        )}

        {/* Error */}
        {!loading && error && (
          <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-5 mb-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
            <span>{error}</span>
            <button
              onClick={fetchTrips}
              className="bg-red-600 hover:bg-red-700 text-white text-sm font-medium px-4 py-2 rounded-lg transition-colors"
            >
              Retry
            </button>
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && trips.length === 0 && (
          <div className="text-center py-24 bg-white rounded-2xl border border-sky-100">
            <Plane className="w-16 h-16 text-sky-200 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-slate-700 mb-2">No trips yet</h3>
            <p className="text-slate-500 mb-6">Start planning your first adventure!</p>
            <button
              onClick={() => navigate('/trips/new')}
              className="bg-sky-500 text-white px-6 py-3 rounded-xl hover:bg-sky-600 transition-colors font-semibold"
            >
              Plan a Trip
            </button>
          </div>
        )}

        {/* Trip cards */}
        {!loading && !error && trips.length > 0 && (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {trips.map(trip => {
                const destName = getDestName(trip)
                const heading = trip.title || destName.split(',')[0]
                return (
                  <div
                    key={trip._id}
                    className="bg-white rounded-2xl shadow-md border border-sky-100 overflow-hidden hover:shadow-xl transition-shadow group"
                  >
                    <div className="relative h-44 overflow-hidden bg-sky-100">
                      {getDestImg(trip) ? (
                        <img
                          src={getDestImg(trip)}
                          alt={destName}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-sky-100">
                          <Plane className="w-12 h-12 text-sky-300" />
                        </div>
                      )}
                      <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 to-transparent" />
                      <span
                        className={`absolute top-3 right-3 text-xs font-bold px-2.5 py-1 rounded-full capitalize ${
                          STATUS_BADGE[trip.status] || 'bg-slate-100 text-slate-600'
                        }`}
                      >
                        {trip.status}
                      </span>
                    </div>

                    <div className="p-5">
                      <h3 className="font-bold text-slate-800 text-lg mb-1 truncate">{heading}</h3>
                      <p className="text-sky-600 text-xs font-medium mb-3 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 shrink-0" />
                        {destName}
                      </p>
                      <div className="space-y-1.5 text-sm text-slate-600 mb-4">
                        <div className="flex items-center gap-2">
                          <Calendar className="w-4 h-4 text-sky-400" />
                          {formatDate(trip.departureDate)} – {formatDateFull(trip.returnDate)}
                        </div>
                        <div className="flex items-center gap-2">
                          <Users className="w-4 h-4 text-sky-400" />
                          {trip.travelers} traveler{trip.travelers > 1 ? 's' : ''}
                        </div>
                        <div className="flex items-center gap-2 font-semibold text-sky-600">
                          <span className="text-sky-400 font-bold text-base">$</span>
                          Budget: ${Number(trip.budget).toLocaleString()}
                        </div>
                      </div>
                      <div className="flex gap-2">
                        <button
                          onClick={() => navigate(`/trips/${trip._id}`)}
                          className="flex-1 bg-sky-50 hover:bg-sky-100 text-sky-600 font-medium py-2 rounded-xl flex items-center justify-center gap-1 transition-colors text-sm"
                        >
                          <Eye className="w-4 h-4" /> View
                        </button>
                        <button
                          onClick={() => deleteTrip(trip)}
                          disabled={deletingId === trip._id}
                          aria-label={`Delete ${heading}`}
                          className="p-2 bg-red-50 hover:bg-red-100 disabled:opacity-50 text-red-500 rounded-xl transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {/* Pagination */}
            {pagination.pages > 1 && (
              <div className="flex items-center justify-center gap-3 mt-10">
                <button
                  onClick={() => setPage(p => Math.max(1, p - 1))}
                  disabled={page <= 1}
                  className="flex items-center gap-1 px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:border-sky-400 disabled:opacity-40 text-sm font-medium transition-colors"
                >
                  <ChevronLeft className="w-4 h-4" /> Previous
                </button>
                <span className="text-sm text-slate-600 font-medium">
                  Page {page} of {pagination.pages}
                </span>
                <button
                  onClick={() => setPage(p => Math.min(pagination.pages, p + 1))}
                  disabled={page >= pagination.pages}
                  className="flex items-center gap-1 px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:border-sky-400 disabled:opacity-40 text-sm font-medium transition-colors"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
