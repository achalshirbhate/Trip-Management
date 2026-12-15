import { useState, useEffect } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { MapPin, DollarSign, Star, Compass, Activity, ArrowLeft, Bookmark, Plane, Loader2, AlertCircle } from 'lucide-react'
import { destinationsAPI, hotelsAPI, userAPI } from '../../api/index'
import { useAuth } from '../../context/AuthContext'
import { toast } from 'react-toastify'

export default function DestinationDetail() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isAuthenticated, user, updateUser } = useAuth()

  const [dest, setDest] = useState(null)
  const [hotels, setHotels] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [savingDest, setSavingDest] = useState(false)

  useEffect(() => {
    async function fetchData() {
      setLoading(true)
      setError(null)
      try {
        const [destRes, hotelsRes] = await Promise.all([
          destinationsAPI.getById(id),
          hotelsAPI.getByDestination(id).catch(() => ({ data: { data: [] } })),
        ])
        setDest(destRes.data.data)
        setHotels(hotelsRes.data.data || [])
      } catch (err) {
        setError('Destination not found or could not be loaded.')
      } finally {
        setLoading(false)
      }
    }
    fetchData()
  }, [id])

  const isSaved = Boolean(
    dest && user?.savedDestinations?.some((d) => (typeof d === 'object' ? d._id : d) === dest._id)
  )

  async function handleSave() {
    if (!isAuthenticated) { toast.info('Please login to save destinations'); navigate('/login'); return }
    setSavingDest(true)
    try {
      if (isSaved) {
        const res = await userAPI.removeSavedDestination(dest._id)
        if (res.data?.user) updateUser(res.data.user)
        toast.success(`${dest.name} removed from saved destinations`)
      } else {
        const res = await userAPI.saveDestination(dest._id)
        if (res.data?.user) updateUser(res.data.user)
        toast.success(`${dest.name} saved to your destinations!`)
      }
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update saved destinations')
    } finally {
      setSavingDest(false)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-sky-400 animate-spin" />
      </div>
    )
  }

  if (error || !dest) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="text-center">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
          <h2 className="text-2xl font-bold text-slate-700 mb-3">{error || 'Destination not found'}</h2>
          <button onClick={() => navigate('/explore')} className="text-sky-600 hover:text-sky-700 font-medium flex items-center gap-2 mx-auto">
            <ArrowLeft className="w-4 h-4" /> Back to Explore
          </button>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-white">
      {/* Hero image */}
      <div className="relative h-96 overflow-hidden">
        <img
          src={dest.images?.[0] || 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=1200&q=80'}
          alt={dest.name}
          className="w-full h-full object-cover"
        />
        <div className="absolute inset-0 bg-gradient-to-t from-slate-900/70 via-slate-900/20 to-transparent" />
        <div className="absolute top-6 left-6">
          <button onClick={() => navigate(-1)} className="flex items-center gap-2 bg-white/20 backdrop-blur-sm border border-white/30 text-white px-4 py-2 rounded-xl hover:bg-white/30 transition-colors">
            <ArrowLeft className="w-4 h-4" /> Back
          </button>
        </div>
        <div className="absolute bottom-6 left-4 right-4 sm:left-6 sm:right-6 text-white">
          <div className="flex items-center gap-2 text-sky-300 text-sm mb-2"><MapPin className="w-4 h-4" />{dest.country}</div>
          <h1 className="text-3xl sm:text-5xl font-bold mb-3">{dest.name}</h1>
          <div className="flex flex-wrap items-center gap-2 sm:gap-4">
            <span className="bg-sky-500/80 backdrop-blur-sm px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1">
              <DollarSign className="w-4 h-4" /> Est. ${dest.estimatedCost?.toLocaleString()}
            </span>
            <button
              onClick={handleSave}
              disabled={savingDest}
              className={`backdrop-blur-sm border px-3 py-1 rounded-full text-sm font-medium flex items-center gap-1 transition-colors ${
                isSaved
                  ? 'bg-sky-500 border-sky-400 text-white hover:bg-sky-600'
                  : 'bg-white/20 border-white/30 hover:bg-white/30 text-white'
              }`}
            >
              <Bookmark className={`w-4 h-4 ${isSaved ? 'fill-white' : ''}`} /> {isSaved ? 'Saved' : 'Save'}
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-10">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          {/* Main content */}
          <div className="lg:col-span-2 space-y-8">
            <div>
              <h2 className="text-2xl font-bold text-slate-800 mb-3">About {dest.name}</h2>
              <p className="text-slate-600 leading-relaxed text-lg">{dest.description}</p>
            </div>

            {/* Attractions */}
            {dest.attractions?.length > 0 && (
              <div>
                <h3 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2"><Compass className="w-5 h-5 text-sky-500" /> Top Attractions</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {dest.attractions.map((a, i) => (
                    <div key={i} className="flex items-center gap-3 bg-sky-50 rounded-xl p-3">
                      <div className="w-8 h-8 bg-sky-100 rounded-full flex items-center justify-center text-sky-600 text-sm font-bold">{i + 1}</div>
                      <span className="text-slate-700 font-medium">{a}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Activities */}
            {dest.activities?.length > 0 && (
              <div>
                <h3 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2"><Activity className="w-5 h-5 text-sky-500" /> Activities</h3>
                <div className="flex flex-wrap gap-2">
                  {dest.activities.map(a => (
                    <span key={a} className="bg-sky-100 text-sky-700 font-medium px-4 py-2 rounded-full text-sm capitalize">{a}</span>
                  ))}
                </div>
              </div>
            )}

            {/* Hotels in this destination */}
            {hotels.length > 0 && (
              <div>
                <h3 className="text-xl font-bold text-slate-800 mb-4 flex items-center gap-2"><Star className="w-5 h-5 text-sky-500" /> Hotels Here</h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {hotels.map(h => (
                    <div key={h._id} className="bg-white border border-slate-100 rounded-2xl shadow-sm hover:shadow-md transition-shadow overflow-hidden">
                      <img
                        src={h.images?.[0] || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=400&q=60'}
                        alt={h.name}
                        className="w-full h-36 object-cover"
                      />
                      <div className="p-4">
                        <div className="flex justify-between items-start mb-1">
                          <h4 className="font-bold text-slate-800 text-sm">{h.name}</h4>
                          <span className="text-amber-400 text-xs">{'★'.repeat(h.starRating)}</span>
                        </div>
                        <p className="text-sky-600 font-bold">${h.pricePerNight}<span className="text-slate-400 text-xs font-normal">/night</span></p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>

          {/* Sidebar */}
          <div className="space-y-5">
            <div className="bg-sky-50 border border-sky-200 rounded-2xl p-6">
              <h3 className="font-bold text-slate-800 mb-4">Plan Your Trip</h3>
              <div className="space-y-3 mb-5">
                <div className="flex justify-between text-sm"><span className="text-slate-500">Estimated Cost</span><span className="font-bold text-sky-600">${dest.estimatedCost?.toLocaleString()}</span></div>
                <div className="flex justify-between text-sm"><span className="text-slate-500">Attractions</span><span className="font-semibold text-slate-700">{dest.attractions?.length ?? 0} spots</span></div>
                <div className="flex justify-between text-sm"><span className="text-slate-500">Hotels Available</span><span className="font-semibold text-slate-700">{hotels.length}</span></div>
              </div>
              <button onClick={() => navigate('/trips/new')} className="w-full bg-sky-500 hover:bg-sky-600 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2">
                <Plane className="w-4 h-4" /> Plan a Trip Here
              </button>
              <button onClick={() => navigate('/hotels')} className="w-full mt-2 border-2 border-sky-500 text-sky-600 hover:bg-sky-50 font-semibold py-3 rounded-xl transition-colors">
                Browse Hotels
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
