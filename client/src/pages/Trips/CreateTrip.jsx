import { useState, useEffect } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { toast } from 'react-toastify'
import { Plane, MapPin, Calendar, Users, DollarSign, ArrowLeft, Tag } from 'lucide-react'
import { tripsAPI, destinationsAPI } from '../../api/index'

function getTodayLocalISO() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export default function CreateTrip() {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const preselectedDestId = searchParams.get('destinationId') || ''

  const { register, handleSubmit, watch, setValue, formState: { errors } } = useForm({
    defaultValues: { travelers: 1, destinationId: preselectedDestId },
  })
  const departure = watch('departureDate')
  const todayISO = getTodayLocalISO()

  const [destinations, setDestinations] = useState([])
  const [destLoading, setDestLoading] = useState(true)
  const [destError, setDestError] = useState(null)
  const [submitting, setSubmitting] = useState(false)
  const [submitError, setSubmitError] = useState(null)

  useEffect(() => {
    async function fetchDestinations() {
      setDestLoading(true)
      setDestError(null)
      try {
        const res = await destinationsAPI.getAll({ limit: 100 })
        const data = res.data?.data ?? res.data ?? []
        const list = Array.isArray(data) ? data : []
        setDestinations(list)
        if (preselectedDestId && list.some(d => d._id === preselectedDestId)) {
          setValue('destinationId', preselectedDestId)
        }
      } catch (err) {
        setDestError(err.response?.data?.message || 'Could not load destinations. Please refresh.')
      } finally {
        setDestLoading(false)
      }
    }
    fetchDestinations()
  }, [preselectedDestId, setValue])

  async function onSubmit(data) {
    setSubmitting(true)
    setSubmitError(null)
    try {
      const payload = {
        destinationId: data.destinationId,
        departureDate: data.departureDate,
        returnDate: data.returnDate,
        travelers: Number(data.travelers),
        budget: Number(data.budget),
        title: data.title?.trim() || undefined,
      }
      const res = await tripsAPI.create(payload)
      const newTrip = res.data?.data ?? res.data
      toast.success('Trip created successfully!')
      navigate(`/trips/${newTrip._id}`)
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to create trip. Please try again.'
      setSubmitError(msg)
      toast.error(msg)
    } finally {
      setSubmitting(false)
    }
  }

  const inp = 'w-full border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-sky-400 text-slate-800 text-sm'
  const errCls = 'border-red-400 bg-red-50'

  return (
    <div className="min-h-screen bg-sky-50/50 py-10">
      <div className="max-w-2xl mx-auto px-4">
        <button
          onClick={() => navigate(-1)}
          className="flex items-center gap-2 text-slate-500 hover:text-sky-600 mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back
        </button>

        <div className="bg-white rounded-2xl shadow-md border border-sky-100 overflow-hidden">
          <div className="bg-gradient-to-r from-sky-600 to-sky-800 p-5 sm:p-8 text-white">
            <Plane className="w-10 h-10 mb-3 opacity-80" />
            <h1 className="text-3xl font-bold mb-1">Plan Your Trip</h1>
            <p className="text-sky-200">Fill in the details to create your travel plan.</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="p-5 sm:p-8 space-y-6">
            {/* API error */}
            {(submitError || destError) && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm">
                {submitError || destError}
              </div>
            )}

            {/* Title (optional) */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-1">
                <Tag className="w-4 h-4 text-sky-500" /> Trip Title <span className="text-slate-400 font-normal">(optional)</span>
              </label>
              <input
                type="text"
                placeholder="e.g. Summer Vacation 2026"
                {...register('title')}
                className={inp}
              />
            </div>

            {/* Destination */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-1">
                <MapPin className="w-4 h-4 text-sky-500" /> Destination
              </label>
              <select
                {...register('destinationId', { required: 'Please select a destination' })}
                className={`${inp} ${errors.destinationId ? errCls : ''}`}
                disabled={destLoading}
              >
                <option value="">
                  {destLoading ? 'Loading destinations…' : 'Select a destination...'}
                </option>
                {destinations.map(d => (
                  <option key={d._id} value={d._id}>
                    {d.name}{d.country && !d.name.includes(d.country) ? `, ${d.country}` : ''}
                  </option>
                ))}
              </select>
              {errors.destinationId && (
                <p className="text-red-500 text-xs mt-1">{errors.destinationId.message}</p>
              )}
            </div>

            {/* Dates */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-1">
                  <Calendar className="w-4 h-4 text-sky-500" /> Departure Date
                </label>
                <input
                  type="date"
                  min={todayISO}
                  {...register('departureDate', {
                    required: 'Departure date required',
                    validate: v => v >= todayISO || 'Date cannot be in the past',
                  })}
                  className={`${inp} ${errors.departureDate ? errCls : ''}`}
                />
                {errors.departureDate && (
                  <p className="text-red-500 text-xs mt-1">{errors.departureDate.message}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-1">
                  <Calendar className="w-4 h-4 text-sky-500" /> Return Date
                </label>
                <input
                  type="date"
                  min={departure || todayISO}
                  {...register('returnDate', {
                    required: 'Return date required',
                    validate: v =>
                      !departure ||
                      v > departure ||
                      'Return must be after departure',
                  })}
                  className={`${inp} ${errors.returnDate ? errCls : ''}`}
                />
                {errors.returnDate && (
                  <p className="text-red-500 text-xs mt-1">{errors.returnDate.message}</p>
                )}
              </div>
            </div>

            {/* Travelers & Budget */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-1">
                  <Users className="w-4 h-4 text-sky-500" /> Travelers
                </label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  {...register('travelers', {
                    required: 'Required',
                    valueAsNumber: true,
                    validate: v => (Number.isInteger(v) && v >= 1) || 'Must be at least 1 traveler',
                  })}
                  className={`${inp} ${errors.travelers ? errCls : ''}`}
                />
                {errors.travelers && (
                  <p className="text-red-500 text-xs mt-1">{errors.travelers.message}</p>
                )}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-1">
                  <DollarSign className="w-4 h-4 text-sky-500" /> Budget ($)
                </label>
                <input
                  type="number"
                  min="0"
                  step="any"
                  placeholder="e.g. 3000"
                  {...register('budget', {
                    required: 'Budget required',
                    valueAsNumber: true,
                    validate: v => (Number.isFinite(v) && v >= 0) || 'Budget must be 0 or greater',
                  })}
                  className={`${inp} ${errors.budget ? errCls : ''}`}
                />
                {errors.budget && (
                  <p className="text-red-500 text-xs mt-1">{errors.budget.message}</p>
                )}
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => navigate(-1)}
                className="flex-1 border-2 border-slate-200 text-slate-600 font-semibold py-3 rounded-xl hover:bg-slate-50 transition-colors"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting || destLoading}
                className="flex-1 bg-sky-500 hover:bg-sky-600 disabled:opacity-60 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
              >
                {submitting ? (
                  <>
                    <span className="w-4 h-4 border-2 border-white/40 border-t-white rounded-full animate-spin" />
                    Creating…
                  </>
                ) : (
                  'Create Trip'
                )}
              </button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
