import { useState, useEffect } from 'react'
import { Plus, Edit3, Trash2, X, Save, Plane, Train, Bus, Car, KeyRound, Loader2, AlertCircle } from 'lucide-react'
import { transportationAPI } from '../../api/index'
import { toast } from 'react-toastify'

const TYPE_ICON = { flight: Plane, train: Train, bus: Bus, cab: Car, rental_car: KeyRound }
const TYPE_COLOR = {
  flight: 'bg-sky-100 text-sky-700',
  train: 'bg-green-100 text-green-700',
  bus: 'bg-orange-100 text-orange-700',
  cab: 'bg-amber-100 text-amber-700',
  rental_car: 'bg-purple-100 text-purple-700',
}

const BLANK_FORM = {
  type: 'flight',
  carrierName: '',
  origin: '',
  destination: '',
  departureTime: '',
  arrivalTime: '',
  pricePerPerson: '',
}

export default function AdminTransportation() {
  const [records, setRecords] = useState([])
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
      const res = await transportationAPI.getAll({})
      // API may return { data: [...] } or just an array
      const data = res.data?.data ?? res.data
      setRecords(Array.isArray(data) ? data : [])
    } catch (err) {
      setError('Failed to load transportation records.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { fetchAll() }, [])

  function openAdd() {
    setForm(BLANK_FORM)
    setEditId(null)
    setShowForm(true)
  }

  function openEdit(r) {
    setForm({
      type: r.type,
      carrierName: r.carrierName,
      origin: r.origin,
      destination: r.destination,
      departureTime: r.departureTime ? new Date(r.departureTime).toISOString().slice(0, 16) : '',
      arrivalTime: r.arrivalTime ? new Date(r.arrivalTime).toISOString().slice(0, 16) : '',
      pricePerPerson: r.pricePerPerson,
    })
    setEditId(r._id)
    setShowForm(true)
  }

  async function save() {
    if (!form.carrierName || !form.origin || !form.destination) {
      toast.error('Carrier name, origin, and destination are required')
      return
    }
    if (!form.departureTime || !form.arrivalTime) {
      toast.error('Departure and arrival times are required')
      return
    }
    setSaving(true)
    try {
      const payload = {
        type: form.type,
        carrierName: form.carrierName,
        origin: form.origin,
        destination: form.destination,
        departureTime: form.departureTime,
        arrivalTime: form.arrivalTime,
        pricePerPerson: Number(form.pricePerPerson),
      }
      if (editId) {
        await transportationAPI.update(editId, payload)
        toast.success('Record updated!')
      } else {
        await transportationAPI.create(payload)
        toast.success('Record created!')
      }
      setShowForm(false)
      fetchAll()
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to save record')
    } finally {
      setSaving(false)
    }
  }

  async function remove(r) {
    if (!window.confirm(`Delete "${r.carrierName}: ${r.origin} → ${r.destination}"? This cannot be undone.`)) return
    try {
      await transportationAPI.delete(r._id)
      toast.success('Record deleted')
      setRecords(rs => rs.filter(x => x._id !== r._id))
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to delete record')
    }
  }

  return (
    <div className="p-6">
      <div className="flex flex-wrap justify-between items-center gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-800">Transportation</h1>
          <p className="text-slate-500 text-sm mt-1">{records.length} records</p>
        </div>
        <button
          onClick={openAdd}
          className="bg-sky-500 hover:bg-sky-600 text-white font-semibold px-4 py-2 rounded-xl flex items-center gap-2 transition-colors"
        >
          <Plus className="w-4 h-4" /> Add Record
        </button>
      </div>

      {/* Form */}
      {showForm && (
        <div className="bg-sky-50 border border-sky-200 rounded-2xl p-5 mb-6">
          <h3 className="font-bold text-slate-800 mb-4">{editId ? 'Edit Record' : 'New Record'}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 mb-4">
            <div>
              <label className="text-sm font-medium text-slate-600 block mb-1">Type</label>
              <select
                value={form.type}
                onChange={e => setForm(f => ({ ...f, type: e.target.value }))}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm"
              >
                <option value="flight">Flight</option>
                <option value="train">Train</option>
                <option value="bus">Bus</option>
                <option value="cab">Cab</option>
                <option value="rental_car">Rental Car</option>
              </select>
            </div>
            <div>
              <label className="text-sm font-medium text-slate-600 block mb-1">Carrier Name</label>
              <input
                value={form.carrierName}
                onChange={e => setForm(f => ({ ...f, carrierName: e.target.value }))}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-600 block mb-1">Origin</label>
              <input
                value={form.origin}
                onChange={e => setForm(f => ({ ...f, origin: e.target.value }))}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-600 block mb-1">Destination</label>
              <input
                value={form.destination}
                onChange={e => setForm(f => ({ ...f, destination: e.target.value }))}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-600 block mb-1">Departure Time</label>
              <input
                type="datetime-local"
                value={form.departureTime}
                onChange={e => setForm(f => ({ ...f, departureTime: e.target.value }))}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-600 block mb-1">Arrival Time</label>
              <input
                type="datetime-local"
                value={form.arrivalTime}
                onChange={e => setForm(f => ({ ...f, arrivalTime: e.target.value }))}
                className="w-full border border-slate-200 rounded-xl px-3 py-2 outline-none focus:border-sky-400 text-sm"
              />
            </div>
            <div>
              <label className="text-sm font-medium text-slate-600 block mb-1">Price / Person ($)</label>
              <input
                type="number"
                value={form.pricePerPerson}
                onChange={e => setForm(f => ({ ...f, pricePerPerson: e.target.value }))}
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
                <th className="px-5 py-3 text-left">Type</th>
                <th className="px-5 py-3 text-left">Carrier</th>
                <th className="px-5 py-3 text-left hidden md:table-cell">Route</th>
                <th className="px-5 py-3 text-right">Price/Person</th>
                <th className="px-5 py-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-sky-50">
              {records.map(r => {
                const Icon = TYPE_ICON[r.type] || Plane
                return (
                  <tr key={r._id} className="hover:bg-sky-50/50 transition-colors">
                    <td className="px-5 py-4">
                      <span className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full ${TYPE_COLOR[r.type] || 'bg-slate-100 text-slate-700'}`}>
                        <Icon className="w-3 h-3" /> {r.type}
                      </span>
                    </td>
                    <td className="px-5 py-4 font-medium text-slate-800">{r.carrierName}</td>
                    <td className="px-5 py-4 text-slate-600 hidden md:table-cell">{r.origin} → {r.destination}</td>
                    <td className="px-5 py-4 text-right font-bold text-sky-600">${r.pricePerPerson}</td>
                    <td className="px-5 py-4">
                      <div className="flex justify-end gap-2">
                        <button
                          onClick={() => openEdit(r)}
                          className="p-1.5 text-slate-400 hover:text-sky-500 hover:bg-sky-50 rounded-lg transition-colors"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        <button
                          onClick={() => remove(r)}
                          className="p-1.5 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </td>
                  </tr>
                )
              })}
              {records.length === 0 && (
                <tr>
                  <td colSpan={5} className="px-5 py-10 text-center text-slate-400">
                    No records yet. Add one above.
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
