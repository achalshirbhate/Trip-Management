import { useState, useEffect, useCallback } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Search, MapPin, SlidersHorizontal, X, Loader2 } from 'lucide-react'
import { destinationsAPI } from '../../api/index'

const ACTIVITIES = ['beach', 'hiking', 'skiing', 'sightseeing', 'museum', 'dining', 'shopping', 'adventure', 'spiritual', 'cultural', 'luxury', 'relaxation', 'surfing', 'diving', 'scenic']

export default function Explore() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()

  const [query, setQuery] = useState(searchParams.get('q') || '')
  const [minCost, setMinCost] = useState('')
  const [maxCost, setMaxCost] = useState('')
  const [activity, setActivity] = useState('')
  const [showFilters, setShowFilters] = useState(false)
  const [destinations, setDestinations] = useState([])
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState(null)
  const [pagination, setPagination] = useState({})

  const fetchDestinations = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const params = {}
      if (query) params.q = query
      if (minCost) params.minCost = minCost
      if (maxCost) params.maxCost = maxCost
      if (activity) params.activity = activity

      const res = await destinationsAPI.getAll(params)
      setDestinations(res.data.data)
      setPagination(res.data.pagination)
    } catch (err) {
      setError('Failed to load destinations. Please try again.')
      setDestinations([])
    } finally {
      setLoading(false)
    }
  }, [query, minCost, maxCost, activity])

  // Debounce on query change
  useEffect(() => {
    const timer = setTimeout(fetchDestinations, 300)
    return () => clearTimeout(timer)
  }, [fetchDestinations])

  function clearFilters() { setQuery(''); setMinCost(''); setMaxCost(''); setActivity('') }

  return (
    <div className="min-h-screen bg-white">
      {/* Page header */}
      <div className="bg-gradient-to-r from-sky-700 to-sky-900 text-white py-16">
        <div className="max-w-7xl mx-auto px-4 text-center">
          <h1 className="text-4xl sm:text-5xl font-bold mb-4">Explore Destinations</h1>
          <p className="text-sky-200 text-lg max-w-xl mx-auto">Discover your next dream destination from our curated collection worldwide.</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 py-10">
        {/* Search bar */}
        <div className="flex flex-col sm:flex-row gap-3 mb-6">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
            <input
              type="text"
              placeholder="Search destinations..."
              value={query}
              onChange={e => setQuery(e.target.value)}
              className="w-full pl-10 pr-4 py-3 border border-slate-200 rounded-xl outline-none focus:border-sky-400 text-slate-800 placeholder-slate-400"
            />
          </div>
          <button onClick={() => setShowFilters(s => !s)} className="flex items-center gap-2 border border-slate-200 hover:border-sky-400 px-4 py-3 rounded-xl text-slate-600 hover:text-sky-600 transition-colors">
            <SlidersHorizontal className="w-5 h-5" /> Filters
          </button>
          {(query || minCost || maxCost || activity) && (
            <button onClick={clearFilters} className="flex items-center gap-2 border border-red-200 text-red-500 hover:bg-red-50 px-4 py-3 rounded-xl transition-colors">
              <X className="w-4 h-4" /> Clear
            </button>
          )}
        </div>

        {/* Filter panel */}
        {showFilters && (
          <div className="bg-sky-50 border border-sky-200 rounded-2xl p-5 mb-6 grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">Min Cost ($)</label>
              <input type="number" value={minCost} onChange={e => setMinCost(e.target.value)} placeholder="e.g. 1000" className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm" />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">Max Cost ($)</label>
              <input type="number" value={maxCost} onChange={e => setMaxCost(e.target.value)} placeholder="e.g. 5000" className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm" />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">Activity Type</label>
              <select value={activity} onChange={e => setActivity(e.target.value)} className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm text-slate-700">
                <option value="">All Activities</option>
                {ACTIVITIES.map(a => <option key={a} value={a}>{a.charAt(0).toUpperCase() + a.slice(1)}</option>)}
              </select>
            </div>
          </div>
        )}

        {/* Results count */}
        {!loading && (
          <p className="text-slate-500 text-sm mb-6">
            {pagination.total ?? destinations.length} destination{(pagination.total ?? destinations.length) !== 1 ? 's' : ''} found
          </p>
        )}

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
            <button onClick={fetchDestinations} className="bg-sky-500 text-white px-6 py-2 rounded-lg hover:bg-sky-600 transition-colors">Retry</button>
          </div>
        )}

        {/* Empty state */}
        {!loading && !error && destinations.length === 0 && (
          <div className="text-center py-24">
            <MapPin className="w-16 h-16 text-sky-200 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-slate-700 mb-2">No destinations found</h3>
            <p className="text-slate-500 mb-6">Try adjusting your search or filters.</p>
            <button onClick={clearFilters} className="bg-sky-500 text-white px-6 py-2 rounded-lg hover:bg-sky-600 transition-colors">Clear Filters</button>
          </div>
        )}

        {/* Grid */}
        {!loading && !error && destinations.length > 0 && (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
            {destinations.map(dest => (
              <button
                key={dest._id}
                onClick={() => navigate(`/destinations/${dest._id}`)}
                className="group bg-white rounded-2xl shadow-md hover:shadow-xl transition-all duration-300 overflow-hidden text-left"
              >
                <div className="relative h-52 overflow-hidden">
                  <img
                    src={dest.images?.[0] || 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=400&q=60'}
                    alt={dest.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 to-transparent" />
                  <div className="absolute top-3 right-3 bg-white/90 backdrop-blur-sm text-sky-700 text-xs font-bold px-2 py-1 rounded-full">
                    ${dest.estimatedCost?.toLocaleString()}
                  </div>
                </div>
                <div className="p-4">
                  <div className="flex items-center gap-1 text-sky-500 text-xs mb-1"><MapPin className="w-3 h-3" />{dest.country}</div>
                  <h3 className="font-bold text-slate-800 mb-2">{dest.name.split(',')[0]}</h3>
                  <p className="text-slate-500 text-xs line-clamp-2 mb-3">{dest.description}</p>
                  <div className="flex flex-wrap gap-1">
                    {dest.activities?.slice(0, 3).map(a => (
                      <span key={a} className="text-xs bg-sky-50 text-sky-700 px-2 py-0.5 rounded-full">{a}</span>
                    ))}
                  </div>
                </div>
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
