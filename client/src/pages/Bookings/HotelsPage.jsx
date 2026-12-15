import { useState, useEffect, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Search, MapPin, Star, Loader2, X, Calendar, Users, Briefcase, Phone, Mail, BedDouble, ChevronLeft, ChevronRight } from 'lucide-react'
import { hotelsAPI, bookingsAPI, tripsAPI } from '../../api/index'
import { useAuth } from '../../context/AuthContext'
import { toast } from 'react-toastify'

function getDateOffsetISO(daysAhead) {
  const d = new Date()
  d.setDate(d.getDate() + daysAhead)
  const y = d.getFullYear()
  const m = String(d.getMonth() + 1).padStart(2, '0')
  const day = String(d.getDate()).padStart(2, '0')
  return `${y}-${m}-${day}`
}

function computeNights(checkIn, checkOut) {
  if (!checkIn || !checkOut) return 1
  const inD = new Date(checkIn)
  const outD = new Date(checkOut)
  if (Number.isNaN(inD.getTime()) || Number.isNaN(outD.getTime())) return 1
  const diff = Math.round((outD - inD) / 86400000)
  return diff > 0 ? diff : 0
}

export default function HotelsPage() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const { isAuthenticated, user } = useAuth()

  const initialDestId = searchParams.get('destinationId') || ''
  const initialTripId = searchParams.get('tripId') || ''

  const [destQ, setDestQ] = useState('')
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [guests, setGuests] = useState(1)
  const [minStars, setMinStars] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [sortBy, setSortBy] = useState('')
  const [page, setPage] = useState(1)

  const [hotels, setHotels] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [pagination, setPagination] = useState({})

  // Booking modal state
  const [selectedHotel, setSelectedHotel] = useState(null)
  const [modalCheckIn, setModalCheckIn] = useState('')
  const [modalCheckOut, setModalCheckOut] = useState('')
  const [modalGuests, setModalGuests] = useState(1)
  const [selectedTripId, setSelectedTripId] = useState(initialTripId)
  const [travelerName, setTravelerName] = useState('')
  const [travelerEmail, setTravelerEmail] = useState('')
  const [travelerPhone, setTravelerPhone] = useState('')
  const [specialRequests, setSpecialRequests] = useState('')
  const [trips, setTrips] = useState([])
  const [bookingLoading, setBookingLoading] = useState(false)
  const [bookingError, setBookingError] = useState(null)

  const fetchHotels = useCallback(async (params) => {
    setLoading(true)
    setError(null)
    try {
      const res = await hotelsAPI.search(params)
      setHotels(res.data.data || [])
      setPagination(res.data.pagination || {})
      setPage(res.data.pagination?.page || params?.page || 1)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load hotels. Please try again.')
      setHotels([])
    } finally {
      setLoading(false)
    }
  }, [])

  function buildQueryParams(targetPage = 1) {
    const params = { page: targetPage, limit: 12 }
    if (destQ) params.q = destQ
    if (initialDestId && !destQ) params.destinationId = initialDestId
    if (checkIn) params.checkIn = checkIn
    if (checkOut) params.checkOut = checkOut
    if (guests) params.guests = guests
    if (minStars) params.minStars = minStars
    if (maxPrice) params.maxPrice = maxPrice
    if (sortBy === 'price_asc') {
      params.sortBy = 'price'
      params.sortOrder = 'asc'
    } else if (sortBy === 'price_desc') {
      params.sortBy = 'price'
      params.sortOrder = 'desc'
    } else if (sortBy === 'rating') {
      params.sortBy = 'rating'
      params.sortOrder = 'desc'
    }
    return params
  }

  // Initial load
  useEffect(() => {
    const initialParams = { page: 1, limit: 12 }
    if (initialDestId) initialParams.destinationId = initialDestId
    fetchHotels(initialParams)
  }, [fetchHotels, initialDestId])

  // Load user's trips if authenticated (for optional trip linking)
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
    if (checkIn && checkOut && checkOut <= checkIn) {
      toast.error('Check-out date must be after check-in date')
      return
    }
    setPage(1)
    fetchHotels(buildQueryParams(1))
  }

  function handlePageChange(nextPage) {
    setPage(nextPage)
    fetchHotels(buildQueryParams(nextPage))
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  function handleClearFilters() {
    setDestQ('')
    setCheckIn('')
    setCheckOut('')
    setGuests(1)
    setMinStars('')
    setMaxPrice('')
    setSortBy('')
    setPage(1)
    const params = { page: 1, limit: 12 }
    if (initialDestId) params.destinationId = initialDestId
    fetchHotels(params)
  }

  function nights() {
    const n = computeNights(checkIn, checkOut)
    return n > 0 ? n : 1
  }

  function openBookingModal(hotel) {
    if (!isAuthenticated) {
      toast.info('Please login to book a hotel')
      navigate('/login')
      return
    }
    setSelectedHotel(hotel)
    setModalCheckIn(checkIn || getDateOffsetISO(1))
    setModalCheckOut(checkOut || getDateOffsetISO(3))
    setModalGuests(guests >= 1 ? guests : 1)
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

    const todayISO = getDateOffsetISO(0)
    if (!modalCheckIn || !modalCheckOut) {
      setBookingError('Both check-in and check-out dates are required.')
      return
    }
    if (modalCheckIn < todayISO) {
      setBookingError('Check-in date cannot be in the past.')
      return
    }
    if (modalCheckOut <= modalCheckIn) {
      setBookingError('Check-out date must be after check-in date.')
      return
    }
    const guestsNum = Number(modalGuests)
    if (!Number.isInteger(guestsNum) || guestsNum < 1) {
      setBookingError('Guests must be at least 1.')
      return
    }

    setBookingLoading(true)
    try {
      const payload = {
        bookingType: 'hotel',
        hotelId: selectedHotel._id,
        checkIn: modalCheckIn,
        checkOut: modalCheckOut,
        guests: guestsNum,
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
      toast.success('Hotel booking created! Proceed to payment.')
      setSelectedHotel(null)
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

  const modalNights = computeNights(modalCheckIn, modalCheckOut)
  const modalTotal = selectedHotel && modalNights > 0 ? selectedHotel.pricePerNight * modalNights : 0

  return (
    <div className="min-h-screen bg-white">
      <div className="bg-gradient-to-r from-sky-700 to-sky-900 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <h1 className="text-4xl sm:text-5xl font-bold mb-4">Hotel Booking</h1>
          <p className="text-sky-200 text-lg">Find the perfect stay at your destination.</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-10">
        {/* Search form */}
        <div className="bg-sky-50 rounded-2xl border border-sky-200 p-6 mb-10">
          <form onSubmit={handleSearch} className="space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
              <div className="lg:col-span-2">
                <label className="text-sm font-medium text-slate-700 block mb-1">Hotel / Destination / City</label>
                <input
                  value={destQ}
                  onChange={e => setDestQ(e.target.value)}
                  placeholder="Pune, Goa, Taj, Palace..."
                  className="w-full border border-slate-200 rounded-xl px-3 py-3 outline-none focus:border-sky-400 text-sm bg-white"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Check-in</label>
                <input
                  type="date"
                  min={getDateOffsetISO(0)}
                  value={checkIn}
                  onChange={e => setCheckIn(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3 py-3 outline-none focus:border-sky-400 text-sm bg-white"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Check-out</label>
                <input
                  type="date"
                  min={checkIn || getDateOffsetISO(1)}
                  value={checkOut}
                  onChange={e => setCheckOut(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3 py-3 outline-none focus:border-sky-400 text-sm bg-white"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Guests</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={guests}
                  onChange={e => setGuests(Math.max(1, Number(e.target.value) || 1))}
                  className="w-full border border-slate-200 rounded-xl px-3 py-3 outline-none focus:border-sky-400 text-sm bg-white"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Min Stars</label>
                <select
                  value={minStars}
                  onChange={e => setMinStars(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3 py-3 outline-none focus:border-sky-400 text-sm bg-white"
                >
                  <option value="">Any</option>
                  {[3, 4, 5].map(s => (
                    <option key={s} value={s}>{s}★+</option>
                  ))}
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 items-end">
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Max Price / Night ($)</label>
                <input
                  type="number"
                  min="0"
                  value={maxPrice}
                  onChange={e => setMaxPrice(e.target.value)}
                  placeholder="Any budget"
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
                  <option value="">Featured</option>
                  <option value="price_asc">Price: Low to High</option>
                  <option value="price_desc">Price: High to Low</option>
                  <option value="rating">Top Star Rating</option>
                </select>
              </div>
              <div>
                <button
                  type="submit"
                  className="w-full bg-sky-500 hover:bg-sky-600 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
                >
                  <Search className="w-4 h-4" /> Search Hotels
                </button>
              </div>
              <div>
                <button
                  type="button"
                  onClick={handleClearFilters}
                  className="w-full bg-white hover:bg-slate-50 text-slate-600 border border-slate-200 font-semibold py-3 rounded-xl transition-colors"
                >
                  Reset Filters
                </button>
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
          <div className="text-center py-16">
            <p className="text-red-500 mb-4">{error}</p>
            <button
              onClick={() => fetchHotels(initialDestId ? { destinationId: initialDestId } : {})}
              className="bg-sky-500 text-white px-6 py-2 rounded-lg hover:bg-sky-600 transition-colors"
            >
              Retry
            </button>
          </div>
        )}

        {!loading && !error && (
          <>
            <p className="text-slate-500 text-sm mb-6">
              {pagination.total ?? hotels.length} hotel{(pagination.total ?? hotels.length) !== 1 ? 's' : ''} available
            </p>

            {hotels.length === 0 ? (
              <div className="text-center py-16">
                <MapPin className="w-16 h-16 mx-auto mb-4 text-sky-200" />
                <h3 className="text-xl font-bold text-slate-700 mb-2">No hotels found</h3>
                <p className="text-slate-500">Try a different search term or clear your filters.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {hotels.map(hotel => {
                  const n = nights()
                  const destName = typeof hotel.destinationId === 'object'
                    ? hotel.destinationId?.name
                    : ''
                  const isAvailable = hotel.isAvailable !== false && (hotel.availableRooms === undefined || hotel.availableRooms > 0)
                  const facilities = hotel.facilities || []
                  return (
                    <div key={hotel._id} className="bg-white border border-slate-100 rounded-2xl shadow-md hover:shadow-xl transition-shadow overflow-hidden group flex flex-col">
                      <div className="relative h-52 overflow-hidden">
                        <img
                          src={hotel.images?.[0] || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=800&q=80'}
                          alt={hotel.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute top-3 left-3">
                          <span className={`text-xs font-semibold px-2.5 py-1 rounded-full ${isAvailable ? 'bg-emerald-500/90 text-white' : 'bg-red-500/90 text-white'}`}>
                            {isAvailable ? 'Available' : 'Sold Out'}
                          </span>
                        </div>
                        <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm px-2.5 py-1 rounded-full flex items-center gap-1">
                          <Star className="w-3.5 h-3.5 text-amber-400 fill-amber-400" />
                          <span className="text-xs font-bold text-slate-700">{hotel.starRating}.0</span>
                        </div>
                      </div>
                      <div className="p-5 flex-1 flex flex-col">
                        {(hotel.location || destName) && (
                          <div className="flex items-center gap-1 text-sky-600 text-xs font-medium mb-1">
                            <MapPin className="w-3.5 h-3.5 shrink-0" />
                            <span className="truncate">{hotel.location || destName}{hotel.location && destName ? ` • ${destName}` : ''}</span>
                          </div>
                        )}
                        <h3 className="font-bold text-slate-800 text-lg mb-1.5">{hotel.name}</h3>
                        {hotel.description && (
                          <p className="text-xs text-slate-500 line-clamp-2 mb-3">{hotel.description}</p>
                        )}
                        {hotel.address && (
                          <p className="text-xs text-slate-400 mb-3 line-clamp-1">{hotel.address}</p>
                        )}
                        <div className="flex flex-wrap gap-1 mb-3">
                          {facilities.slice(0, 5).map(f => (
                            <span key={f} className="text-xs bg-sky-50 text-sky-700 px-2 py-0.5 rounded-full">{f}</span>
                          ))}
                          {facilities.length > 5 && (
                            <span className="text-xs bg-slate-100 text-slate-500 px-2 py-0.5 rounded-full">+{facilities.length - 5}</span>
                          )}
                        </div>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-500 mb-4">
                          {hotel.availableRooms !== undefined && (
                            <span className="flex items-center gap-1">
                              <BedDouble className="w-3.5 h-3.5 text-sky-500" />
                              {hotel.availableRooms} rooms left
                            </span>
                          )}
                          {hotel.contactDetails?.phone && (
                            <span className="flex items-center gap-1 truncate">
                              <Phone className="w-3 h-3 text-sky-500" />
                              {hotel.contactDetails.phone}
                            </span>
                          )}
                          {hotel.contactDetails?.email && (
                            <span className="flex items-center gap-1 truncate max-w-full">
                              <Mail className="w-3 h-3 text-sky-500 shrink-0" />
                              <span className="truncate">{hotel.contactDetails.email}</span>
                            </span>
                          )}
                        </div>
                        <div className="mt-auto flex items-center justify-between pt-3 border-t border-slate-100">
                          <div>
                            <div className="text-2xl font-bold text-sky-600">
                              ${hotel.pricePerNight}
                              <span className="text-slate-400 text-sm font-normal">/night</span>
                            </div>
                            {checkIn && checkOut && checkOut > checkIn && (
                              <div className="text-xs text-slate-500">
                                Total: ${(hotel.pricePerNight * n).toLocaleString()} for {n} night{n > 1 ? 's' : ''}
                              </div>
                            )}
                          </div>
                          <button
                            onClick={() => openBookingModal(hotel)}
                            disabled={!isAvailable}
                            className="bg-sky-500 hover:bg-sky-600 disabled:bg-slate-300 text-white font-semibold px-5 py-2 rounded-xl transition-colors"
                          >
                            {isAvailable ? 'Book' : 'Unavailable'}
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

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

      {/* Hotel Booking Modal */}
      {selectedHotel && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-sky-100 shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-xl font-bold text-slate-800">Confirm Hotel Booking</h2>
                <p className="text-sm text-sky-600 font-medium">{selectedHotel.name}</p>
              </div>
              <button
                onClick={() => setSelectedHotel(null)}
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
                    <Calendar className="w-3.5 h-3.5 text-sky-500" /> Check-in
                  </label>
                  <input
                    type="date"
                    required
                    min={getDateOffsetISO(0)}
                    value={modalCheckIn}
                    onChange={e => setModalCheckIn(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-sky-400"
                  />
                </div>
                <div>
                  <label className="text-xs font-semibold text-slate-600 flex items-center gap-1 mb-1">
                    <Calendar className="w-3.5 h-3.5 text-sky-500" /> Check-out
                  </label>
                  <input
                    type="date"
                    required
                    min={modalCheckIn || getDateOffsetISO(1)}
                    value={modalCheckOut}
                    onChange={e => setModalCheckOut(e.target.value)}
                    className="w-full border border-slate-200 rounded-xl px-3 py-2.5 text-sm outline-none focus:border-sky-400"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="text-xs font-semibold text-slate-600 flex items-center gap-1 mb-1">
                    <Users className="w-3.5 h-3.5 text-sky-500" /> Guests
                  </label>
                  <input
                    type="number"
                    min="1"
                    step="1"
                    required
                    value={modalGuests}
                    onChange={e => setModalGuests(Number(e.target.value))}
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
                  Guest Contact Details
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
                  ${selectedHotel.pricePerNight}/night × {modalNights > 0 ? modalNights : 0} night{modalNights !== 1 ? 's' : ''}
                </div>
                <div className="text-xl font-bold text-sky-600">
                  ${modalTotal.toLocaleString()}
                </div>
              </div>

              <div className="flex gap-3 pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedHotel(null)}
                  disabled={bookingLoading}
                  className="flex-1 border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold py-3 rounded-xl transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={bookingLoading || modalNights <= 0}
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
