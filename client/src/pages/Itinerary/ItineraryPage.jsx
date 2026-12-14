import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Plus, Edit3, Trash2, Clock, Calendar, Save, X, Map, AlertCircle } from 'lucide-react'
import { toast } from 'react-toastify'
import { itineraryAPI } from '../../api/index'

const BLANK_FORM = { day: 1, startTime: '', title: '', description: '', date: '' }

function toDateInput(dateStr) {
  if (!dateStr) return ''
  const d = new Date(dateStr)
  if (Number.isNaN(d.getTime())) return ''
  return d.toISOString().split('T')[0]
}

export default function ItineraryPage() {
  const { tripId } = useParams()
  const navigate = useNavigate()

  const [activities, setActivities] = useState([])
  const [tripInfo, setTripInfo] = useState(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState(null)
  const [form, setForm] = useState(BLANK_FORM)
  const [formError, setFormError] = useState(null)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  const fetchItinerary = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await itineraryAPI.getByTrip(tripId)
      const list = res.data?.data?.activities ?? []
      setActivities(Array.isArray(list) ? list : [])
      if (res.data?.trip) setTripInfo(res.data.trip)
    } catch (err) {
      const status = err.response?.status
      if (status === 400) {
        setError('Invalid trip ID format.')
      } else if (status === 404) {
        setError('Trip not found or you do not have access to this itinerary.')
      } else {
        setError(err.response?.data?.message || 'Failed to load itinerary.')
      }
      setActivities([])
    } finally {
      setLoading(false)
    }
  }, [tripId])

  useEffect(() => {
    fetchItinerary()
  }, [fetchItinerary])

  const days = [...new Set(activities.map(a => a.day))].sort((a, b) => a - b)

  function openAdd() {
    setEditId(null)
    setForm(BLANK_FORM)
    setFormError(null)
    setShowForm(true)
  }

  function startEdit(activity) {
    setForm({
      day: activity.day,
      startTime: activity.startTime,
      title: activity.title,
      description: activity.description || '',
      date: toDateInput(activity.date),
    })
    setEditId(activity._id)
    setFormError(null)
    setShowForm(true)
  }

  async function saveActivity() {
    setFormError(null)
    const dayNum = Number(form.day)
    if (!Number.isInteger(dayNum) || dayNum < 1) {
      setFormError('Day must be a whole number of at least 1.')
      return
    }
    if (!form.startTime) {
      setFormError('Start time is required.')
      return
    }
    if (!form.title.trim()) {
      setFormError('Activity title is required.')
      return
    }

    setSaving(true)
    try {
      const payload = {
        day: dayNum,
        startTime: form.startTime,
        title: form.title.trim(),
        description: form.description.trim(),
        ...(form.date ? { date: form.date } : editId ? { date: null } : {}),
      }

      if (editId) {
        await itineraryAPI.editActivity(editId, payload)
        toast.success('Activity updated!')
      } else {
        await itineraryAPI.addActivity(tripId, payload)
        toast.success('Activity added!')
      }

      setForm(BLANK_FORM)
      setEditId(null)
      setShowForm(false)
      await fetchItinerary()
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to save activity.'
      setFormError(msg)
      toast.error(msg)
    } finally {
      setSaving(false)
    }
  }

  async function deleteActivity(id) {
    setDeletingId(id)
    try {
      await itineraryAPI.deleteActivity(id)
      toast.success('Activity removed')
      await fetchItinerary()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove activity.')
    } finally {
      setDeletingId(null)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-sky-50/50 flex items-center justify-center">
        <div className="w-12 h-12 border-4 border-sky-200 border-t-sky-500 rounded-full animate-spin" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="min-h-screen bg-sky-50/50 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl border border-sky-100 shadow-sm p-8 max-w-md w-full text-center">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-slate-800 mb-2">Unable to load itinerary</h2>
          <p className="text-slate-500 text-sm mb-6">{error}</p>
          <div className="flex gap-3 justify-center">
            <button
              onClick={() => navigate('/trips')}
              className="text-sky-600 border border-sky-200 hover:bg-sky-50 px-4 py-2 rounded-xl text-sm font-medium flex items-center gap-2 transition-colors"
            >
              <ArrowLeft className="w-4 h-4" /> Back to Trips
            </button>
            <button
              onClick={fetchItinerary}
              className="bg-sky-500 hover:bg-sky-600 text-white px-4 py-2 rounded-xl text-sm font-medium transition-colors"
            >
              Retry
            </button>
          </div>
        </div>
      </div>
    )
  }

  const tripLabel = tripInfo?.title || tripInfo?.destinationId?.name

  return (
    <div className="min-h-screen bg-sky-50/50 py-10">
      <div className="max-w-4xl mx-auto px-4">
        <button
          onClick={() => navigate(`/trips/${tripId}`)}
          className="flex items-center gap-2 text-slate-500 hover:text-sky-600 mb-6 transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Back to Trip
        </button>

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 text-sky-500 text-sm mb-1">
              <Map className="w-4 h-4" /> Day-by-Day Itinerary
              {tripLabel && <span className="text-slate-400">· {tripLabel}</span>}
            </div>
            <h1 className="text-3xl font-bold text-slate-800">Trip Itinerary</h1>
          </div>
          <button
            onClick={openAdd}
            className="bg-sky-500 hover:bg-sky-600 text-white font-semibold px-5 py-3 rounded-xl flex items-center gap-2 transition-colors"
          >
            <Plus className="w-4 h-4" /> Add Activity
          </button>
        </div>

        {/* Add/Edit form */}
        {showForm && (
          <div className="bg-white rounded-2xl border border-sky-200 shadow-md p-6 mb-6">
            <h3 className="font-bold text-slate-800 mb-4">{editId ? 'Edit Activity' : 'Add New Activity'}</h3>
            {formError && (
              <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm mb-4">
                {formError}
              </div>
            )}
            <div className="grid grid-cols-1 sm:grid-cols-4 gap-4 mb-4">
              <div>
                <label className="text-sm font-medium text-slate-600 block mb-1">Day *</label>
                <input
                  type="number"
                  min="1"
                  step="1"
                  value={form.day}
                  onChange={e => setForm(f => ({ ...f, day: e.target.value }))}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-600 block mb-1">Start Time *</label>
                <input
                  type="time"
                  value={form.startTime}
                  onChange={e => setForm(f => ({ ...f, startTime: e.target.value }))}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-600 block mb-1">Date (optional)</label>
                <input
                  type="date"
                  value={form.date}
                  onChange={e => setForm(f => ({ ...f, date: e.target.value }))}
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm"
                />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-600 block mb-1">Activity Title *</label>
                <input
                  type="text"
                  value={form.title}
                  onChange={e => setForm(f => ({ ...f, title: e.target.value }))}
                  placeholder="e.g. Eiffel Tower Visit"
                  className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm"
                />
              </div>
            </div>
            <div className="mb-4">
              <label className="text-sm font-medium text-slate-600 block mb-1">Description (optional)</label>
              <textarea
                value={form.description}
                onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                placeholder="Add notes about this activity..."
                rows={2}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm resize-none"
              />
            </div>
            <div className="flex gap-3">
              <button
                type="button"
                onClick={() => { setShowForm(false); setEditId(null); setFormError(null) }}
                disabled={saving}
                className="flex items-center gap-1 border border-slate-200 text-slate-600 px-4 py-2 rounded-xl hover:bg-slate-50 transition-colors text-sm"
              >
                <X className="w-4 h-4" /> Cancel
              </button>
              <button
                type="button"
                onClick={saveActivity}
                disabled={saving}
                className="flex items-center gap-1 bg-sky-500 hover:bg-sky-600 disabled:opacity-60 text-white px-4 py-2 rounded-xl transition-colors text-sm font-semibold"
              >
                <Save className="w-4 h-4" /> {saving ? 'Saving…' : editId ? 'Update' : 'Add'}
              </button>
            </div>
          </div>
        )}

        {/* Activities by day */}
        {activities.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-sky-100">
            <Calendar className="w-16 h-16 text-sky-200 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-slate-700 mb-2">No activities yet</h3>
            <p className="text-slate-500 mb-6">Start building your day-by-day itinerary!</p>
            {!showForm && (
              <button
                onClick={openAdd}
                className="bg-sky-500 hover:bg-sky-600 text-white font-semibold px-5 py-2.5 rounded-xl inline-flex items-center gap-2 transition-colors text-sm"
              >
                <Plus className="w-4 h-4" /> Add First Activity
              </button>
            )}
          </div>
        ) : (
          <div className="space-y-6">
            {days.map(day => (
              <div key={day} className="bg-white rounded-2xl border border-sky-100 shadow-sm overflow-hidden">
                <div className="bg-sky-600 text-white px-6 py-3">
                  <h3 className="font-bold text-lg flex items-center gap-2">
                    <Calendar className="w-5 h-5" /> Day {day}
                  </h3>
                </div>
                <div className="divide-y divide-sky-50">
                  {activities
                    .filter(a => a.day === day)
                    .sort((a, b) => a.startTime.localeCompare(b.startTime))
                    .map(activity => (
                      <div key={activity._id} className="flex items-start gap-4 p-5 hover:bg-sky-50/50 transition-colors">
                        <div className="text-sky-500 text-sm font-mono font-bold w-16 shrink-0 flex items-center gap-1 mt-1">
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                          {activity.startTime}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-2">
                            <h4 className="font-semibold text-slate-800">{activity.title}</h4>
                            {activity.date && (
                              <span className="text-xs bg-sky-50 text-sky-600 px-2 py-0.5 rounded-full">
                                {new Date(activity.date).toLocaleDateString('en-US', {
                                  month: 'short',
                                  day: 'numeric',
                                  year: 'numeric',
                                  timeZone: 'UTC',
                                })}
                              </span>
                            )}
                          </div>
                          {activity.description && (
                            <p className="text-slate-500 text-sm mt-1">{activity.description}</p>
                          )}
                        </div>
                        <div className="flex gap-2 shrink-0">
                          <button
                            onClick={() => startEdit(activity)}
                            aria-label={`Edit ${activity.title}`}
                            className="p-1.5 text-slate-400 hover:text-sky-500 hover:bg-sky-50 rounded-lg transition-colors"
                          >
                            <Edit3 className="w-4 h-4" />
                          </button>
                          <button
                            onClick={() => deleteActivity(activity._id)}
                            disabled={deletingId === activity._id}
                            aria-label={`Delete ${activity.title}`}
                            className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 disabled:opacity-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </div>
                    ))}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
