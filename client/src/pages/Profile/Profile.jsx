import { useState, useEffect } from 'react'
import { useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { toast } from 'react-toastify'
import {
  User,
  Mail,
  Phone,
  Lock,
  Edit3,
  Save,
  Eye,
  EyeOff,
  Shield,
  Loader2,
  AlertCircle,
  Bookmark,
  Trash2,
  MapPin,
} from 'lucide-react'
import { useAuth } from '../../context/AuthContext'
import { userAPI } from '../../api/index'

export default function Profile() {
  const navigate = useNavigate()
  const { user, updateUser } = useAuth()

  const [profile, setProfile] = useState(user)
  const [savedDestinations, setSavedDestinations] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState(null)

  const [editMode, setEditMode] = useState(false)
  const [profileSaving, setProfileSaving] = useState(false)
  const [profileError, setProfileError] = useState(null)

  const [showCurrent, setShowCurrent] = useState(false)
  const [showNew, setShowNew] = useState(false)
  const [pwLoading, setPwLoading] = useState(false)
  const [pwError, setPwError] = useState(null)
  const [pwSuccess, setPwSuccess] = useState(false)
  const [removingDestId, setRemovingDestId] = useState(null)

  const {
    register: regProfile,
    handleSubmit: handleProfile,
    reset: resetProfile,
    formState: { errors: profileErrors },
  } = useForm({
    defaultValues: {
      fullName: user?.fullName || '',
      email: user?.email || '',
      phone: user?.phone || '',
    },
  })

  const {
    register: regPw,
    handleSubmit: handlePw,
    watch: watchPw,
    reset: resetPw,
    formState: { errors: pwErrors },
  } = useForm()
  const newPw = watchPw('newPassword')

  async function reloadProfile() {
    setLoading(true)
    setLoadError(null)
    try {
      const [profRes, savedRes] = await Promise.all([
        userAPI.getProfile(),
        userAPI.getSavedDestinations().catch(() => ({ data: { data: [] } })),
      ])
      const fresh = profRes.data?.user || profRes.data?.data
      setProfile(fresh)
      updateUser(fresh)
      resetProfile({
        fullName: fresh?.fullName || '',
        email: fresh?.email || '',
        phone: fresh?.phone || '',
      })
      setSavedDestinations(savedRes.data?.data ?? [])
    } catch (err) {
      setLoadError(err.response?.data?.message || 'Failed to load profile.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    let active = true
    ;(async () => {
      try {
        const [profRes, savedRes] = await Promise.all([
          userAPI.getProfile(),
          userAPI.getSavedDestinations().catch(() => ({ data: { data: [] } })),
        ])
        if (!active) return
        const fresh = profRes.data?.user || profRes.data?.data
        setProfile(fresh)
        updateUser(fresh)
        resetProfile({
          fullName: fresh?.fullName || '',
          email: fresh?.email || '',
          phone: fresh?.phone || '',
        })
        setSavedDestinations(savedRes.data?.data ?? [])
      } catch (err) {
        if (!active) return
        setLoadError(err.response?.data?.message || 'Failed to load profile.')
      } finally {
        if (active) setLoading(false)
      }
    })()
    return () => { active = false }
  }, []) // eslint-disable-line react-hooks/exhaustive-deps

  function startEdit() {
    setProfileError(null)
    resetProfile({
      fullName: profile?.fullName || '',
      email: profile?.email || '',
      phone: profile?.phone || '',
    })
    setEditMode(true)
  }

  async function onProfileSave(data) {
    setProfileSaving(true)
    setProfileError(null)
    try {
      const res = await userAPI.updateProfile({
        fullName: data.fullName.trim(),
        email: data.email.trim(),
        phone: data.phone.trim(),
      })
      const updated = res.data?.user || res.data?.data
      setProfile(updated)
      updateUser(updated)
      resetProfile({
        fullName: updated?.fullName || '',
        email: updated?.email || '',
        phone: updated?.phone || '',
      })
      setEditMode(false)
      toast.success('Profile updated successfully!')
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to update profile.'
      setProfileError(msg)
      toast.error(msg)
    } finally {
      setProfileSaving(false)
    }
  }

  async function onPasswordChange(data) {
    setPwLoading(true)
    setPwError(null)
    setPwSuccess(false)
    try {
      await userAPI.changePassword({
        currentPassword: data.currentPassword,
        newPassword: data.newPassword,
        confirmPassword: data.confirmPassword,
      })
      toast.success('Password changed successfully!')
      setPwSuccess(true)
      resetPw()
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to change password.'
      setPwError(msg)
      toast.error(msg)
    } finally {
      setPwLoading(false)
    }
  }

  async function handleRemoveSaved(destId) {
    setRemovingDestId(destId)
    try {
      const res = await userAPI.removeSavedDestination(destId)
      setSavedDestinations(res.data?.data ?? [])
      if (res.data?.user) {
        setProfile(res.data.user)
        updateUser(res.data.user)
      }
      toast.success('Removed from saved destinations')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to remove destination.')
    } finally {
      setRemovingDestId(null)
    }
  }

  if (loading) {
    return (
      <div className="min-h-screen bg-sky-50/50 flex items-center justify-center">
        <Loader2 className="w-10 h-10 text-sky-500 animate-spin" />
      </div>
    )
  }

  if (loadError && !profile) {
    return (
      <div className="min-h-screen bg-sky-50/50 flex items-center justify-center px-4">
        <div className="bg-white rounded-2xl border border-sky-100 p-8 max-w-md w-full text-center">
          <AlertCircle className="w-12 h-12 text-red-400 mx-auto mb-3" />
          <h2 className="text-xl font-bold text-slate-800 mb-2">Unable to load profile</h2>
          <p className="text-slate-500 text-sm mb-6">{loadError}</p>
          <button
            onClick={reloadProfile}
            className="bg-sky-500 hover:bg-sky-600 text-white font-medium px-5 py-2.5 rounded-xl"
          >
            Retry
          </button>
        </div>
      </div>
    )
  }

  const displayUser = profile || user

  return (
    <div className="min-h-screen bg-sky-50/50 py-10">
      <div className="max-w-3xl mx-auto px-4">
        <h1 className="text-3xl font-bold text-slate-800 mb-8">My Profile</h1>

        {/* Avatar + name */}
        <div className="bg-white rounded-2xl border border-sky-100 shadow-sm p-6 mb-6 flex items-center gap-5">
          <div className="w-20 h-20 bg-sky-500 rounded-2xl flex items-center justify-center text-white text-3xl font-bold shrink-0">
            {displayUser?.fullName?.[0]?.toUpperCase() || 'U'}
          </div>
          <div className="min-w-0">
            <h2 className="text-2xl font-bold text-slate-800 truncate">{displayUser?.fullName}</h2>
            <p className="text-slate-500 text-sm truncate">{displayUser?.email}</p>
            <div className="flex items-center gap-3 flex-wrap mt-2">
              <span
                className={`inline-flex items-center gap-1 text-xs font-bold px-2.5 py-1 rounded-full ${
                  displayUser?.role === 'admin'
                    ? 'bg-purple-100 text-purple-700'
                    : 'bg-sky-100 text-sky-700'
                }`}
              >
                <Shield className="w-3 h-3" /> {displayUser?.role || 'user'}
              </span>
              {displayUser?.createdAt && (
                <span className="text-xs text-slate-400">
                  Member since{' '}
                  {new Date(displayUser.createdAt).toLocaleDateString('en-US', {
                    month: 'short',
                    year: 'numeric',
                  })}
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Profile info */}
        <div className="bg-white rounded-2xl border border-sky-100 shadow-sm p-6 mb-6">
          <div className="flex justify-between items-center mb-6">
            <h2 className="font-bold text-slate-800 text-lg">Personal Information</h2>
            {!editMode && (
              <button
                onClick={startEdit}
                className="flex items-center gap-2 text-sky-600 hover:text-sky-700 font-medium text-sm border border-sky-200 hover:bg-sky-50 px-3 py-2 rounded-lg transition-colors"
              >
                <Edit3 className="w-4 h-4" /> Edit
              </button>
            )}
          </div>

          {editMode ? (
            <form onSubmit={handleProfile(onProfileSave)} className="space-y-5">
              {profileError && (
                <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm">
                  {profileError}
                </div>
              )}
              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    {...regProfile('fullName', {
                      required: 'Name is required',
                      minLength: { value: 2, message: 'Must be at least 2 characters' },
                    })}
                    className={`w-full pl-10 pr-4 py-3 border rounded-xl outline-none text-sm ${
                      profileErrors.fullName ? 'border-red-400' : 'border-slate-200 focus:border-sky-400'
                    }`}
                  />
                </div>
                {profileErrors.fullName && (
                  <p className="text-red-500 text-xs mt-1">{profileErrors.fullName.message}</p>
                )}
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Email Address</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    type="email"
                    {...regProfile('email', {
                      required: 'Email is required',
                      pattern: { value: /^\S+@\S+\.\S+$/, message: 'Enter a valid email address' },
                    })}
                    className={`w-full pl-10 pr-4 py-3 border rounded-xl outline-none text-sm ${
                      profileErrors.email ? 'border-red-400' : 'border-slate-200 focus:border-sky-400'
                    }`}
                  />
                </div>
                {profileErrors.email && (
                  <p className="text-red-500 text-xs mt-1">{profileErrors.email.message}</p>
                )}
              </div>

              <div>
                <label className="text-sm font-medium text-slate-700 block mb-1">Phone Number</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                  <input
                    {...regProfile('phone', {
                      required: 'Phone is required',
                      pattern: { value: /^\d{7,15}$/, message: 'Must be 7–15 digits' },
                    })}
                    className={`w-full pl-10 pr-4 py-3 border rounded-xl outline-none text-sm ${
                      profileErrors.phone ? 'border-red-400' : 'border-slate-200 focus:border-sky-400'
                    }`}
                  />
                </div>
                {profileErrors.phone && (
                  <p className="text-red-500 text-xs mt-1">{profileErrors.phone.message}</p>
                )}
              </div>

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => { setEditMode(false); setProfileError(null) }}
                  disabled={profileSaving}
                  className="flex-1 border-2 border-slate-200 text-slate-600 py-3 rounded-xl font-semibold hover:bg-slate-50 transition-colors"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={profileSaving}
                  className="flex-1 bg-sky-500 hover:bg-sky-600 disabled:bg-sky-300 text-white py-3 rounded-xl font-semibold transition-colors flex items-center justify-center gap-2"
                >
                  {profileSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                  {profileSaving ? 'Saving...' : 'Save Changes'}
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-4">
              {[
                { icon: User, label: 'Full Name', value: displayUser?.fullName },
                { icon: Mail, label: 'Email Address', value: displayUser?.email },
                { icon: Phone, label: 'Phone Number', value: displayUser?.phone || 'Not set' },
              ].map(({ icon: Icon, label, value }) => (
                <div key={label} className="flex items-center gap-4 p-4 bg-sky-50 rounded-xl">
                  <div className="w-9 h-9 bg-sky-100 rounded-lg flex items-center justify-center text-sky-600 shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500 mb-0.5">{label}</p>
                    <p className="font-semibold text-slate-800 truncate">{value}</p>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Saved Destinations */}
        <div className="bg-white rounded-2xl border border-sky-100 shadow-sm p-6 mb-6">
          <div className="flex justify-between items-center mb-4">
            <h2 className="font-bold text-slate-800 text-lg flex items-center gap-2">
              <Bookmark className="w-5 h-5 text-sky-500" /> Saved Destinations ({savedDestinations.length})
            </h2>
            <button
              onClick={() => navigate('/explore')}
              className="text-sky-600 hover:text-sky-700 text-sm font-medium"
            >
              Explore More
            </button>
          </div>
          {savedDestinations.length === 0 ? (
            <p className="text-slate-500 text-sm">
              You haven&apos;t saved any destinations yet. Bookmark places while exploring!
            </p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {savedDestinations.map((dest) => (
                <div
                  key={dest._id}
                  className="flex items-center justify-between gap-3 p-3 bg-sky-50/70 border border-sky-100 rounded-xl"
                >
                  <button
                    onClick={() => navigate(`/destinations/${dest._id}`)}
                    className="flex items-center gap-3 min-w-0 text-left flex-1"
                  >
                    <div className="w-10 h-10 bg-sky-100 rounded-lg flex items-center justify-center text-sky-600 shrink-0">
                      <MapPin className="w-5 h-5" />
                    </div>
                    <div className="min-w-0">
                      <p className="font-semibold text-slate-800 text-sm truncate">{dest.name}</p>
                      <p className="text-xs text-slate-500 truncate">{dest.country}</p>
                    </div>
                  </button>
                  <button
                    onClick={() => handleRemoveSaved(dest._id)}
                    disabled={removingDestId === dest._id}
                    aria-label={`Remove ${dest.name}`}
                    className="p-2 text-slate-400 hover:text-red-500 hover:bg-red-50 rounded-lg transition-colors shrink-0"
                  >
                    {removingDestId === dest._id ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <Trash2 className="w-4 h-4" />
                    )}
                  </button>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Change Password */}
        <div className="bg-white rounded-2xl border border-sky-100 shadow-sm p-6">
          <h2 className="font-bold text-slate-800 text-lg mb-6 flex items-center gap-2">
            <Lock className="w-5 h-5 text-sky-500" /> Change Password
          </h2>

          {pwError && (
            <div className="bg-red-50 border border-red-200 text-red-700 rounded-xl p-3 text-sm mb-4">
              {pwError}
            </div>
          )}
          {pwSuccess && (
            <div className="bg-green-50 border border-green-200 text-green-700 rounded-xl p-3 text-sm mb-4">
              Your password has been updated securely.
            </div>
          )}

          <form onSubmit={handlePw(onPasswordChange)} className="space-y-5">
            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">Current Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type={showCurrent ? 'text' : 'password'}
                  {...regPw('currentPassword', { required: 'Current password is required' })}
                  className={`w-full pl-10 pr-10 py-3 border rounded-xl outline-none text-sm ${
                    pwErrors.currentPassword ? 'border-red-400' : 'border-slate-200 focus:border-sky-400'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowCurrent((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  {showCurrent ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {pwErrors.currentPassword && (
                <p className="text-red-500 text-xs mt-1">{pwErrors.currentPassword.message}</p>
              )}
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">New Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type={showNew ? 'text' : 'password'}
                  {...regPw('newPassword', {
                    required: 'New password is required',
                    minLength: { value: 8, message: 'Min 8 characters' },
                  })}
                  className={`w-full pl-10 pr-10 py-3 border rounded-xl outline-none text-sm ${
                    pwErrors.newPassword ? 'border-red-400' : 'border-slate-200 focus:border-sky-400'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowNew((s) => !s)}
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400"
                >
                  {showNew ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {pwErrors.newPassword && (
                <p className="text-red-500 text-xs mt-1">{pwErrors.newPassword.message}</p>
              )}
            </div>

            <div>
              <label className="text-sm font-medium text-slate-700 block mb-1">Confirm New Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="password"
                  {...regPw('confirmPassword', {
                    required: 'Please confirm your new password',
                    validate: (v) => v === newPw || 'Passwords do not match',
                  })}
                  className={`w-full pl-10 pr-4 py-3 border rounded-xl outline-none text-sm ${
                    pwErrors.confirmPassword ? 'border-red-400' : 'border-slate-200 focus:border-sky-400'
                  }`}
                />
              </div>
              {pwErrors.confirmPassword && (
                <p className="text-red-500 text-xs mt-1">{pwErrors.confirmPassword.message}</p>
              )}
            </div>

            <button
              type="submit"
              disabled={pwLoading}
              className="w-full bg-sky-500 hover:bg-sky-600 disabled:bg-sky-300 text-white font-semibold py-3 rounded-xl transition-colors flex items-center justify-center gap-2"
            >
              {pwLoading ? <Loader2 className="w-4 h-4 animate-spin" /> : null}
              {pwLoading ? 'Updating...' : 'Update Password'}
            </button>
          </form>
        </div>
      </div>
    </div>
  )
}
