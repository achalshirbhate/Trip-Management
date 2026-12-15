import { useState, useEffect, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Search, Plane, Train, Bus, Car, KeyRound, Clock, Users, ArrowRight, Loader2, X, Briefcase, ChevronLeft, ChevronRight, Armchair } from 'lucide-react'
import { transportationAPI, bookingsAPI, tripsAPI } from '../../api/index'
import { useAuth } from '../../context/AuthContext'
import { toast } from 'react-toastify'

const TYPE_ICON = { flight: Plane, train: Train, bus: Bus, cab: Car, rental_car: KeyRound }
const TYPE_LABEL = { flight: 'Flight', train: 'Train', bus: 'Bus', cab: 'Cab', rental_car: 'Rental Car' }
const TYPE_COLOR = {
  flight: 'bg-sky-100 text-sky-700',
  train: 'bg-green-100 text-green-700',
  bus: 'bg-orange-100 text-orange-700',
  cab: 'bg-amber-100 text-amber-700',
  rental_car: 'bg-purple-100 text-purple-700',
}

function duration(dep, arr) {
  const diff = Math.max(0, Math.round((new Date(arr) - new Date(dep)) / 60000))
  const h = Math.floor(diff / 60), m = diff % 60
  return `${h}h ${m}m`
}

export default function TransportationPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { isAuthenticated, user } = useAuth()

  const initialTripId = searchParams.get('tripId') || ''
  const initialDest = searchParams.get('destination') || ''

  const [origin, setOrigin] = useState('')
  const [dest, setDest] = useState(initialDest)
  const [date, setDate] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [sortBy, setSortBy] = useState('departureTime')
  const [sortOrder, setSortOrder] = useState('asc')

  const [results, setResults] = useState(null)
  const [pagination, setPagination] = useState({})
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [travelers, setTravelers] = useState(1)

  // Booking modal state
  const [selectedTransport, setSelectedTransport] = useState(null)
  const [modalTravelers, setModalTravelers] = useState(1)
  const [selectedTripId, setSelectedTripId] = useState(initialTripId)
  const [travelerName, setTravelerName] = useState('')
  const [travelerEmail, setTravelerEmail] = useState('')
  const [travelerPhone, setTravelerPhone] = useState('')
  const [specialRequests, setSpecialRequests] = useState('')
  const [trips, setTrips] = useState([])
  const [bookingLoading, setBookingLoading] = useState(false)
  const [bookingError, setBookingError] = useState(null)

  const runSearch = useCallback(async (overrideParams = null, targetPage = 1) => {
    setLoading(true)
    setError(null)
    try {
      const params = overrideParams ? { ...overrideParams } : {}
      if (!overrideParams) {
        if (origin) params.origin = origin
        if (dest) params.destination = dest
        if (date) params.departureDate = date
        if (typeFilter && typeFilter !== 'all') params.type = typeFilter
        if (minPrice) params.minPrice = minPrice
        if (maxPrice) params.maxPrice = maxPrice
        if (sortBy) params.sortBy = sortBy
        if (sortOrder) params.sortOrder = sortOrder
      }
      params.page = params.page || targetPage
      params.limit = params.limit || 12

      const res = await transportationAPI.search(params)
      const data = Array.isArray(res.data) ? res.data : (res.data.data ?? [])
      setResults(data)
      setPagination(res.data?.pagination || {})
      setPage(res.data?.pagination?.page || params.page || 1)
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load transportation options. Please try again.')
      setResults([])
    } finally {
      setLoading(false)
    }
  }, [origin, dest, date, typeFilter, minPrice, maxPrice, sortBy, sortOrder])

  useEffect(() => {
    const initialParams = { sortBy: 'departureTime', sortOrder: 'asc', page: 1, limit: 12 }
    if (initialDest) initialParams.destination = initialDest
    runSearch(initialParams, 1)
  }, [initialDest]) // eslint-disable-line react-hooks/exhaustive-deps

  useEffect(() => {
    if (!isAuthenticated) {
      setTrips([])
      return
    }
    tripsAPI
      .getAll({ limit: 50 })
      .then((res) => {
        const list = res.data?.data ?? []
        setTrips(Array.isArray(list) ? list.filter((t) => t.status !== 'cancelled') : [])
      })
      .catch(() => setTrips([]))
  }, [isAuthenticated])

  function handleSearch(e) {
    e.preventDefault()
    setPage(1)
    runSearch(null, 1)
  }

  function handlePageChange(nextPage) {
    setPage(nextPage)
    runSearch(null, nextPage)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleResetFilters() {
    setOrigin('')
    setDest(initialDest)
    setDate('')
    setTypeFilter('all')
    setMinPrice('')
    setMaxPrice('')
    setSortBy('departureTime')
    setSortOrder('asc')
    setPage(1)
    const params = { sortBy: 'departureTime', sortOrder: 'asc', page: 1, limit: 12 }
    if (initialDest) params.destination = initialDest
    runSearch(params, 1)
  }

  function openBookingModal(transport) {
    if (!isAuthenticated) {
      toast.info('Please login to book transportation')
      navigate('/login')
      return
    }
    setSelectedTransport(transport)
    setModalTravelers(travelers >= 1 ? travelers : 1)
    setSelectedTripId(initialTripId)
    setTravelerName(user?.fullName || '')
    setTravelerEmail(user?.email || '')
    setTravelerPhone(user?.phone || '')
    setSpecialRequests('')
    setBookingError(null)
  }

  async function submitBooking(e) {
    e.preventDefault()
    setBookingError(null)

    const travelersNum = Number(modalTravelers)
    if (!Number.isInteger(travelersNum) || travelersNum < 1) {
      setBookingError('Travelers must be a positive integer.')
      return
    }

    setBookingLoading(true)
    try {
      const payload = {
        bookingType: 'transportation',
        transportationId: selectedTransport._id,
        travelers: travelersNum,
        ...(selectedTripId ? { tripId: selectedTripId } : {}),
        travelerDetails: {
          fullName: travelerName.trim(),
          email: travelerEmail.trim(),
          phone: travelerPhone.trim(),
          specialRequests: specialRequests.trim(),
        },
      }
      const res = await bookingsAPI.create(payload)
      const created = res.data?.data ?? res.data
      sessionStorage.setItem('pendingBookingId', created._id)
      toast.success('Transportation booking created! Proceed to payment.')
      setSelectedTransport(null)
      navigate(`/bookings/summary?bookingId=${created._id}`, {
        state: { bookingId: created._id },
      })
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to create booking. Please try again.'
      setBookingError(msg)
      toast.error(msg)
    } finally {
      setBookingLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="bg-gradient-to-r from-sky-700 to-sky-900 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <h1 className="text-4xl sm:text-5xl font-bold mb-4">Transportation Booking</h1>
          <p className="text-sky-200 text-lg">Find flights, trains, buses, cabs, and rental cars for your journey.</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-10">
        {/* Search form */}
        <div className="bg-sky-50 rounded-2xl border border-sky-200 p-6 mb-10">
          <form onSubmit={handleSearch} className="space-y-4">
            {/* Row 1: origin / destination / date / search */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">From</label>
                <input
                  value={origin}
                  onChange={e => setOrigin(e.target.value)}
                  placeholder="City or airport"
                  className="w-full border border-slate-200 rounded-xl px-3 py-3 outline-none focus:border-sky-400 text-sm bg-white"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">To</label>
                <input
                  value={dest}
                  onChange={e => setDest(e.target.value)}
                  placeholder="City or airport"
                  className="w-full border border-slate-200 rounded-xl px-3 py-3 outline-none focus:border-sky-400 text-sm bg-white"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Departure Date</label>
                <input
                  type="date"
                  value={date}
                  onChange={e => setDate(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3 py-3 outline-none focus:border-sky-400 text-sm bg-white"
                />
              </div>
              <div className="flex items-end gap-2">
                <button
                  type="submit"
                  className="flex-1 bg-sky-500 hover:bg-sky-600 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
                >
                  <Search className="w-4 h-4" /> Search
                </button>
                <button
                  type="button"
                  onClick={handleResetFilters}
                  className="bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 font-semibold px-4 py-3 rounded-xl transition-colors text-sm"
                >
                  Reset
                </button>
              </div>
            </div>

            {/* Row 2: filters and sort */}
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Type</label>
                <select
                  value={typeFilter}
                  onChange={e => setTypeFilter(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3 py-3 outline-none focus:border-sky-400 text-sm bg-white"
                >
                  <option value="all">All Types</option>
                  <option value="flight">Flight</option>
                  <option value="train">Train</option>
                  <option value="bus">Bus</option>
                  <option value="cab">Cab</option>
                  <option value="rental_car">Rental Car</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Min Price ($)</label>
                <input
                  type="number"
                  min="0"
                  value={minPrice}
                  onChange={e => setMinPrice(e.target.value)}
                  placeholder="0"
                  className="w-full border border-slate-200 rounded-xl px-3 py-3 outline-none focus:border-sky-400 text-sm bg-white"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Max Price ($)</label>
                <input
                  type="number"
                  min="0"
                  value={maxPrice}
                  onChange={e => setMaxPrice(e.target.value)}
                  placeholder="Any"
                  className="w-full border border-slate-200 rounded-xl px-3 py-3 outline-none focus:border-sky-400 text-sm bg-white"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Sort By</label>
                <select
                  value={sortBy}
                  onChange={e => setSortBy(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3 py-3 outline-none focus:border-sky-400 text-sm bg-white"
                >
                  <option value="departureTime">Departure Time</option>
                  <option value="price">Price</option>
                </select>
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Order</label>
                <select
                  value={sortOrder}
                  onChange={e => setSortOrder(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3 py-3 outline-none focus:border-sky-400 text-sm bg-white"
                >
                  <option value="asc">Ascending</option>
                  <option value="desc">Descending</option>
                </select>
              </div>
            </div>
          </form>
        </div>

        {/* Loading */}
        {loading && (
          <div className="flex justify-center py-24">
            <Loader2 className="w-10 h-10 text-sky-400 animate-spin" />
          </div>
        )}

        {/* Error */}
        {error && !loading && (
          <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-6 text-sm text-red-700">
            {error}
          </div>
        )}

        {/* Results */}
        {!loading && !error && results === null && (
          <div className="text-center py-16 text-slate-400">
            <Plane className="w-16 h-16 mx-auto mb-4 text-sky-200" />
            <p className="text-lg">Search above to find available transportation options.</p>
          </div>
        )}

        {!loading && !error && results !== null && results.length === 0 && (
          <div className="text-center py-16">
            <Plane className="w-16 h-16 mx-auto mb-4 text-sky-200" />
            <h3 className="text-xl font-bold text-slate-700 mb-2">No results found</h3>
            <p className="text-slate-500">Try different search criteria.</p>
          </div>
        )}

        {!loading && !error && results !== null && results.length > 0 && (
          <>
            <p className="text-slate-500 text-sm mb-4">
              {pagination.total ?? results.length} transportation option{(pagination.total ?? results.length) !== 1 ? 's' : ''} available
            </p>
            <div className="space-y-4">
              {results.map(t => {
                const Icon = TYPE_ICON[t.type] || Plane
                const isAvailable = t.isAvailable !== false && (t.availableSeats === undefined || t.availableSeats > 0)
                const typeLabel = TYPE_LABEL[t.type] || t.type
                return (
                  <div key={t._id} className="bg-white border border-slate-100 rounded-2xl shadow-sm hover:shadow-md transition-shadow p-5">
                    <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
                      <div className="flex flex-col sm:flex-row sm:items-center gap-4">
                        {t.image ? (
                          <img
                            src={t.image}
                            alt={t.carrierName}
                            className="w-full sm:w-36 h-24 object-cover rounded-xl shrink-0"
                          />
                        ) : (
                          <div className={`p-3 rounded-xl self-start sm:self-center ${TYPE_COLOR[t.type] || 'bg-sky-100 text-sky-700'}`}>
                            <Icon className="w-6 h-6" />
                          </div>
                        )}
                        <div>
                          <div className="flex flex-wrap items-center gap-2 mb-1">
                            <span className={`text-xs font-bold px-2.5 py-0.5 rounded-full uppercase inline-flex items-center gap-1 ${TYPE_COLOR[t.type] || 'bg-sky-100 text-sky-700'}`}>
                              <Icon className="w-3 h-3" />
                              {typeLabel}
                            </span>
                            <span className="font-bold text-slate-800">{t.carrierName}</span>
                            <span className={`text-xs font-medium px-2 py-0.5 rounded-full ${isAvailable ? 'bg-emerald-50 text-emerald-700' : 'bg-red-50 text-red-700'}`}>
                              {isAvailable ? 'Available' : 'Sold Out'}
                            </span>
                          </div>
                          <div className="flex items-center gap-3 text-sm text-slate-600">
                            <span className="font-semibold">{t.origin}</span>
                            <ArrowRight className="w-4 h-4 text-sky-400" />
                            <span className="font-semibold">{t.destination}</span>
                          </div>
                          {t.vehicleClass && (
                            <p className="text-xs text-slate-500 mt-1">{t.vehicleClass}</p>
                          )}
                          <div className="flex items-center gap-4 text-xs text-slate-500 mt-1.5 flex-wrap">
                            <span>{new Date(t.departureTime).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                            <span className="flex items-center gap-1"><Clock className="w-3 h-3 text-sky-500" />{t.duration || duration(t.departureTime, t.arrivalTime)}</span>
                            <span>{new Date(t.arrivalTime).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                            {t.availableSeats !== undefined && (
                              <span className="flex items-center gap-1 text-sky-700 font-medium">
                                <Armchair className="w-3.5 h-3.5" />{t.availableSeats} seats left
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <div className="flex flex-wrap items-center justify-between gap-3 sm:flex-col sm:items-end shrink-0">
                        <div className="text-right">
                          <div className="text-2xl font-bold text-sky-600">${t.pricePerPerson}</div>
                          <div className="text-xs text-slate-500">per person</div>
                        </div>
                        <div className="flex items-center gap-2">
                          <label className="text-xs text-slate-500 flex items-center gap-1"><Users className="w-3 h-3" />Travelers</label>
                          <input
                            type="number"
                            min="1"
                            value={travelers}
                            onChange={e => setTravelers(Math.max(1, Number(e.target.value) || 1))}
                            className="w-14 border border-slate-200 rounded-lg px-2 py-1 text-sm outline-none focus:border-sky-400 text-center"
                          />
                        </div>
                        <button
                          onClick={() => openBookingModal(t)}
                          disabled={!isAvailable}
                          className="bg-sky-500 hover:bg-sky-600 disabled:bg-slate-300 text-white font-semibold px-5 py-2 rounded-xl transition-colors whitespace-nowrap"
                        >
                          {isAvailable ? 'Book Now' : 'Sold Out'}
                        </button>
                      </div>
                    </div>
                  </div>
                )
              })}
            </div>

            {pagination.pages > 1 && (
              <div className="flex items-center justify-center gap-3 mt-10">
                <button
                  onClick={() => handlePageChange(Math.max(1, page - 1))}
                  disabled={page <= 1}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-sky-50 disabled:opacity-40 flex items-center gap-1"
                >
                  <ChevronLeft className="w-4 h-4" /> Previous
                </button>
                <span className="text-sm text-slate-600 font-medium">
                  Page {pagination.page || page} of {pagination.pages}
                </span>
                <button
                  onClick={() => handlePageChange(Math.min(pagination.pages, page + 1))}
                  disabled={page >= pagination.pages}
                  className="px-4 py-2 rounded-xl border border-slate-200 text-sm font-medium text-slate-600 hover:bg-sky-50 disabled:opacity-40 flex items-center gap-1"
                >
                  Next <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </>
        )}
      </div>

      {/* Transportation Booking Modal */}
      {selectedTransport && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-sky-100 shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-xl font-bold text-slate-800">Confirm Transportation Booking</h2>
                <p className="text-sm text-sky-600 font-medium">
                  {selectedTransport.carrierName} • {selectedTransport.origin} → {selectedTransport.destination}
                </p>
              </div>
              <button
                onClick={() => setSelectedTransport(null)}
                aria-label="Close booking dialog"
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {bookingError && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm mb-4">
                {bookingError}
              </div>
            )}

            <form onSubmit={submitBooking} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 flex items-center gap-1 mb-1">
                    <Users className="w-3.5 h-3.5 text-sky-500" /> Travelers
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={modalTravelers}
                    onChange={e => setModalTravelers(Number(e.target.value))}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-sky-400"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 flex items-center gap-1 mb-1">
                    <Briefcase className="w-3.5 h-3.5 text-sky-500" /> Link to Trip (optional)
                  </label>
                  <select
                    value={selectedTripId}
                    onChange={e => setSelectedTripId(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-sky-400 bg-white"
                  >
                    <option value="">No linked trip</option>
                    {trips.map(t => (
                      <option key={t._id} value={t._id}>
                        {t.title || t.destinationId?.name || 'Trip'}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="border-t border-slate-100 pt-3">
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider mb-2">
                  Lead Traveler Details
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={travelerName}
                    onChange={e => setTravelerName(e.target.value)}
                    placeholder="Full name"
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-sky-400"
                  />
                  <input
                    type="email"
                    value={travelerEmail}
                    onChange={e => setTravelerEmail(e.target.value)}
                    placeholder="Email address"
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-sky-400"
                  />
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 mt-3">
                  <input
                    type="tel"
                    value={travelerPhone}
                    onChange={e => setTravelerPhone(e.target.value)}
                    placeholder="Phone (7-15 digits)"
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-sky-400"
                  />
                  <input
                    type="text"
                    value={specialRequests}
                    onChange={e => setSpecialRequests(e.target.value)}
                    placeholder="Special requests (optional)"
                    className="w-full border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-sky-400"
                  />
                </div>
              </div>

              <div className="bg-sky-50 border border-sky-100 rounded-xl p-4 flex items-center justify-between">
                <div className="text-sm text-slate-600">
                  ${selectedTransport.pricePerPerson}/person × {Math.max(1, Number(modalTravelers) || 1)} traveler{modalTravelers !== 1 ? 's' : ''}
                </div>
                <div className="text-xl font-bold text-sky-600">
                  ${(selectedTransport.pricePerPerson * Math.max(1, Number(modalTravelers) || 1)).toLocaleString()}
                </div>
              </div>

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedTransport(null)}
                  disabled={bookingLoading}
                  className="flex-1 border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold py-3 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={bookingLoading}
                  className="flex-1 bg-sky-500 hover:bg-sky-600 disabled:bg-sky-300 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
                >
                  {bookingLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
                  {bookingLoading ? 'Creating Booking...' : 'Continue to Payment'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}
