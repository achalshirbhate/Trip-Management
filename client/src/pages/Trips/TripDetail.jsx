import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ArrowLeft,
  MapPin,
  Calendar,
  Users,
  DollarSign,
  Edit3,
  Save,
  X,
  Map,
  Trash2,
  Plane,
  Hotel,
  CreditCard,
  XCircle,
  AlertCircle,
} from 'lucide-react'
import { tripsAPI, destinationsAPI, bookingsAPI } from '../../api/index'
import { aggregateBookingCosts, computeBudgetStatus } from '../../utils/budgetCalculator'
import { toast } from 'react-toastify'

const STATUS_BADGE = {
  planning: 'bg-sky-100 text-sky-700',
  upcoming: 'bg-green-100 text-green-700',
  completed: 'bg-emerald-100 text-emerald-700',
  cancelled: 'bg-red-100 text-red-700',
}

function toDateInput(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return ''
  return d.toISOString().split('T')[0]
}

function getTodayLocalISO() {
  const now = new Date()
  const y = now.getFullYear()
  const m = String(now.getMonth() + 1).padStart(2, '0')
  const d = String(now.getDate()).padStart(2, '0')
  return `${y}-${m}-${d}`
}

export default function TripDetail() {
  const { id } = useParams()
  const navigate = useNavigate()

  const [trip, setTrip] = useState(null)
  const [destinations, setDestinations] = useState([])
  const [bookings, setBookings] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [editing, setEditing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [editError, setEditError] = useState(null)
  const [form, setForm] = useState({
    title: '',
    destinationId: '',
    departureDate: '',
    returnDate: '',
    travelers: 1,
    budget: 0,
    status: 'planning',
  })

  const populateForm = useCallback((t) => {
    const destId = typeof t.destinationId === 'object' ? t.destinationId?._id : t.destinationId
    setForm({
      title: t.title || '',
      destinationId: destId || '',
      departureDate: toDateInput(t.departureDate),
      returnDate: toDateInput(t.returnDate),
      travelers: t.travelers ?? 1,
      budget: t.budget ?? 0,
      status: t.status || 'planning',
    })
  }, [])

  const fetchTrip = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const [tripRes, destsRes, bookingsRes] = await Promise.all([
        tripsAPI.getById(id),
        destinationsAPI.getAll({ limit: 100 }).catch(() => ({ data: { data: [] } })),
        bookingsAPI.getAll({ tripId: id, limit: 100 }).catch(() => ({ data: { data: [] } })),
      ])
      const tripData = tripRes.data?.data ?? tripRes.data
      setTrip(tripData)
      populateForm(tripData)
      const destList = destsRes.data?.data ?? []
      setDestinations(Array.isArray(destList) ? destList : [])
      const bkList = bookingsRes.data?.data ?? []
      setBookings(Array.isArray(bkList) ? bkList : [])
    } catch (err) {
      const status = err.response?.status
      if (status === 400) {
        setError('Invalid trip ID format.')
      } else if (status === 404) {
        setError('Trip not found or you do not have permission to view it.')
      } else {
        setError(err.response?.data?.message || 'Failed to load trip details.')
      }
      setTrip(null)
    } finally {
      setLoading(false)
    }
  }, [id, populateForm])

  useEffect(() => {
    fetchTrip()
  }, [fetchTrip])

  function startEdit() {
    if (trip) populateForm(trip)
    setEditError(null)
    setEditing(true)
  }

  function cancelEdit() {
    if (trip) populateForm(trip)
    setEditError(null)
    setEditing(false)
  }

  async function saveEdit() {
    setEditError(null)
    const todayISO = getTodayLocalISO()

    if (!form.destinationId) {
      setEditError('Please select a destination.')
      return
    }
    if (!form.departureDate || !form.returnDate) {
      setEditError('Both departure and return dates are required.')
      return
    }
    if (form.departureDate !== toDateInput(trip.departureDate) && form.departureDate < todayISO) {
      setEditError('Departure date cannot be in the past.')
      return
    }
    if (form.returnDate <= form.departureDate) {
      setEditError('Return date must be after departure date.')
      return
    }
    const travelersNum = Number(form.travelers)
    if (!Number.isInteger(travelersNum) || travelersNum < 1) {
      setEditError('Travelers must be at least 1.')
      return
    }
    const budgetNum = Number(form.budget)
    if (!Number.isFinite(budgetNum) || budgetNum < 0) {
      setEditError('Budget must be 0 or greater.')
      return
    }

    setSaving(true)
    try {
      const payload = {
        title: form.title.trim(),
        destinationId: form.destinationId,
        departureDate: form.departureDate,
        returnDate: form.returnDate,
        travelers: travelersNum,
        budget: budgetNum,
        status: form.status,
      }
      const res = await tripsAPI.update(id, payload)
      const updated = res.data?.data ?? res.data
      setTrip(updated)
      populateForm(updated)
      setEditing(false)
      toast.success('Trip updated!')
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to update trip.'
      setEditError(msg)
      toast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    const label = trip?.title || trip?.destinationId?.name || 'this trip'
    if (!window.confirm(`Delete "${label}"? This cannot be undone.`)) return

    setDeleting(true)
    try {
      await tripsAPI.delete(id)
      toast.success('Trip deleted')
      navigate('/trips')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete trip.')
      setDeleting(false)
    }
  }

  async function handleCancelBooking(booking) {
    if (!window.confirm('Cancel this linked booking?')) return
    try {
      const res = await bookingsAPI.cancel(booking._id)
      const updated = res.data?.data
      if (updated) {
        setBookings(prev => prev.map(b => (b._id === booking._id ? updated : b)))
      }
      toast.success('Booking cancelled')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Unable to cancel booking')
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-sky-50/50 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-sky-200 border-t-sky-500 rounded-full animate-spin" />
      </div>
    )
  }

  if (error || !trip) {
    return (
      <div className="min-h-screen bg-sky-50/50 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl border border-sky-100 shadow-sm p-8 max-w-md w-full text-center">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-slate-800 mb-2">Unable to load trip</h2>
          <p className="text-slate-500 text-sm mb-6">{error || 'Trip not found'}</p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => navigate('/trips')}
              className="text-sky-600 border border-sky-200 hover:bg-sky-50 px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Trips
            </button>
            <button
              onClick={fetchTrip}
              className="bg-sky-500 hover:bg-sky-600 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    )
  }

  const dest = typeof trip.destinationId === 'object' ? trip.destinationId : null
  const activeBookings = bookings.filter(b => b.status !== 'cancelled')
  const totalSpend = aggregateBookingCosts(activeBookings)
  const { remaining, isOverBudget, percentage } = computeBudgetStatus(totalSpend, Number(trip.budget))
  const heroTitle = trip.title || `${dest?.name?.split(',')[0] || 'My'} Trip`

  return (
    <div className="min-h-screen bg-sky-50/50 py-10">
      <div className="max-w-5xl mx-auto px-4">
        <button
          onClick={() => navigate('/trips')}
          className="flex items-center gap-2 text-slate-500 hover:text-sky-600 mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to My Trips
        </button>

        {/* Hero */}
        <div className="relative rounded-2xl overflow-hidden h-64 mb-8 bg-gradient-to-r from-sky-700 to-sky-900">
          {dest?.images?.[0] ? (
            <img src={dest.images[0]} alt={dest?.name || heroTitle} className="w-full h-full object-cover" />
          ) : (
            <div className="w-full h-full flex items-center justify-center opacity-20">
              <Plane className="w-24 h-24 text-white" />
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-slate-900/75 via-slate-900/20 to-transparent" />
          <div className="absolute bottom-6 left-6 right-6 text-white">
            <div className="flex items-center gap-2 text-sky-300 text-sm mb-1">
              <MapPin className="w-4 h-4" />
              {dest?.name || 'Destination'}
              {dest?.country && !dest?.name?.includes(dest.country) ? `, ${dest.country}` : ''}
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-3xl font-bold">{heroTitle}</h1>
              <span
                className={`text-xs font-bold px-2.5 py-1 rounded-full capitalize ${
                  STATUS_BADGE[trip.status] || 'bg-slate-100 text-slate-700'
                }`}
              >
                {trip.status}
              </span>
            </div>
          </div>
          <div className="absolute top-4 right-4 flex gap-2">
            {!editing ? (
              <>
                <button
                  onClick={startEdit}
                  className="bg-white/20 backdrop-blur-sm border border-white/30 text-white px-3 py-2 rounded-xl hover:bg-white/30 transition-colors flex items-center gap-2 text-sm font-medium"
                >
                  <Edit3 className="w-4 h-4" /> Edit
                </button>
                <button
                  onClick={handleDelete}
                  disabled={deleting}
                  className="bg-red-500/80 backdrop-blur-sm border border-red-400/50 text-white px-3 py-2 rounded-xl hover:bg-red-600 disabled:opacity-60 transition-colors flex items-center gap-2 text-sm font-medium"
                >
                  <Trash2 className="w-4 h-4" /> {deleting ? 'Deleting…' : 'Delete'}
                </button>
              </>
            ) : (
              <>
                <button
                  onClick={saveEdit}
                  disabled={saving}
                  className="bg-green-500 hover:bg-green-600 disabled:opacity-60 text-white px-3 py-2 rounded-xl flex items-center gap-2 text-sm font-medium transition-colors"
                >
                  <Save className="w-4 h-4" /> {saving ? 'Saving…' : 'Save'}
                </button>
                <button
                  onClick={cancelEdit}
                  disabled={saving}
                  className="bg-white/20 backdrop-blur-sm border border-white/30 text-white px-3 py-2 rounded-xl hover:bg-white/30 transition-colors"
                >
                  <X className="w-4 h-4" />
                </button>
              </>
            )}
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Trip info */}
          <div className="lg:col-span-2 space-y-5">
            <div className="bg-white rounded-2xl border border-sky-100 shadow-sm p-6">
              <h2 className="font-bold text-slate-800 text-lg mb-5">Trip Details</h2>
              {editing ? (
                <div className="space-y-4">
                  {editError && (
                    <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm">
                      {editError}
                    </div>
                  )}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-slate-600 block mb-1">Trip Title</label>
                      <input
                        type="text"
                        value={form.title}
                        onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                        placeholder="e.g. Summer Vacation"
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-slate-600 block mb-1">Destination</label>
                      <select
                        value={form.destinationId}
                        onChange={e => setForm(f => ({ ...f, destinationId: e.target.value }))}
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm text-slate-700"
                      >
                        <option value="">Select destination</option>
                        {destinations.map(d => (
                          <option key={d._id} value={d._id}>{d.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label className="text-sm font-medium text-slate-600 block mb-1">Departure</label>
                      <input
                        type="date"
                        value={form.departureDate}
                        onChange={e => setForm(f => ({ ...f, departureDate: e.target.value }))}
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-slate-600 block mb-1">Return</label>
                      <input
                        type="date"
                        value={form.returnDate}
                        onChange={e => setForm(f => ({ ...f, returnDate: e.target.value }))}
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div>
                      <label className="text-sm font-medium text-slate-600 block mb-1">Travelers</label>
                      <input
                        type="number"
                        min="1"
                        step="1"
                        value={form.travelers}
                        onChange={e => setForm(f => ({ ...f, travelers: e.target.value }))}
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-slate-600 block mb-1">Budget ($)</label>
                      <input
                        type="number"
                        min="0"
                        value={form.budget}
                        onChange={e => setForm(f => ({ ...f, budget: e.target.value }))}
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm"
                      />
                    </div>
                    <div>
                      <label className="text-sm font-medium text-slate-600 block mb-1">Status</label>
                      <select
                        value={form.status}
                        onChange={e => setForm(f => ({ ...f, status: e.target.value }))}
                        className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm text-slate-700"
                      >
                        <option value="planning">Planning</option>
                        <option value="upcoming">Upcoming</option>
                        <option value="completed">Completed</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                    </div>
                  </div>
                </div>
              ) : (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {[
                    {
                      icon: Calendar,
                      label: 'Departure',
                      value: new Date(trip.departureDate).toLocaleDateString('en-US', {
                        weekday: 'short',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        timeZone: 'UTC',
                      }),
                    },
                    {
                      icon: Calendar,
                      label: 'Return',
                      value: new Date(trip.returnDate).toLocaleDateString('en-US', {
                        weekday: 'short',
                        year: 'numeric',
                        month: 'long',
                        day: 'numeric',
                        timeZone: 'UTC',
                      }),
                    },
                    {
                      icon: Users,
                      label: 'Travelers',
                      value: `${trip.travelers} person${trip.travelers > 1 ? 's' : ''}`,
                    },
                    {
                      icon: DollarSign,
                      label: 'Budget',
                      value: `$${Number(trip.budget).toLocaleString()}`,
                    },
                  ].map(({ icon: Icon, label, value }) => (
                    <div key={label} className="bg-sky-50 rounded-xl p-4">
                      <div className="flex items-center gap-2 text-sky-500 text-xs font-medium mb-1">
                        <Icon className="w-3.5 h-3.5" />
                        {label}
                      </div>
                      <p className="font-semibold text-slate-800 text-sm">{value}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Bookings */}
            <div className="bg-white rounded-2xl border border-sky-100 shadow-sm p-6">
              <div className="flex items-center justify-between mb-4">
                <h2 className="font-bold text-slate-800 text-lg">
                  Bookings ({bookings.length})
                </h2>
                <button
                  onClick={() => navigate('/bookings')}
                  className="text-sky-600 hover:text-sky-700 text-xs font-semibold"
                >
                  View All Bookings
                </button>
              </div>
              {bookings.length === 0 ? (
                <p className="text-slate-500 text-sm">
                  No bookings linked to this trip yet. Book a hotel or transport to track your travel reservations here.
                </p>
              ) : (
                <div className="space-y-3">
                  {bookings.map((bk) => {
                    const isHotel = bk.bookingType === 'hotel'
                    const title = isHotel
                      ? bk.hotelId?.name || 'Hotel Reservation'
                      : bk.transportationId
                        ? `${bk.transportationId.carrierName} (${bk.transportationId.origin} → ${bk.transportationId.destination})`
                        : 'Transportation'
                    const dateLabel = isHotel
                      ? `${toDateInput(bk.checkIn)} → ${toDateInput(bk.checkOut)}`
                      : toDateInput(bk.travelDate || bk.transportationId?.departureTime)
                    const isPaid = bk.paymentStatus === 'paid'
                    return (
                      <div
                        key={bk._id}
                        className="border border-sky-100 bg-sky-50/40 rounded-xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                      >
                        <div className="flex items-start gap-3">
                          <div
                            className={`p-2.5 rounded-lg shrink-0 ${
                              isHotel ? 'bg-purple-100 text-purple-600' : 'bg-sky-100 text-sky-600'
                            }`}
                          >
                            {isHotel ? <Hotel className="w-4 h-4" /> : <Plane className="w-4 h-4" />}
                          </div>
                          <div>
                            <div className="flex items-center gap-2 flex-wrap">
                              <span className="font-semibold text-slate-800 text-sm">{title}</span>
                              <span className="text-[11px] font-bold px-2 py-0.5 rounded-full capitalize bg-white border border-sky-100 text-slate-700">
                                {bk.status}
                              </span>
                            </div>
                            <p className="text-xs text-slate-500 mt-0.5">
                              {dateLabel} • Payment: <span className="capitalize font-medium">{bk.paymentStatus}</span>
                              {bk.confirmationNumber ? ` • #${bk.confirmationNumber}` : ''}
                            </p>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 sm:justify-end">
                          <span className="font-bold text-sky-600 text-sm mr-1">
                            ${Number(bk.totalPrice).toLocaleString()}
                          </span>
                          {bk.status !== 'cancelled' && !isPaid && (
                            <button
                              onClick={() => navigate(`/bookings/summary?bookingId=${bk._id}`)}
                              className="bg-sky-500 hover:bg-sky-600 text-white text-xs font-medium px-2.5 py-1.5 rounded-lg flex items-center gap-1"
                            >
                              <CreditCard className="w-3 h-3" /> Pay
                            </button>
                          )}
                          {bk.status !== 'cancelled' && !bk.isPastTravelDate && (
                            <button
                              onClick={() => handleCancelBooking(bk)}
                              className="text-red-500 hover:bg-red-50 border border-red-200 text-xs font-medium px-2.5 py-1.5 rounded-lg flex items-center gap-1"
                            >
                              <XCircle className="w-3 h-3" /> Cancel
                            </button>
                          )}
                        </div>
                      </div>
                    )
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Budget + Actions */}
          <div className="space-y-5">
            {/* Budget Tracker */}
            <div className="bg-white rounded-2xl border border-sky-100 shadow-sm p-6">
              <h2 className="font-bold text-slate-800 mb-4 flex items-center gap-2">
                <DollarSign className="w-5 h-5 text-sky-500" /> Budget Tracker
              </h2>
              <div className="mb-4">
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-slate-500">Spent</span>
                  <span className="font-bold text-slate-800">${totalSpend.toLocaleString()}</span>
                </div>
                <div className="w-full bg-slate-100 rounded-full h-3 mb-2">
                  <div
                    className={`h-3 rounded-full transition-all ${isOverBudget ? 'bg-red-500' : 'bg-sky-500'}`}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
                <div className="flex justify-between text-sm">
                  <span className="text-slate-500">Budget</span>
                  <span className="font-bold text-slate-800">${Number(trip.budget).toLocaleString()}</span>
                </div>
              </div>
              {isOverBudget ? (
                <div className="bg-red-50 border border-red-200 rounded-xl p-3 text-sm text-red-600 font-medium">
                  Over budget by ${Math.abs(remaining).toLocaleString()}
                </div>
              ) : (
                <div className="bg-green-50 border border-green-200 rounded-xl p-3 text-sm text-green-600 font-medium">
                  Remaining: ${remaining.toLocaleString()}
                </div>
              )}
            </div>

            {/* Actions */}
            <div className="bg-white rounded-2xl border border-sky-100 shadow-sm p-6 space-y-2">
              <h2 className="font-bold text-slate-800 mb-3">Actions</h2>
              <button
                onClick={() => navigate(`/itinerary/${trip._id}`)}
                className="w-full bg-sky-500 hover:bg-sky-600 text-white font-medium py-3 rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                <Map className="w-4 h-4" /> View Itinerary
              </button>
              <button
                onClick={() =>
                  navigate(
                    dest?._id
                      ? `/hotels?destinationId=${dest._id}&tripId=${trip._id}`
                      : `/hotels?tripId=${trip._id}`
                  )
                }
                className="w-full border border-sky-200 text-sky-600 hover:bg-sky-50 font-medium py-3 rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                Book a Hotel
              </button>
              <button
                onClick={() =>
                  navigate(
                    dest?.name
                      ? `/transportation?destination=${encodeURIComponent(dest.name.split(',')[0])}&tripId=${trip._id}`
                      : `/transportation?tripId=${trip._id}`
                  )
                }
                className="w-full border border-sky-200 text-sky-600 hover:bg-sky-50 font-medium py-3 rounded-xl flex items-center justify-center gap-2 transition-colors"
              >
                Book Transport
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
