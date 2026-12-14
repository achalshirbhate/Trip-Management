import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { toast } from 'react-toastify'
import { Plane, MapPin, Calendar, Users, DollarSign, ArrowLeft } from 'lucide-react'
import { mockDestinations } from '../../utils/mockData'

export default function CreateTrip() {
  const navigate = useNavigate()
  const { register, handleSubmit, watch, formState: { errors } } = useForm({ defaultValues: { travelers: 1 } })
  const departure = watch('departureDate')

  function onSubmit(data) {
    // Store mock trip and navigate
    const trip = { ...data, id: Date.now().toString(), status: 'planned', createdAt: new Date().toISOString() }
    const trips = JSON.parse(localStorage.getItem('mockTrips') || '[]')
    trips.push(trip)
    localStorage.setItem('mockTrips', JSON.stringify(trips))
    toast.success('Trip created successfully!')
    navigate('/trips')
  }

  const inp = 'w-full border border-slate-200 rounded-xl px-4 py-3 outline-none focus:border-sky-400 text-slate-800 text-sm'
  const err = 'border-red-400 bg-red-50'

  return (
    <div className="min-h-screen bg-sky-50/50 py-10">
      <div className="max-w-2xl mx-auto px-4">
        <button onClick={() => navigate(-1)} className="flex items-center gap-2 text-slate-500 hover:text-sky-600 mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back
        </button>
        <div className="bg-white rounded-2xl shadow-md border border-sky-100 overflow-hidden">
          <div className="bg-gradient-to-r from-sky-600 to-sky-800 p-8 text-white">
            <Plane className="w-10 h-10 mb-3 opacity-80" />
            <h1 className="text-3xl font-bold mb-1">Plan Your Trip</h1>
            <p className="text-sky-200">Fill in the details to create your travel plan.</p>
          </div>

          <form onSubmit={handleSubmit(onSubmit)} className="p-8 space-y-6">
            {/* Destination */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-1"><MapPin className="w-4 h-4 text-sky-500" /> Destination</label>
              <select {...register('destinationId', { required: 'Please select a destination' })} className={`${inp} ${errors.destinationId ? err : ''}`}>
                <option value="">Select a destination...</option>
                {mockDestinations.map(d => <option key={d.id} value={d.id}>{d.name}</option>)}
              </select>
              {errors.destinationId && <p className="text-red-500 text-xs mt-1">{errors.destinationId.message}</p>}
            </div>

            {/* Dates */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-1"><Calendar className="w-4 h-4 text-sky-500" /> Departure Date</label>
                <input type="date" min={new Date().toISOString().split('T')[0]} {...register('departureDate', { required: 'Departure date required', validate: v => new Date(v) >= new Date(new Date().toDateString()) || 'Date cannot be in the past' })} className={`${inp} ${errors.departureDate ? err : ''}`} />
                {errors.departureDate && <p className="text-red-500 text-xs mt-1">{errors.departureDate.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-1"><Calendar className="w-4 h-4 text-sky-500" /> Return Date</label>
                <input type="date" min={departure || new Date().toISOString().split('T')[0]} {...register('returnDate', { required: 'Return date required', validate: v => !departure || new Date(v) > new Date(departure) || 'Return must be after departure' })} className={`${inp} ${errors.returnDate ? err : ''}`} />
                {errors.returnDate && <p className="text-red-500 text-xs mt-1">{errors.returnDate.message}</p>}
              </div>
            </div>

            {/* Travelers & Budget */}
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-1"><Users className="w-4 h-4 text-sky-500" /> Travelers</label>
                <input type="number" min="1" {...register('travelers', { required: 'Required', min: { value: 1, message: 'At least 1 traveler' } })} className={`${inp} ${errors.travelers ? err : ''}`} />
                {errors.travelers && <p className="text-red-500 text-xs mt-1">{errors.travelers.message}</p>}
              </div>
              <div>
                <label className="block text-sm font-medium text-slate-700 mb-1 flex items-center gap-1"><DollarSign className="w-4 h-4 text-sky-500" /> Budget ($)</label>
                <input type="number" min="0" placeholder="e.g. 3000" {...register('budget', { required: 'Budget required', min: { value: 0, message: 'Budget must be positive' } })} className={`${inp} ${errors.budget ? err : ''}`} />
                {errors.budget && <p className="text-red-500 text-xs mt-1">{errors.budget.message}</p>}
              </div>
            </div>

            <div className="flex gap-3 pt-2">
              <button type="button" onClick={() => navigate(-1)} className="flex-1 border-2 border-slate-200 text-slate-600 font-semibold py-3 rounded-xl hover:bg-slate-50 transition-colors">Cancel</button>
              <button type="submit" className="flex-1 bg-sky-500 hover:bg-sky-600 text-white font-semibold py-3 rounded-xl transition-colors">Create Trip</button>
            </div>
          </form>
        </div>
      </div>
    </div>
  )
}
