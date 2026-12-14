import { useState } from 'react'
import { Users, CheckCircle, XCircle, Shield, User } from 'lucide-react'
import { toast } from 'react-toastify'

const MOCK_USERS = [
  { id: 'u1', fullName: 'Sarah Johnson', email: 'sarah@example.com', phone: '5551234567', role: 'user', isActive: true, createdAt: '2025-01-15' },
  { id: 'u2', fullName: 'Marco Rossi', email: 'marco@example.com', phone: '5559876543', role: 'user', isActive: true, createdAt: '2025-02-01' },
  { id: 'u3', fullName: 'Aisha Rahman', email: 'aisha@example.com', phone: '5555551234', role: 'user', isActive: false, createdAt: '2025-02-20' },
  { id: 'u4', fullName: 'Admin User', email: 'admin@demo.com', phone: '5550000000', role: 'admin', isActive: true, createdAt: '2024-12-01' },
  { id: 'u5', fullName: 'Emily Chen', email: 'emily@example.com', phone: '5557778888', role: 'user', isActive: true, createdAt: '2025-03-10' },
  { id: 'u6', fullName: 'James Mitchell', email: 'james@example.com', phone: '5553334444', role: 'user', isActive: true, createdAt: '2025-04-05' },
]

export default function AdminUsers() {
  const [users, setUsers] = useState(MOCK_USERS)

  function toggleStatus(id) {
    setUsers(us => us.map(u => u.id === id ? { ...u, isActive: !u.isActive } : u))
    const user = users.find(u => u.id === id)
    toast.success(`User ${user?.isActive ? 'deactivated' : 'activated'} successfully`)
  }

  return (
    <div className="p-6">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-slate-800">Users</h1>
        <p className="text-slate-500 text-sm mt-1">{users.length} registered users · {users.filter(u => u.isActive).length} active</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 mb-6">
        {[
          { label: 'Total Users', value: users.length, color: 'text-sky-600' },
          { label: 'Active', value: users.filter(u => u.isActive).length, color: 'text-green-600' },
          { label: 'Inactive', value: users.filter(u => !u.isActive).length, color: 'text-red-500' },
          { label: 'Admins', value: users.filter(u => u.role === 'admin').length, color: 'text-purple-600' },
        ].map(({ label, value, color }) => (
          <div key={label} className="bg-white rounded-xl border border-sky-100 shadow-sm p-4">
            <div className={`text-2xl font-bold ${color}`}>{value}</div>
            <div className="text-slate-500 text-xs mt-1">{label}</div>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-sky-100 shadow-sm overflow-hidden">
        <table className="w-full text-sm">
          <thead className="bg-sky-50 text-slate-500 text-xs uppercase">
            <tr>
              <th className="px-5 py-3 text-left">User</th>
              <th className="px-5 py-3 text-left hidden md:table-cell">Email</th>
              <th className="px-5 py-3 text-left hidden lg:table-cell">Joined</th>
              <th className="px-5 py-3 text-left">Role</th>
              <th className="px-5 py-3 text-left">Status</th>
              <th className="px-5 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-sky-50">
            {users.map(u => (
              <tr key={u.id} className="hover:bg-sky-50/50 transition-colors">
                <td className="px-5 py-4">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 bg-sky-100 rounded-full flex items-center justify-center text-sky-600 font-bold text-sm">{u.fullName[0]}</div>
                    <span className="font-medium text-slate-800">{u.fullName}</span>
                  </div>
                </td>
                <td className="px-5 py-4 text-slate-500 hidden md:table-cell">{u.email}</td>
                <td className="px-5 py-4 text-slate-500 hidden lg:table-cell">{new Date(u.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })}</td>
                <td className="px-5 py-4">
                  <span className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full ${u.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-sky-100 text-sky-700'}`}>
                    {u.role === 'admin' ? <Shield className="w-3 h-3" /> : <User className="w-3 h-3" />} {u.role}
                  </span>
                </td>
                <td className="px-5 py-4">
                  <span className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full ${u.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-600'}`}>
                    {u.isActive ? <CheckCircle className="w-3 h-3" /> : <XCircle className="w-3 h-3" />} {u.isActive ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="px-5 py-4 text-right">
                  {u.role !== 'admin' && (
                    <button onClick={() => toggleStatus(u.id)} className={`text-xs font-semibold px-3 py-1.5 rounded-lg transition-colors ${u.isActive ? 'bg-red-50 text-red-600 hover:bg-red-100' : 'bg-green-50 text-green-600 hover:bg-green-100'}`}>
                      {u.isActive ? 'Deactivate' : 'Activate'}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}
