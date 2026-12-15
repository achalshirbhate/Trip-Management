import { useState, useEffect } from 'react'
import { Plus, Edit3, Trash2, X, Save, Loader2, AlertCircle } from 'lucide-react'
import { hotelsAPI, destinationsAPI } from '../../api/index'
import { toast } from 'react-toastify'

const BLANK_FORM = { name: '', destinationId: '', starRating: 3, pricePerNight: '', images: '', facilities: '' }

export default function AdminHotels() {
  const [hotels, setHotels] = useState([])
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
      const [hotelsRes, destsRes] = await Promise.all([
        hotelsAPI.search({ limit: 100 }),
        destinationsAPI.getAll({ limit: 100 }),
      ])
      setHotels(hotelsRes.data.data)
      setDestinations(destsRes.data.data)
    } catch (err) {
      setError('Failed to load hotels.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchAll() }, [])

  function openAdd() { setForm(BLANK_FORM); setEditId(null); setShowForm(true) }

  function openEdit(h) {
    setForm({
      name: h.name,
      destinationId: h.destinationId?._id ?? h.destinationId ?? '',
      starRating: h.starRating,
      pricePerNight: h.pricePerNight,
      images: h.images?.join(', ') || '',
      facilities: h.facilities?.join(', ') || '',
    })
    setEditId(h._id)
    setShowForm(true)
  }

  async function save() {
    if (!form.name) { toast.error('Name is required'); return }
    setSaving(true)
    try {
      const payload = {
        name: form.name,
        destinationId: form.destinationId || undefined,
        starRating: Number(form.starRating),
        pricePerNight: Number(form.pricePerNight),
        images: form.images ? form.images.split(',').map(s => s.trim()).filter(Boolean) : [],
        facilities: form.facilities ? form.facilities.split(',').map(s => s.trim()).filter(Boolean) : [],
      }
      if (editId) {
        await hotelsAPI.update(editId, payload)
        toast.success('Hotel updated!')
      } else {
        await hotelsAPI.create(payload)
        toast.success('Hotel created!')
      }
      setShowForm(false)
      fetchAll()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save hotel')
    } finally {
      setSaving(false)
    }
  }

  async function remove(h) {
    if (!window.confirm(`Delete "${h.name}"? This cannot be undone.`)) return
    try {
      await hotelsAPI.delete(h._id)
      toast.success('Hotel deleted')
      setHotels(hs => hs.filter(x => x._id !== h._id))
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete hotel')
    }
  }

  function getDestName(hotel) {
    // destinationId may be populated as an object or just an ID string
    if (hotel.destinationId && typeof hotel.destinationId === 'object') {
      return hotel.destinationId.name
    }
    const dest = destinations.find(d => d._id === hotel.destinationId)
    return dest?.name || '—'
  }

  return (
    <div className="p-6">
      <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Hotels</h1>
          <p className="text-slate-500 text-sm mt-1">{hotels.length} hotels</p>
        </div>
        <button onClick={openAdd} className="bg-sky-500 hover:bg-sky-600 text-white font-semibold px-4 py-2 rounded-xl flex items-center gap-2 transition-colors">
          <Plus className="w-4 h-4" /> Add Hotel
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <div className="bg-sky-50 border border-sky-200 rounded-2xl p-5 mb-6">
          <h3 className="font-bold text-slate-800 mb-4">{editId ? 'Edit Hotel' : 'New Hotel'}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
            <div>
              <label className="text-sm font-medium text-slate-600 block mb-1">Hotel Name *</label>
              <input
                value={form.name}
                onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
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
            <div>
              <label className="text-sm font-medium text-slate-600 block mb-1">Star Rating</label>
              <select
                value={form.starRating}
                onChange={e => setForm(f => ({ ...f, starRating: e.target.value }))}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm"
              >
                {[1, 2, 3, 4, 5].map(s => (
                  <option key={s} value={s}>{s} Star{s > 1 ? 's' : ''}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-600 block mb-1">Price / Night ($)</label>
              <input
                type="number"
                value={form.pricePerNight}
                onChange={e => setForm(f => ({ ...f, pricePerNight: e.target.value }))}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-600 block mb-1">Images (comma-separated URLs)</label>
              <input
                value={form.images}
                onChange={e => setForm(f => ({ ...f, images: e.target.value }))}
                placeholder="https://..."
                className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-600 block mb-1">Facilities (comma-separated)</label>
              <input
                value={form.facilities}
                onChange={e => setForm(f => ({ ...f, facilities: e.target.value }))}
                placeholder="WiFi, Pool, Gym..."
                className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm"
              />
            </div>
          </div>
          <div className="flex gap-3">
            <button
              onClick={() => setShowForm(false)}
              className="flex items-center gap-1 border border-slate-200 text-slate-600 px-4 py-2 rounded-xl text-sm hover:bg-white transition-colors"
            >
              <X className="w-4 h-4" /> Cancel
            </button>
            <button
              onClick={save}
              disabled={saving}
              className="flex items-center gap-1 bg-sky-500 hover:bg-sky-600 disabled:bg-sky-300 text-white px-4 py-2 rounded-xl text-sm font-semibold transition-colors"
            >
              {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
              {editId ? 'Update' : 'Create'}
            </button>
          </div>
        </div>
      )}

      {/* Loading */}
      {loading && (
        <div className="flex justify-center py-16">
          <Loader2 className="w-8 h-8 text-sky-400 animate-spin" />
        </div>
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
                <th className="px-5 py-3 text-left">Hotel</th>
                <th className="px-5 py-3 text-left hidden md:table-cell">Destination</th>
                <th className="px-5 py-3 text-left hidden sm:table-cell">Rating</th>
                <th className="px-5 py-3 text-right">Price/Night</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-50">
              {hotels.map(h => (
                <tr key={h._id} className="hover:bg-sky-50/50 transition-colors">
                  <td className="px-5 py-4">
                    <div className="flex items-center gap-3">
                      <img
                        src={h.images?.[0] || 'https://images.unsplash.com/photo-1566073771259-6a8506099945?w=80&q=50'}
                        alt={h.name}
                        className="w-10 h-10 rounded-lg object-cover"
                      />
                      <span className="font-medium text-slate-800">{h.name}</span>
                    </div>
                  </td>
                  <td className="px-5 py-4 text-slate-600 hidden md:table-cell">{getDestName(h)}</td>
                  <td className="px-5 py-4 hidden sm:table-cell">
                    <span className="text-amber-400">{'★'.repeat(h.starRating)}</span>
                  </td>
                  <td className="px-5 py-4 text-right font-bold text-sky-600">${h.pricePerNight}</td>
                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-2">
                      <button
                        onClick={() => openEdit(h)}
                        className="p-1.5 text-slate-400 hover:text-sky-500 hover:bg-sky-50 rounded-lg transition-colors"
                      >
                        <Edit3 className="w-4 h-4" />
                      </button>
                      <button
                        onClick={() => remove(h)}
                        className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
              {hotels.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                    No hotels yet. Add one above.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
          </div>
        </div>
      )}
    </div>
  )
}
