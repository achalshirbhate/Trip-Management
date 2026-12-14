import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'react-toastify'
import { useAuth } from '../../context/AuthContext'
import { User, Mail, Phone, Lock, Edit3, Save, Eye, EyeOff, Shield } from 'lucide-react'

export default function Profile() {
  const { user, login, token } = useAuth()
  const [editMode, setEditMode] = useState(false)
  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [pwLoading, setPwLoading] = useState(false)

  const { register: regProfile, handleSubmit: handleProfile, formState: { errors: profileErrors } } = useForm({
    defaultValues: { fullName: user?.fullName || '', phone: user?.phone || '' }
  })

  const { register: regPw, handleSubmit: handlePw, watch: watchPw, reset: resetPw, formState: { errors: pwErrors } } = useForm()
  const newPw = watchPw('newPassword')

  function onProfileSave(data) {
    const updated = { ...user, ...data }
    login(token, updated)
    setEditMode(false)
    toast.success('Profile updated successfully!')
  }

  async function onPasswordChange(data) {
    setPwLoading(true)
    await new Promise(r => setTimeout(r, 800))
    // Frontend-only demo validation
    toast.success('Password changed successfully!')
    resetPw()
    setPwLoading(false)
  }

  return (
    <div className="min-h-screen bg-sky-50/50 py-10">
      <div className="max-w-3xl mx-auto px-4">
        <h1 className="text-3xl font-bold text-slate-800 mb-8">My Profile</h1>

        {/* Avatar + name */}
        <div className="bg-white rounded-2xl border border-sky-100 shadow-sm p-6 mb-6 flex items-center gap-5">
          <div className="w-20 h-20 bg-sky-500 rounded-2xl flex items-center justify-center text-white text-3xl font-bold shrink-0">
            {user?.fullName?.[0]?.toUpperCase() || 'U'}
          </div>
          <div>
            <h2 className="text-2xl font-bold text-slate-800">{user?.fullName}</h2>
            <p className="text-slate-500 text-sm">{user?.email}</p>
            <span className={`inline-flex items-center gap-1 text-xs font-bold px-2 py-1 rounded-full mt-2 ${user?.role === 'admin' ? 'bg-purple-100 text-purple-700' : 'bg-sky-100 text-sky-700'}`}>
              <Shield className="w-3 h-3" /> {user?.role || 'user'}
            </span>
          </div>
        </div>

        {/* Profile info */}
        <div className="bg-white rounded-2xl border border-sky-100 shadow-sm p-6 mb-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="font-bold text-slate-800 text-lg">Personal Information</h2>
            {!editMode && (
              <button onClick={() => setEditMode(true)} className="flex items-center gap-2 text-sky-600 hover:text-sky-700 font-medium text-sm border border-sky-200 hover:bg-sky-50 px-3 py-2 rounded-lg transition-colors">
                <Edit3 className="w-4 h-4" /> Edit
              </button>
            )}
          </div>

          {editMode ? (
            <form onSubmit={handleProfile(onProfileSave)} className="space-y-5">
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input {...regProfile('fullName', { required: 'Name is required', minLength: { value: 2, message: 'Too short' } })} className={`w-full pl-10 pr-4 py-3 border rounded-xl outline-none text-sm ${profileErrors.fullName ? 'border-red-400' : 'border-slate-200 focus:border-sky-400'}`} />
                </div>
                {profileErrors.fullName && <p className="text-red-500 text-xs mt-1">{profileErrors.fullName.message}</p>}
              </div>
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Phone Number</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input {...regProfile('phone', { required: 'Phone is required', pattern: { value: /^\d{7,15}$/, message: 'Must be 7–15 digits' } })} className={`w-full pl-10 pr-4 py-3 border rounded-xl outline-none text-sm ${profileErrors.phone ? 'border-red-400' : 'border-slate-200 focus:border-sky-400'}`} />
                </div>
                {profileErrors.phone && <p className="text-red-500 text-xs mt-1">{profileErrors.phone.message}</p>}
              </div>
              <div className="flex gap-3">
                <button type="button" onClick={() => setEditMode(false)} className="flex-1 border-2 border-slate-200 text-slate-600 py-3 rounded-xl font-semibold hover:bg-slate-50 transition-colors">Cancel</button>
                <button type="submit" className="flex-1 bg-sky-500 hover:bg-sky-600 text-white py-3 rounded-xl font-semibold transition-colors flex items-center justify-center gap-2">
                  <Save className="w-4 h-4" /> Save Changes
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              {[
                { icon: User, label: 'Full Name', value: user?.fullName },
                { icon: Mail, label: 'Email Address', value: user?.email },
                { icon: Phone, label: 'Phone Number', value: user?.phone || 'Not set' },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center gap-4 p-4 bg-sky-50 rounded-xl">
                  <div className="w-9 h-9 bg-sky-100 rounded-lg flex items-center justify-center text-sky-600 shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 mb-0.5">{label}</p>
                    <p className="font-semibold text-slate-800">{value}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Change Password */}
        <div className="bg-white rounded-2xl border border-sky-100 shadow-sm p-6">
          <h2 className="font-bold text-slate-800 text-lg mb-6 flex items-center gap-2"><Lock className="w-5 h-5 text-sky-500" /> Change Password</h2>
          <form onSubmit={handlePw(onPasswordChange)} className="space-y-5">
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">Current Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input type={showCurrent ? 'text' : 'password'} {...regPw('currentPassword', { required: 'Current password is required' })} className={`w-full pl-10 pr-10 py-3 border rounded-xl outline-none text-sm ${pwErrors.currentPassword ? 'border-red-400' : 'border-slate-200 focus:border-sky-400'}`} />
                <button type="button" onClick={() => setShowCurrent(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">{showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
              </div>
              {pwErrors.currentPassword && <p className="text-red-500 text-xs mt-1">{pwErrors.currentPassword.message}</p>}
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">New Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input type={showNew ? 'text' : 'password'} {...regPw('newPassword', { required: 'Required', minLength: { value: 8, message: 'Min 8 characters' } })} className={`w-full pl-10 pr-10 py-3 border rounded-xl outline-none text-sm ${pwErrors.newPassword ? 'border-red-400' : 'border-slate-200 focus:border-sky-400'}`} />
                <button type="button" onClick={() => setShowNew(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">{showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}</button>
              </div>
              {pwErrors.newPassword && <p className="text-red-500 text-xs mt-1">{pwErrors.newPassword.message}</p>}
            </div>
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">Confirm New Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input type="password" {...regPw('confirmPassword', { required: 'Required', validate: v => v === newPw || 'Passwords do not match' })} className={`w-full pl-10 pr-4 py-3 border rounded-xl outline-none text-sm ${pwErrors.confirmPassword ? 'border-red-400' : 'border-slate-200 focus:border-sky-400'}`} />
              </div>
              {pwErrors.confirmPassword && <p className="text-red-500 text-xs mt-1">{pwErrors.confirmPassword.message}</p>}
            </div>
            <button type="submit" disabled={pwLoading} className="w-full bg-sky-500 hover:bg-sky-600 disabled:bg-sky-300 text-white font-semibold py-3 rounded-xl transition-colors">
              {pwLoading ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
