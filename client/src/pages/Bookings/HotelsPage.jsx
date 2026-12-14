import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, MapPin, Star, Loader2 } from 'lucide-react'
import { hotelsAPI } from '../../api/index'
import { useAuth } from '../../context/AuthContext'
import { toast } from 'react-toastify'

export default function HotelsPage() {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()

  const [destQ, setDestQ] = useState('')
  const [checkIn, setCheckIn] = useState('')
  const [checkOut, setCheckOut] = useState('')
  const [guests, setGuests] = useState(1)
  const [minStars, setMinStars] = useState('')
  const [maxPrice, setMaxPrice] = useState('')

  const [hotels, setHotels] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [pagination, setPagination] = useState({})
  const [searched, setSearched] = useState(false)

  // Initial load
  useEffect(() => {
    fetchHotels({})
  }, [])

  async function fetchHotels(params) {
    setLoading(true)
    setError(null)
    try {
      const res = await hotelsAPI.search(params)
      setHotels(res.data.data)
      setPagination(res.data.pagination)
    } catch (err) {
      setError('Failed to load hotels. Please try again.')
      setHotels([])
    } finally {
      setLoading(false)
    }
  }

  function handleSearch(e) {
    e.preventDefault()
    setSearched(true)
    const params = {}
    if (destQ) params.q = destQ
    if (minStars) params.minStars = minStars
    if (maxPrice) params.maxPrice = maxPrice
    fetchHotels(params)
  }

  function nights() {
    if (!checkIn || !checkOut) return 1
    const diff = (new Date(checkOut) - new Date(checkIn)) / 86400000
    return diff > 0 ? diff : 1
  }

  function handleBook(hotel) {
    if (!isAuthenticated) { toast.info('Please login to book a hotel'); navigate('/login'); return }
    const n = nights()
    const booking = { type: 'hotel', item: hotel, checkIn, checkOut, guests, nights: n, totalPrice: hotel.pricePerNight * n }
    sessionStorage.setItem('pendingBooking', JSON.stringify(booking))
    navigate('/bookings/summary')
  }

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
          <form onSubmit={handleSearch} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-4">
            <div className="lg:col-span-2">
              <label className="text-sm font-medium text-slate-700 block mb-1">Hotel / Destination</label>
              <input value={destQ} onChange={e => setDestQ(e.target.value)} placeholder="Name or destination..." className="w-full border border-slate-200 rounded-xl px-3 py-3 outline-none focus:border-sky-400 text-sm" />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">Check-in</label>
              <input type="date" value={checkIn} onChange={e => setCheckIn(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-3 outline-none focus:border-sky-400 text-sm" />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">Check-out</label>
              <input type="date" value={checkOut} onChange={e => setCheckOut(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-3 outline-none focus:border-sky-400 text-sm" />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">Min Stars</label>
              <select value={minStars} onChange={e => setMinStars(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-3 outline-none focus:border-sky-400 text-sm">
                <option value="">Any</option>
                {[1,2,3,4,5].map(s => <option key={s} value={s}>{s}★+</option>)}
              </select>
            </div>
            <div className="flex items-end">
              <button type="submit" className="w-full bg-sky-500 hover:bg-sky-600 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2">
                <Search className="w-4 h-4" /> Search
              </button>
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
            <button onClick={() => fetchHotels({})} className="bg-sky-500 text-white px-6 py-2 rounded-lg hover:bg-sky-600 transition-colors">Retry</button>
          </div>
        )}

        {!loading && !error && (
          <>
            <p className="text-slate-500 text-sm mb-6">{pagination.total ?? hotels.length} hotel{(pagination.total ?? hotels.length) !== 1 ? 's' : ''} available</p>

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
                  return (
                    <div key={hotel._id} className="bg-white border border-slate-100 rounded-2xl shadow-md hover:shadow-xl transition-shadow overflow-hidden group">
                      <div className="relative h-52 overflow-hidden">
                        <img
                          src={hotel.images?.[0] || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=400&q=60'}
                          alt={hotel.name}
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                        />
                        <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm px-2 py-1 rounded-full flex items-center gap-1">
                          <Star className="w-3 h-3 text-amber-400 fill-amber-400" />
                          <span className="text-xs font-bold text-slate-700">{hotel.starRating}.0</span>
                        </div>
                      </div>
                      <div className="p-5">
                        {destName && <div className="flex items-center gap-1 text-sky-500 text-xs mb-1"><MapPin className="w-3 h-3" />{destName}</div>}
                        <h3 className="font-bold text-slate-800 text-lg mb-3">{hotel.name}</h3>
                        <div className="flex flex-wrap gap-1 mb-4">
                          {hotel.facilities?.map(f => (
                            <span key={f} className="text-xs bg-sky-50 text-sky-700 px-2 py-1 rounded-full">{f}</span>
                          ))}
                        </div>
                        <div className="flex items-center justify-between">
                          <div>
                            <div className="text-2xl font-bold text-sky-600">${hotel.pricePerNight}<span className="text-slate-400 text-sm font-normal">/night</span></div>
                            {checkIn && checkOut && <div className="text-xs text-slate-500">Total: ${(hotel.pricePerNight * n).toLocaleString()} for {n} night{n > 1 ? 's' : ''}</div>}
                          </div>
                          <button onClick={() => handleBook(hotel)} className="bg-sky-500 hover:bg-sky-600 text-white font-semibold px-5 py-2 rounded-xl transition-colors">
                            Book
                          </button>
                        </div>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
