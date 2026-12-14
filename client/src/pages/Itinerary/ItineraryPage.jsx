import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Plus, Edit3, Trash2, Clock, Calendar, Save, X, Map } from 'lucide-react'
import { toast } from 'react-toastify'
import { mockDestinations } from '../../utils/mockData'

const SAMPLE_ACTIVITIES = [
  { id: 'a1', day: 1, startTime: '09:00', title: 'Arrive & Hotel Check-in', description: 'Check in to Le Grand Paris Hotel, freshen up.' },
  { id: 'a2', day: 1, startTime: '14:00', title: 'Eiffel Tower Visit', description: 'Take the elevator to the top for panoramic views.' },
  { id: 'a3', day: 1, startTime: '19:00', title: 'Seine River Cruise', description: 'Evening dinner cruise along the Seine.' },
  { id: 'a4', day: 2, startTime: '10:00', title: 'Louvre Museum', description: 'Explore world-famous art including the Mona Lisa.' },
  { id: 'a5', day: 2, startTime: '15:00', title: 'Champs-Élysées Shopping', description: 'Stroll along the famous boulevard and shop.' },
  { id: 'a6', day: 3, startTime: '09:00', title: 'Versailles Day Trip', description: 'Visit the Palace of Versailles and gardens.' },
]

export default function ItineraryPage() {
  const { tripId } = useParams()
  const navigate = useNavigate()
  const [activities, setActivities] = useState(SAMPLE_ACTIVITIES)
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState(null)
  const [form, setForm] = useState({ day: 1, startTime: '', title: '', description: '' })

  const days = [...new Set(activities.map(a => a.day))].sort((a, b) => a - b)

  function saveActivity() {
    if (!form.title || !form.startTime) { toast.error('Title and time are required'); return }
    if (editId) {
      setActivities(acts => acts.map(a => a.id === editId ? { ...a, ...form } : a))
      toast.success('Activity updated!')
      setEditId(null)
    } else {
      setActivities(acts => [...acts, { ...form, id: Date.now().toString() }])
      toast.success('Activity added!')
    }
    setForm({ day: 1, startTime: '', title: '', description: '' })
    setShowForm(false)
  }

  function startEdit(activity) {
    setForm({ day: activity.day, startTime: activity.startTime, title: activity.title, description: activity.description || '' })
    setEditId(activity.id)
    setShowForm(true)
  }

  function deleteActivity(id) {
    setActivities(acts => acts.filter(a => a.id !== id))
    toast.success('Activity removed')
  }

  return (
    <div className="min-h-screen bg-sky-50/50 py-10">
      <div className="max-w-4xl mx-auto px-4">
        <button onClick={() => navigate(`/trips/${tripId}`)} className="flex items-center gap-2 text-slate-500 hover:text-sky-600 mb-6 transition-colors">
          <ArrowLeft className="w-4 h-4" /> Back to Trip
        </button>

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
          <div>
            <div className="flex items-center gap-2 text-sky-500 text-sm mb-1"><Map className="w-4 h-4" /> Day-by-Day Itinerary</div>
            <h1 className="text-3xl font-bold text-slate-800">Trip Itinerary</h1>
          </div>
          <button onClick={() => { setEditId(null); setForm({ day: 1, startTime: '', title: '', description: '' }); setShowForm(true) }} className="bg-sky-500 hover:bg-sky-600 text-white font-semibold px-5 py-3 rounded-xl flex items-center gap-2 transition-colors">
            <Plus className="w-4 h-4" /> Add Activity
          </button>
        </div>

        {/* Add/Edit form */}
        {showForm && (
          <div className="bg-white rounded-2xl border border-sky-200 shadow-md p-6 mb-6">
            <h3 className="font-bold text-slate-800 mb-4">{editId ? 'Edit Activity' : 'Add New Activity'}</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-4">
              <div>
                <label className="text-sm font-medium text-slate-600 block mb-1">Day</label>
                <input type="number" min="1" value={form.day} onChange={e => setForm(f => ({ ...f, day: Number(e.target.value) }))} className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm" />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-600 block mb-1">Time</label>
                <input type="time" value={form.startTime} onChange={e => setForm(f => ({ ...f, startTime: e.target.value }))} className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm" />
              </div>
              <div>
                <label className="text-sm font-medium text-slate-600 block mb-1">Activity Title *</label>
                <input type="text" value={form.title} onChange={e => setForm(f => ({ ...f, title: e.target.value }))} placeholder="e.g. Eiffel Tower Visit" className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm" />
              </div>
            </div>
            <div className="mb-4">
              <label className="text-sm font-medium text-slate-600 block mb-1">Description (optional)</label>
              <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} placeholder="Add notes about this activity..." rows={2} className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm resize-none" />
            </div>
            <div className="flex gap-3">
              <button onClick={() => { setShowForm(false); setEditId(null) }} className="flex items-center gap-1 border border-slate-200 text-slate-600 px-4 py-2 rounded-xl hover:bg-slate-50 transition-colors text-sm"><X className="w-4 h-4" /> Cancel</button>
              <button onClick={saveActivity} className="flex items-center gap-1 bg-sky-500 hover:bg-sky-600 text-white px-4 py-2 rounded-xl transition-colors text-sm font-semibold"><Save className="w-4 h-4" /> {editId ? 'Update' : 'Add'}</button>
            </div>
          </div>
        )}

        {/* Activities by day */}
        {activities.length === 0 ? (
          <div className="text-center py-16 bg-white rounded-2xl border border-sky-100">
            <Calendar className="w-16 h-16 text-sky-200 mx-auto mb-4" />
            <h3 className="text-xl font-bold text-slate-700 mb-2">No activities yet</h3>
            <p className="text-slate-500">Start building your day-by-day itinerary!</p>
          </div>
        ) : (
          <div className="space-y-6">
            {days.map(day => (
              <div key={day} className="bg-white rounded-2xl border border-sky-100 shadow-sm overflow-hidden">
                <div className="bg-sky-600 text-white px-6 py-3">
                  <h3 className="font-bold text-lg flex items-center gap-2"><Calendar className="w-5 h-5" /> Day {day}</h3>
                </div>
                <div className="divide-y divide-sky-50">
                  {activities.filter(a => a.day === day).sort((a, b) => a.startTime.localeCompare(b.startTime)).map(activity => (
                    <div key={activity.id} className="flex items-start gap-4 p-5 hover:bg-sky-50/50 transition-colors">
                      <div className="text-sky-500 text-sm font-mono font-bold w-14 shrink-0 flex items-center gap-1 mt-1">
                        <Clock className="w-3.5 h-3.5" />{activity.startTime}
                      </div>
                      <div className="flex-1">
                        <h4 className="font-semibold text-slate-800">{activity.title}</h4>
                        {activity.description && <p className="text-slate-500 text-sm mt-1">{activity.description}</p>}
                      </div>
                      <div className="flex gap-2 shrink-0">
                        <button onClick={() => startEdit(activity)} className="p-1.5 text-slate-400 hover:text-sky-500 hover:bg-sky-50 rounded-lg transition-colors"><Edit3 className="w-4 h-4" /></button>
                        <button onClick={() => deleteActivity(activity.id)} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"><Trash2 className="w-4 h-4" /></button>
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
