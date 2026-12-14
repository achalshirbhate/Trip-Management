import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Search, Plane, Train, Bus, Clock, Users, ArrowRight, Loader2 } from 'lucide-react'
import { transportationAPI } from '../../api/index'
import { useAuth } from '../../context/AuthContext'
import { toast } from 'react-toastify'

const TYPE_ICON = { flight: Plane, train: Train, bus: Bus }
const TYPE_COLOR = { flight: 'bg-sky-100 text-sky-700', train: 'bg-green-100 text-green-700', bus: 'bg-orange-100 text-orange-700' }

function duration(dep, arr) {
  const diff = (new Date(arr) - new Date(dep)) / 60000
  const h = Math.floor(diff / 60), m = diff % 60
  return `${h}h ${m}m`
}

export default function TransportationPage() {
  const navigate = useNavigate()
  const { isAuthenticated } = useAuth()

  const [origin, setOrigin] = useState('')
  const [dest, setDest] = useState('')
  const [date, setDate] = useState('')
  const [typeFilter, setTypeFilter] = useState('all')
  const [minPrice, setMinPrice] = useState('')
  const [maxPrice, setMaxPrice] = useState('')
  const [sortBy, setSortBy] = useState('departureTime')
  const [sortOrder, setSortOrder] = useState('asc')

  const [results, setResults] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [travelers, setTravelers] = useState(1)

  async function handleSearch(e) {
    e.preventDefault()
    setLoading(true)
    setError(null)
    try {
      const params = {}
      if (origin) params.origin = origin
      if (dest) params.destination = dest
      if (date) params.departureDate = date
      if (typeFilter && typeFilter !== 'all') params.type = typeFilter
      if (minPrice) params.minPrice = minPrice
      if (maxPrice) params.maxPrice = maxPrice
      if (sortBy) params.sortBy = sortBy
      if (sortOrder) params.sortOrder = sortOrder

      const res = await transportationAPI.search(params)
      // Handle both array response and { data: [...] } shaped response
      const data = Array.isArray(res.data) ? res.data : (res.data.data ?? [])
      setResults(data)
    } catch (err) {
      setError(err.response?.data?.message || err.message || 'Failed to load transportation options. Please try again.')
      setResults([])
    } finally {
      setLoading(false)
    }
  }

  function handleBook(transport) {
    if (!isAuthenticated) { toast.info('Please login to book transportation'); navigate('/login'); return }
    const booking = { type: 'transportation', item: transport, travelers, totalPrice: transport.pricePerPerson * travelers }
    sessionStorage.setItem('pendingBooking', JSON.stringify(booking))
    navigate('/bookings/summary')
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Header */}
      <div className="bg-gradient-to-r from-sky-700 to-sky-900 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <h1 className="text-4xl sm:text-5xl font-bold mb-4">Transportation Booking</h1>
          <p className="text-sky-200 text-lg">Find flights, trains, and buses for your journey.</p>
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
                  className="w-full border border-slate-200 rounded-xl px-3 py-3 outline-none focus:border-sky-400 text-sm"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">To</label>
                <input
                  value={dest}
                  onChange={e => setDest(e.target.value)}
                  placeholder="City or airport"
                  className="w-full border border-slate-200 rounded-xl px-3 py-3 outline-none focus:border-sky-400 text-sm"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Departure Date</label>
                <input
                  type="date"
                  value={date}
                  onChange={e => setDate(e.target.value)}
                  className="w-full border border-slate-200 rounded-xl px-3 py-3 outline-none focus:border-sky-400 text-sm"
                />
              </div>
              <div className="flex items-end">
                <button
                  type="submit"
                  className="w-full bg-sky-500 hover:bg-sky-600 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
                >
                  <Search className="w-4 h-4" /> Search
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
                  <option value="all">All</option>
                  <option value="flight">Flight</option>
                  <option value="train">Train</option>
                  <option value="bus">Bus</option>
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
                  className="w-full border border-slate-200 rounded-xl px-3 py-3 outline-none focus:border-sky-400 text-sm"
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
                  className="w-full border border-slate-200 rounded-xl px-3 py-3 outline-none focus:border-sky-400 text-sm"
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
          <div className="space-y-4">
            {results.map(t => {
              const Icon = TYPE_ICON[t.type] || Plane
              return (
                <div key={t._id} className="bg-white border border-slate-100 rounded-2xl shadow-sm hover:shadow-md transition-shadow p-5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="flex items-center gap-4">
                      <div className={`p-3 rounded-xl ${TYPE_COLOR[t.type] || 'bg-sky-100 text-sky-700'}`}>
                        <Icon className="w-6 h-6" />
                      </div>
                      <div>
                        <div className="flex items-center gap-2 mb-1">
                          <span className={`text-xs font-bold px-2 py-0.5 rounded-full uppercase ${TYPE_COLOR[t.type] || 'bg-sky-100 text-sky-700'}`}>{t.type}</span>
                          <span className="font-bold text-slate-800">{t.carrierName}</span>
                        </div>
                        <div className="flex items-center gap-3 text-sm text-slate-600">
                          <span className="font-semibold">{t.origin}</span>
                          <ArrowRight className="w-4 h-4 text-sky-400" />
                          <span className="font-semibold">{t.destination}</span>
                        </div>
                        <div className="flex items-center gap-4 text-xs text-slate-500 mt-1">
                          <span>{new Date(t.departureTime).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                          <span className="flex items-center gap-1"><Clock className="w-3 h-3" />{duration(t.departureTime, t.arrivalTime)}</span>
                          <span>{new Date(t.arrivalTime).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })}</span>
                        </div>
                      </div>
                    </div>
                    <div className="flex items-center gap-4 sm:flex-col sm:items-end">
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
                          onChange={e => setTravelers(Number(e.target.value))}
                          className="w-14 border border-slate-200 rounded-lg px-2 py-1 text-sm outline-none focus:border-sky-400 text-center"
                        />
                      </div>
                      <button
                        onClick={() => handleBook(t)}
                        className="bg-sky-500 hover:bg-sky-600 text-white font-semibold px-5 py-2 rounded-xl transition-colors whitespace-nowrap"
                      >
                        Book Now
                      </button>
                    </div>
                  </div>
                </div>
              )
            })}
          </div>
        )}
      </div>
    </div>
  )
}
