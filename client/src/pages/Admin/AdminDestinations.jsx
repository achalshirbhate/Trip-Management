import { useState, useEffect } from 'react'
import { Plus, Edit3, Trash2, X, Save, MapPin, Loader2, AlertCircle } from 'lucide-react'
import { destinationsAPI } from '../../api/index'
import { toast } from 'react-toastify'

const BLANK_FORM = { name: '', description: '', country: '', estimatedCost: '', images: '', attractions: '', activities: '' }

export default function AdminDestinations() {
  const [destinations, setDestinations] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState(null)
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState(null)
  const [form, setForm] = useState(BLANK_FORM)

  async function fetchAll() {
    setLoading(true)
    setError(null)
    try {
      const res = await destinationsAPI.getAll({ limit: 100 })
      setDestinations(res.data.data)
    } catch (err) {
      setError('Failed to load destinations.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchAll() }, [])

  function openAdd() { setForm(BLANK_FORM); setEditId(null); setShowForm(true) }

  function openEdit(d) {
    setForm({
      name: d.name,
      description: d.description,
      country: d.country,
      estimatedCost: d.estimatedCost,
      images: d.images?.join(', ') || '',
      attractions: d.attractions?.join(', ') || '',
      activities: d.activities?.join(', ') || '',
    })
    setEditId(d._id)
    setShowForm(true)
  }

  async function save() {
    if (!form.name || !form.description || !form.country) { toast.error('Name, description, and country are required'); return }
    setSaving(true)
    try {
      const payload = {
        name: form.name,
        description: form.description,
        country: form.country,
        estimatedCost: Number(form.estimatedCost) || 0,
        images: form.images ? form.images.split(',').map(s => s.trim()).filter(Boolean) : [],
        attractions: form.attractions ? form.attractions.split(',').map(s => s.trim()).filter(Boolean) : [],
        activities: form.activities ? form.activities.split(',').map(s => s.trim()).filter(Boolean) : [],
      }
      if (editId) {
        await destinationsAPI.update(editId, payload)
        toast.success('Destination updated!')
      } else {
        await destinationsAPI.create(payload)
        toast.success('Destination created!')
      }
      setShowForm(false)
      fetchAll()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save destination')
    } finally {
      setSaving(false)
    }
  }

  async function remove(id, name) {
    if (!window.confirm(`Delete "${name}" and all its hotels? This cannot be undone.`)) return
    try {
      await destinationsAPI.delete(id)
      toast.success('Destination deleted')
      setDestinations(ds => ds.filter(d => d._id !== id))
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete')
    }
  }

  return (
    <div className="p-6">
      <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Destinations</h1>
          <p className="text-slate-500 text-sm mt-1">{destinations.length} destinations</p>
        </div>
        <button onClick={openAdd} className="bg-sky-500 hover:bg-sky-600 text-white font-semibold px-4 py-2 rounded-xl flex items-center gap-2 transition-colors">
          <Plus className="w-4 h-4" /> Add Destination
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <div className="bg-sky-50 border border-sky-200 rounded-2xl p-5 mb-6">
          <h3 className="font-bold text-slate-800 mb-4">{editId ? 'Edit Destination' : 'New Destination'}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="text-sm font-medium text-slate-600 block mb-1">Name *</label>
              <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm" />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-600 block mb-1">Country *</label>
              <input value={form.country} onChange={e => setForm(f => ({ ...f, country: e.target.value }))} className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm" />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-600 block mb-1">Estimated Cost ($)</label>
              <input type="number" value={form.estimatedCost} onChange={e => setForm(f => ({ ...f, estimatedCost: e.target.value }))} className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm" />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-600 block mb-1">Image URL</label>
              <input value={form.images} onChange={e => setForm(f => ({ ...f, images: e.target.value }))} placeholder="https://..." className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm" />
            </div>
            <div className="sm:col-span-2">
              <label className="text-sm font-medium text-slate-600 block mb-1">Description *</label>
              <textarea value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} rows={2} className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm resize-none" />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-600 block mb-1">Attractions (comma-separated)</label>
              <input value={form.attractions} onChange={e => setForm(f => ({ ...f, attractions: e.target.value }))} placeholder="Eiffel Tower, Louvre..." className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm" />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-600 block mb-1">Activities (comma-separated)</label>
              <input value={form.activities} onChange={e => setForm(f => ({ ...f, activities: e.target.value }))} placeholder="sightseeing, dining..." className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm" />
            </div>
          </div>
          <div className="flex gap-3">
            <button onClick={() => setShowForm(false)} className="flex items-center gap-1 border border-slate-200 text-slate-600 px-4 py-2 rounded-xl text-sm hover:bg-white transition-colors">
              <X className="w-4 h-4" /> Cancel
            </button>
            <button onClick={save} disabled={saving} className="flex items-center gap-1 bg-sky-500 hover:bg-sky-600 disabled:bg-sky-300 text-white px-4 py-2 rounded-xl text-sm font-semibold transition-colors">
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {editId ? 'Update' : 'Create'}
            </button>
          </div>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex justify-center py-16"><Loader2 className="w-8 h-8 text-sky-400 animate-spin" /></div>
      )}

      {/* Error */}
      {error && !loading && (
        <div className="flex items-center gap-2 text-red-600 bg-red-50 border border-red-200 rounded-xl p-4 mb-4">
          <AlertCircle className="w-5 h-5" /> {error}
        </div>
      )}

      {/* Table */}
      {!loading && !error && (
        <div className="bg-white rounded-2xl border border-sky-100 shadow-sm overflow-hidden">
          <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-sky-50 text-slate-500 text-xs uppercase">
              <tr>
                <th className="px-5 py-3 text-left">Destination</th>
                <th className="px-5 py-3 text-left hidden md:table-cell">Country</th>
                <th className="px-5 py-3 text-right hidden sm:table-cell">Est. Cost</th>
                <th className="px-5 py-3 text-left hidden lg:table-cell">Activities</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-50">
              {destinations.map(d => (
                <tr key={d._id} className="hover:bg-sky-50/50 transition-colors">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={d.images?.[0] || 'https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=80&q=50'}
                        alt={d.name}
                        className="w-10 h-10 rounded-lg object-cover"
                      />
                      <span className="font-medium text-slate-800">{d.name}</span>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-slate-600 hidden md:table-cell">{d.country}</td>
                  <td className="px-5 py-4 text-right font-semibold text-sky-600 hidden sm:table-cell">${d.estimatedCost?.toLocaleString()}</td>
                  <td className="px-5 py-4 hidden lg:table-cell">
                    <div className="flex flex-wrap gap-1">{d.activities?.slice(0, 2).map(a => <span key={a} className="text-xs bg-sky-50 text-sky-700 px-2 py-0.5 rounded-full">{a}</span>)}</div>
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-2">
                      <button onClick={() => openEdit(d)} className="p-1.5 text-slate-400 hover:text-sky-500 hover:bg-sky-50 rounded-lg transition-colors"><Edit3 className="w-4 h-4" /></button>
                      <button onClick={() => remove(d._id, d.name)} className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"><Trash2 className="w-4 h-4" /></button>
                    </div>
                  </td>
                </tr>
              ))}
              {destinations.length === 0 && (
                <tr><td colSpan={5} className="px-5 py-10 text-center text-slate-400">No destinations yet. Add one above.</td></tr>
              )}
            </tbody>
          </table>
          </div>
        </div>
      )}
    </div>
  )
}
