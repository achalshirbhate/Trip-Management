import { createContext, useContext, useState, useEffect, useCallback } from 'react'
import { ToastContainer } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import { notificationsAPI, userAPI } from '../api/index'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [token, setToken] = useState(() => localStorage.getItem('token') || null)
  const [user, setUser] = useState(() => {
    try { return JSON.parse(localStorage.getItem('user')) } catch { return null }
  })
  const [unreadCount, setUnreadCount] = useState(0)

  const refreshUnreadCount = useCallback(async () => {
    const activeToken = localStorage.getItem('token')
    if (!activeToken) {
      setUnreadCount(0)
      return 0
    }
    try {
      const res = await notificationsAPI.getAll({ limit: 1 })
      const count = res.data?.unreadCount ?? 0
      setUnreadCount(count)
      return count
    } catch {
      return 0
    }
  }, [])

  useEffect(() => {
    if (!token) return
    let active = true
    ;(async () => {
      try {
        const [profileRes, notifRes] = await Promise.all([
          userAPI.getProfile().catch(() => null),
          notificationsAPI.getAll({ limit: 1 }).catch(() => null),
        ])
        if (!active) return
        const freshUser = profileRes?.data?.user || profileRes?.data?.data
        if (freshUser) {
          localStorage.setItem('user', JSON.stringify(freshUser))
          setUser(freshUser)
        }
        if (notifRes?.data?.unreadCount !== undefined) {
          setUnreadCount(notifRes.data.unreadCount)
        }
      } catch {
        // Ignore transient background sync errors
      }
    })()
    return () => { active = false }
  }, [token])

  function login(newToken, newUser) {
    localStorage.setItem('token', newToken)
    localStorage.setItem('user', JSON.stringify(newUser))
    setToken(newToken)
    setUser(newUser)
  }

  function updateUser(updatedUser) {
    if (!updatedUser) return
    localStorage.setItem('user', JSON.stringify(updatedUser))
    setUser(updatedUser)
  }

  function logout() {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    setToken(null)
    setUser(null)
    setUnreadCount(0)
  }

  const isAuthenticated = Boolean(token)
  const isAdmin = user?.role === 'admin'

  return (
    <AuthContext.Provider
      value={{
        token,
        user,
        login,
        updateUser,
        logout,
        isAuthenticated,
        isAdmin,
        unreadCount,
        setUnreadCount,
        refreshUnreadCount,
      }}
    >
      {children}
      <ToastContainer position="top-right" autoClose={3000} hideProgressBar={false} newestOnTop closeOnClick pauseOnHover />
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const ctx = useContext(AuthContext)
  if (!ctx) throw new Error('useAuth must be used within AuthProvider')
  return ctx
}
