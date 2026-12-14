import axios from 'axios'

const api = axios.create({ baseURL: '/api' })

api.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

api.interceptors.response.use(
  res => res,
  err => {
    const isAuthLogin = err.config?.url?.includes('/auth/login')
    if (err.response?.status === 401 && !isAuthLogin && window.location.pathname !== '/login') {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export const authAPI = {
  register: data => api.post('/auth/register', data),
  login: data => api.post('/auth/login', data),
}

export const destinationsAPI = {
  getAll: params => api.get('/destinations', { params }),
  search: params => api.get('/destinations/search', { params }),
  getById: id => api.get(`/destinations/${id}`),
  create: data => api.post('/destinations', data),
  update: (id, data) => api.put(`/destinations/${id}`, data),
  delete: id => api.delete(`/destinations/${id}`),
}

export const tripsAPI = {
  getAll: () => api.get('/trips'),
  getById: id => api.get(`/trips/${id}`),
  create: data => api.post('/trips', data),
  update: (id, data) => api.put(`/trips/${id}`, data),
  delete: id => api.delete(`/trips/${id}`),
}

export const transportationAPI = {
  getAll: params => api.get('/transportation', { params }),
  search: params => api.get('/transportation', { params }),
  create: data => api.post('/transportation', data),
  update: (id, data) => api.put(`/transportation/${id}`, data),
  delete: id => api.delete(`/transportation/${id}`),
}

export const hotelsAPI = {
  getAll: params => api.get('/hotels', { params }),
  search: params => api.get('/hotels/search', { params }),
  getById: id => api.get(`/hotels/${id}`),
  getByDestination: (destinationId, params) => api.get(`/hotels/destination/${destinationId}`, { params }),
  create: data => api.post('/hotels', data),
  update: (id, data) => api.put(`/hotels/${id}`, data),
  delete: id => api.delete(`/hotels/${id}`),
}

export const bookingsAPI = {
  getAll: () => api.get('/bookings'),
  create: data => api.post('/bookings', data),
  cancel: id => api.put(`/bookings/${id}/cancel`),
}

export const paymentsAPI = {
  simulate: data => api.post('/payments', data),
}

export const itineraryAPI = {
  getByTrip: tripId => api.get(`/itineraries/${tripId}`),
  addActivity: (tripId, data) => api.post(`/itineraries/${tripId}/activities`, data),
  editActivity: (id, data) => api.put(`/itineraries/activities/${id}`, data),
  deleteActivity: id => api.delete(`/itineraries/activities/${id}`),
}

export const userAPI = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: data => api.put('/users/profile', data),
  changePassword: data => api.put('/users/password', data),
}

export const notificationsAPI = {
  getAll: () => api.get('/notifications'),
  markRead: id => api.put(`/notifications/${id}/read`),
}

export const adminAPI = {
  getAnalytics: () => api.get('/admin/analytics'),
  getUsers: () => api.get('/admin/users'),
  updateUserStatus: (id, data) => api.put(`/admin/users/${id}/status`, data),
  getBookings: () => api.get('/admin/bookings'),
  updateBookingStatus: (id, data) => api.put(`/admin/bookings/${id}/status`, data),
}

export default api
