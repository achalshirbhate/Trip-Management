import { useState, useEffect, useCallback } from 'react'
import {
  Plane,
  Hotel,
  Search,
  Loader2,
  AlertCircle,
  Eye,
  X,
  ChevronLeft,
  ChevronRight,
  BookOpen,
} from 'lucide-react'
import { toast } from 'react-toastify'
import { adminAPI } from '../../api/index'

const STATUS_STYLE = {
  paid: 'bg-green-100 text-green-700',
  confirmed: 'bg-emerald-100 text-emerald-700',
  pending: 'bg-amber-100 text-amber-700',
  cancelled: 'bg-red-100 text-red-700',
}

const PAYMENT_STYLE = {
  paid: 'bg-emerald-50 text-emerald-700 border-emerald-200',
  pending: 'bg-amber-50 text-amber-700 border-amber-200',
  unpaid: 'bg-slate-100 text-slate-600 border-slate-200',
  failed: 'bg-red-50 text-red-700 border-red-200',
  refunded: 'bg-purple-50 text-purple-700 border-purple-200',
}

function formatDate(dateStr) {
  if (!dateStr) return '—'
  return new Date(dateStr).toLocaleDateString('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    timeZone: 'UTC',
  })
}

export default function AdminBookings() {
  const [bookings, setBookings] = useState([])
  const [counts, setCounts] = useState({ total: 0, paid: 0, confirmed: 0, pending: 0, cancelled: 0 })
  const [pagination, setPagination] = useState({ total: 0, page: 1, limit: 15, pages: 1 })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)

  const [statusFilter, setStatusFilter] = useState('all')
  const [paymentFilter, setPaymentFilter] = useState('')
  const [typeFilter, setTypeFilter] = useState('')
  const [searchInput, setSearchInput] = useState('')
  const [q, setQ] = useState('')
  const [page, setPage] = useState(1)
  const [updatingId, setUpdatingId] = useState(null)

  // Detail modal
  const [detailBooking, setDetailBooking] = useState(null)
  const [detailLoading, setDetailLoading] = useState(false)

  const fetchBookings = useCallback(async () => {
    setLoading(true)
    setError(null)
    try {
      const res = await adminAPI.getBookings({
        page,
        limit: 15,
        ...(statusFilter !== 'all' ? { status: statusFilter } : {}),
        ...(paymentFilter ? { paymentStatus: paymentFilter } : {}),
        ...(typeFilter ? { bookingType: typeFilter } : {}),
        ...(q ? { q } : {}),
      })
      setBookings(res.data?.data ?? [])
      if (res.data?.counts) setCounts(res.data.counts)
      if (res.data?.pagination) setPagination(res.data.pagination)
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to load bookings.')
      setBookings([])
    } finally {
      setLoading(false)
    }
  }, [page, statusFilter, paymentFilter, typeFilter, q])

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const res = await adminAPI.getBookings({
          page,
          limit: 15,
          ...(statusFilter !== 'all' ? { status: statusFilter } : {}),
          ...(paymentFilter ? { paymentStatus: paymentFilter } : {}),
          ...(typeFilter ? { bookingType: typeFilter } : {}),
          ...(q ? { q } : {}),
        })
        if (!active) return
        setBookings(res.data?.data ?? [])
        if (res.data?.counts) setCounts(res.data.counts)
        if (res.data?.pagination) setPagination(res.data.pagination)
      } catch (err) {
        if (!active) return
        setError(err.response?.data?.message || 'Failed to load bookings.')
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => { active = false }
  }, [page, statusFilter, paymentFilter, typeFilter, q])

  function handleSearchSubmit(e) {
    e.preventDefault()
    setPage(1)
    setLoading(true)
    setQ(searchInput.trim())
  }

  async function updateStatus(booking, newStatus) {
    setUpdatingId(booking._id)
    try {
      const res = await adminAPI.updateBookingStatus(booking._id, { status: newStatus })
      const updated = res.data?.data
      if (updated) {
        setBookings((bs) => bs.map((b) => (b._id === booking._id ? updated : b)))
      }
      toast.success('Booking status updated!')
      // Refresh counts cleanly
      adminAPI.getBookings({ page, limit: 15, ...(statusFilter !== 'all' ? { status: statusFilter } : {}) })
        .then((r) => { if (r.data?.counts) setCounts(r.data.counts) })
        .catch(() => {})
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to update booking status.')
    } finally {
      setUpdatingId(null)
    }
  }

  async function openDetail(booking) {
    setDetailBooking(booking)
    setDetailLoading(true)
    try {
      const res = await adminAPI.getBookingById(booking._id)
      setDetailBooking(res.data?.data ?? booking)
    } catch {
      // Keep row data if detail call fails
    } finally {
      setDetailLoading(false)
    }
  }

  function bookingName(b) {
    if (b.bookingType === 'hotel') return b.hotelId?.name || 'Hotel Booking'
    const t = b.transportationId
    return t ? `${t.carrierName} (${t.origin} → ${t.destination})` : 'Transportation Booking'
  }

  const tabs = [
    { key: 'all', count: counts.total },
    { key: 'paid', count: counts.paid },
    { key: 'confirmed', count: counts.confirmed },
    { key: 'pending', count: counts.pending },
    { key: 'cancelled', count: counts.cancelled },
  ]

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">All Bookings</h1>
        <p className="text-slate-500 text-sm mt-1">{counts.total} total bookings</p>
      </div>

      {/* Status tabs */}
      <div className="flex gap-2 mb-4 flex-wrap">
        {tabs.map(({ key, count }) => (
          <button
            key={key}
            onClick={() => { setStatusFilter(key); setPage(1); setLoading(true) }}
            className={`px-4 py-2 rounded-xl font-medium text-sm capitalize transition-colors ${
              statusFilter === key
                ? 'bg-sky-500 text-white shadow-sm'
                : 'bg-white text-slate-500 border border-slate-200 hover:border-sky-300'
            }`}
          >
            {key} ({count})
          </button>
        ))}
      </div>

      {/* Search & secondary filters */}
      <form
        onSubmit={handleSearchSubmit}
        className="bg-white rounded-2xl border border-sky-100 shadow-sm p-4 mb-6 grid grid-cols-1 sm:grid-cols-4 gap-3"
      >
        <div className="sm:col-span-2 relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
          <input
            value={searchInput}
            onChange={(e) => setSearchInput(e.target.value)}
            placeholder="Search confirmation #, customer, hotel, or carrier..."
            className="w-full pl-9 pr-3 py-2 border border-slate-200 rounded-xl text-sm outline-none focus:border-sky-400"
          />
        </div>
        <select
          value={typeFilter}
          onChange={(e) => { setTypeFilter(e.target.value); setPage(1); setLoading(true) }}
          className="border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-sky-400 bg-white"
        >
          <option value="">All Types</option>
          <option value="hotel">Hotel</option>
          <option value="transportation">Transportation</option>
        </select>
        <div className="flex gap-2">
          <select
            value={paymentFilter}
            onChange={(e) => { setPaymentFilter(e.target.value); setPage(1); setLoading(true) }}
            className="flex-1 border border-slate-200 rounded-xl px-3 py-2 text-sm outline-none focus:border-sky-400 bg-white"
          >
            <option value="">All Payment States</option>
            <option value="paid">Paid</option>
            <option value="unpaid">Unpaid</option>
            <option value="pending">Pending</option>
            <option value="failed">Failed</option>
          </select>
          <button
            type="submit"
            className="bg-sky-500 hover:bg-sky-600 text-white font-semibold px-4 py-2 rounded-xl text-sm"
          >
            Search
          </button>
        </div>
      </form>

      {loading && (
        <div className="flex justify-center py-16">
          <Loader2 className="w-8 h-8 text-sky-400 animate-spin" />
        </div>
      )}

      {error && !loading && (
        <div className="bg-red-50 border border-red-200 rounded-2xl p-6 text-center">
          <AlertCircle className="w-10 h-10 text-red-400 mx-auto mb-2" />
          <p className="text-red-700 font-medium mb-4">{error}</p>
          <button
            onClick={fetchBookings}
            className="bg-red-600 hover:bg-red-700 text-white text-sm font-medium px-5 py-2 rounded-xl"
          >
            Retry
          </button>
        </div>
      )}

      {!loading && !error && (
        <>
          <div className="bg-white rounded-2xl border border-sky-100 shadow-sm overflow-hidden">
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead className="bg-sky-50 text-slate-500 text-xs uppercase">
                  <tr>
                    <th className="px-5 py-3 text-left">Customer</th>
                    <th className="px-5 py-3 text-left">Booking</th>
                    <th className="px-5 py-3 text-left hidden md:table-cell">Type</th>
                    <th className="px-5 py-3 text-left hidden lg:table-cell">Travel Date</th>
                    <th className="px-5 py-3 text-right hidden sm:table-cell">Amount</th>
                    <th className="px-5 py-3 text-left">Status</th>
                    <th className="px-5 py-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-sky-50">
                  {bookings.map((b) => (
                    <tr key={b._id} className="hover:bg-sky-50/50 transition-colors">
                      <td className="px-5 py-4">
                        <div className="font-medium text-slate-800">{b.userId?.fullName || 'Unknown'}</div>
                        <div className="text-xs text-slate-400">{b.userId?.email}</div>
                      </td>
                      <td className="px-5 py-4 max-w-xs">
                        <div className="text-slate-700 font-medium truncate">{bookingName(b)}</div>
                        {b.confirmationNumber && (
                          <div className="text-xs text-sky-600 font-mono">#{b.confirmationNumber}</div>
                        )}
                      </td>
                      <td className="px-5 py-4 hidden md:table-cell">
                        <span
                          className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full capitalize ${
                            b.bookingType === 'hotel' ? 'bg-purple-100 text-purple-700' : 'bg-sky-100 text-sky-700'
                          }`}
                        >
                          {b.bookingType === 'hotel' ? <Hotel className="w-3 h-3" /> : <Plane className="w-3 h-3" />}
                          {b.bookingType}
                        </span>
                      </td>
                      <td className="px-5 py-4 text-slate-500 hidden lg:table-cell">
                        {formatDate(b.travelDate || b.checkIn)}
                      </td>
                      <td className="px-5 py-4 text-right font-bold text-sky-600 hidden sm:table-cell">
                        ${Number(b.totalPrice || 0).toLocaleString()}
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex flex-col gap-1 items-start">
                          <span
                            className={`text-xs font-bold px-2 py-0.5 rounded-full capitalize ${
                              STATUS_STYLE[b.status] || 'bg-slate-100 text-slate-700'
                            }`}
                          >
                            {b.status}
                          </span>
                          <span
                            className={`text-[11px] font-medium px-2 py-0.5 rounded-full border capitalize ${
                              PAYMENT_STYLE[b.paymentStatus] || PAYMENT_STYLE.unpaid
                            }`}
                          >
                            Pay: {b.paymentStatus}
                          </span>
                        </div>
                      </td>
                      <td className="px-5 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            onClick={() => openDetail(b)}
                            aria-label={`View booking ${b.confirmationNumber || b._id}`}
                            className="p-1.5 text-slate-400 hover:text-sky-600 hover:bg-sky-50 rounded-lg transition-colors"
                          >
                            <Eye className="w-4 h-4" />
                          </button>
                          <select
                            value={b.status}
                            disabled={updatingId === b._id}
                            onChange={(e) => updateStatus(b, e.target.value)}
                            className="text-xs border border-slate-200 rounded-lg px-2 py-1.5 outline-none focus:border-sky-400 text-slate-700 cursor-pointer bg-white"
                          >
                            <option value="paid">paid</option>
                            <option value="confirmed">confirmed</option>
                            <option value="pending">pending</option>
                            <option value="cancelled">cancelled</option>
                          </select>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {bookings.length === 0 && (
                    <tr>
                      <td colSpan={7} className="px-5 py-12 text-center text-slate-400">
                        <BookOpen className="w-10 h-10 text-sky-200 mx-auto mb-2" />
                        No bookings match the selected filters.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {pagination.pages > 1 && (
            <div className="flex items-center justify-center gap-3 mt-6">
              <button
                onClick={() => { setPage((p) => Math.max(1, p - 1)); setLoading(true) }}
                disabled={page <= 1}
                className="flex items-center gap-1 px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:border-sky-400 disabled:opacity-40 text-sm font-medium"
              >
                <ChevronLeft className="w-4 h-4" /> Previous
              </button>
              <span className="text-sm text-slate-600 font-medium">
                Page {page} of {pagination.pages}
              </span>
              <button
                onClick={() => { setPage((p) => Math.min(pagination.pages, p + 1)); setLoading(true) }}
                disabled={page >= pagination.pages}
                className="flex items-center gap-1 px-4 py-2 rounded-xl border border-slate-200 bg-white text-slate-600 hover:border-sky-400 disabled:opacity-40 text-sm font-medium"
              >
                Next <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          )}
        </>
      )}

      {/* Booking Detail Modal */}
      {detailBooking && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl border border-sky-100 shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto p-6">
            <div className="flex items-start justify-between mb-4">
              <div>
                <h2 className="text-lg font-bold text-slate-800">Booking Details</h2>
                <p className="text-xs font-mono text-sky-600">
                  #{detailBooking.confirmationNumber || detailBooking._id}
                </p>
              </div>
              <button
                onClick={() => setDetailBooking(null)}
                className="p-1.5 text-slate-400 hover:text-slate-600 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {detailLoading ? (
              <div className="flex justify-center py-8">
                <Loader2 className="w-6 h-6 text-sky-500 animate-spin" />
              </div>
            ) : (
              <div className="space-y-4 text-sm">
                <div className="bg-sky-50 rounded-xl p-4 space-y-2">
                  <div className="flex justify-between"><span className="text-slate-500">Customer</span><span className="font-semibold">{detailBooking.userId?.fullName}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Email</span><span>{detailBooking.userId?.email}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Type</span><span className="capitalize font-medium">{detailBooking.bookingType}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Item</span><span className="font-medium text-right">{bookingName(detailBooking)}</span></div>
                  {detailBooking.bookingType === 'hotel' ? (
                    <>
                      <div className="flex justify-between"><span className="text-slate-500">Check-in</span><span>{formatDate(detailBooking.checkIn)}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">Check-out</span><span>{formatDate(detailBooking.checkOut)}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">Guests</span><span>{detailBooking.guests}</span></div>
                    </>
                  ) : (
                    <>
                      <div className="flex justify-between"><span className="text-slate-500">Departure</span><span>{formatDate(detailBooking.travelDate)}</span></div>
                      <div className="flex justify-between"><span className="text-slate-500">Travelers</span><span>{detailBooking.travelers}</span></div>
                    </>
                  )}
                  <div className="flex justify-between"><span className="text-slate-500">Booking Status</span><span className="capitalize font-bold">{detailBooking.status}</span></div>
                  <div className="flex justify-between"><span className="text-slate-500">Payment Status</span><span className="capitalize font-bold">{detailBooking.paymentStatus}</span></div>
                  <div className="flex justify-between border-t border-sky-100 pt-2 font-bold text-base">
                    <span>Total Price</span>
                    <span className="text-sky-600">${Number(detailBooking.totalPrice || 0).toLocaleString()}</span>
                  </div>
                </div>

                {detailBooking.payments?.length > 0 && (
                  <div>
                    <h3 className="font-semibold text-slate-700 text-xs uppercase tracking-wider mb-2">
                      Payment History
                    </h3>
                    <div className="space-y-2">
                      {detailBooking.payments.map((p) => (
                        <div key={p._id} className="border border-slate-100 rounded-xl p-3 text-xs flex justify-between items-center">
                          <div>
                            <p className="font-mono font-semibold text-slate-700">{p.confirmationNumber}</p>
                            <p className="text-slate-400 font-mono">{p.transactionRef} {p.cardLastFour ? `• •••• ${p.cardLastFour}` : ''}</p>
                          </div>
                          <div className="text-right">
                            <p className="font-bold text-slate-800">${Number(p.amount).toLocaleString()}</p>
                            <p className="capitalize font-medium text-sky-600">{p.status}</p>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}
