import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { toast } from 'react-toastify'
import { Plane, Mail, Lock, Eye, EyeOff } from 'lucide-react'
import { authAPI } from '../../api/index'
import { useAuth } from '../../context/AuthContext'

export default function Login() {
  const { login } = useAuth()
  const navigate = useNavigate()
  const [showPass, setShowPass] = useState(false)
  const [loading, setLoading] = useState(false)
  const { register, handleSubmit, formState: { errors } } = useForm()

  async function onSubmit(data) {
    setLoading(true)
    try {
      const res = await authAPI.login(data)
      login(res.data.token, res.data.user)
      toast.success(`Welcome back, ${res.data.user.fullName}!`)
      navigate('/dashboard')
    } catch (err) {
      toast.error(err.response?.data?.message || 'Invalid email or password')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-sky-50 to-white flex">
      {/* Left panel */}
      <div className="hidden lg:flex lg:w-1/2 relative overflow-hidden">
        <img src="https://images.unsplash.com/photo-1476514525535-07fb3b4ae5f1?w=800&q=80" alt="travel" className="w-full h-full object-cover" />
        <div className="absolute inset-0 bg-sky-900/60 flex flex-col justify-center px-12">
          <div className="flex items-center gap-2 text-white mb-8">
            <Plane className="w-8 h-8 text-sky-300" />
            <span className="text-3xl font-bold">WanderWay</span>
          </div>
          <h2 className="text-4xl font-bold text-white mb-4">Welcome Back, Explorer!</h2>
          <p className="text-sky-200 text-lg">Your next adventure is just one click away.</p>
        </div>
      </div>

      {/* Right form */}
      <div className="flex-1 flex items-center justify-center px-6 py-12">
        <div className="w-full max-w-md">
          <div className="lg:hidden flex items-center gap-2 text-sky-600 font-bold text-2xl mb-8 justify-center">
            <Plane className="w-7 h-7" /> WanderWay
          </div>
          <h1 className="text-3xl font-bold text-slate-800 mb-2">Sign In</h1>
          <p className="text-slate-500 mb-8">Enter your credentials to continue your journey.</p>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-5">
            {/* Email */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type="email"
                  placeholder="you@example.com"
                  {...register('email', { required: 'Email is required', pattern: { value: /^\S+@\S+\.\S+$/, message: 'Invalid email' } })}
                  className={`w-full pl-10 pr-4 py-3 border rounded-xl outline-none text-slate-800 placeholder-slate-400 text-sm transition-colors ${errors.email ? 'border-red-400 bg-red-50' : 'border-slate-200 focus:border-sky-400 bg-white'}`}
                />
              </div>
              {errors.email && <p className="text-red-500 text-xs mt-1">{errors.email.message}</p>}
            </div>

            {/* Password */}
            <div>
              <label className="block text-sm font-medium text-slate-700 mb-1">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" />
                <input
                  type={showPass ? 'text' : 'password'}
                  placeholder="••••••••"
                  {...register('password', { required: 'Password is required' })}
                  className={`w-full pl-10 pr-10 py-3 border rounded-xl outline-none text-slate-800 placeholder-slate-400 text-sm transition-colors ${errors.password ? 'border-red-400 bg-red-50' : 'border-slate-200 focus:border-sky-400 bg-white'}`}
                />
                <button type="button" onClick={() => setShowPass(s => !s)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600">
                  {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              {errors.password && <p className="text-red-500 text-xs mt-1">{errors.password.message}</p>}
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-sky-500 hover:bg-sky-600 disabled:bg-sky-300 text-white font-semibold py-3 rounded-xl transition-colors"
            >
              {loading ? 'Signing in...' : 'Sign In'}
            </button>
          </form>

          <div className="mt-6 text-center text-sm text-slate-500">
            Don't have an account?{' '}
            <Link to="/register" className="text-sky-600 font-semibold hover:text-sky-700">Create one</Link>
          </div>

          {/* Demo credentials */}
          <div className="mt-6 bg-sky-50 border border-sky-200 rounded-xl p-4 text-sm">
            <p className="font-semibold text-sky-700 mb-2">Demo credentials</p>
            <p className="text-slate-600">User: <code className="bg-white px-1 rounded">user@demo.com</code> / <code className="bg-white px-1 rounded">password123</code></p>
            <p className="text-slate-600 mt-1">Admin: <code className="bg-white px-1 rounded">admin@demo.com</code> / <code className="bg-white px-1 rounded">admin123</code></p>
          </div>
        </div>
      </div>
    </div>
  )
}
