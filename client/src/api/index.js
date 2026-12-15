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
  getAll: params => api.get('/trips', { params }),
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
  getAll: params => api.get('/bookings', { params }),
  getById: id => api.get(`/bookings/${id}`),
  create: data => api.post('/bookings', data),
  update: (id, data) => api.put(`/bookings/${id}`, data),
  cancel: id => api.patch(`/bookings/${id}/cancel`),
}

export const paymentsAPI = {
  create: data => api.post('/payments/create', data),
  verify: data => api.post('/payments/verify', data),
  getById: id => api.get(`/payments/${id}`),
  getByBooking: bookingId => api.get(`/payments/booking/${bookingId}`),
  simulate: data => api.post('/payments', data),
}

export const itineraryAPI = {
  create: data => api.post('/itineraries', data),
  getByTrip: tripId => api.get(`/itineraries/${tripId}`),
  addActivity: (tripId, data) => api.post(`/itineraries/${tripId}/activities`, data),
  editActivity: (id, data) => api.put(`/itineraries/activities/${id}`, data),
  deleteActivity: id => api.delete(`/itineraries/activities/${id}`),
  update: (id, data) => api.put(`/itineraries/${id}`, data),
  delete: id => api.delete(`/itineraries/${id}`),
}

export const userAPI = {
  getProfile: () => api.get('/users/profile'),
  updateProfile: data => api.put('/users/profile', data),
  changePassword: data => api.patch('/users/change-password', data),
  getSavedDestinations: () => api.get('/users/saved-destinations'),
  saveDestination: destinationId => api.post('/users/saved-destinations', { destinationId }),
  removeSavedDestination: destinationId => api.delete(`/users/saved-destinations/${destinationId}`),
}

export const notificationsAPI = {
  getAll: params => api.get('/notifications', { params }),
  getById: id => api.get(`/notifications/${id}`),
  markRead: id => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
  delete: id => api.delete(`/notifications/${id}`),
}

export const adminAPI = {
  getAnalytics: () => api.get('/admin/analytics'),
  getUsers: params => api.get('/admin/users', { params }),
  getUserById: id => api.get(`/admin/users/${id}`),
  updateUser: (id, data) => api.put(`/admin/users/${id}`, data),
  updateUserStatus: (id, data) => api.patch(`/admin/users/${id}/status`, data),
  getBookings: params => api.get('/admin/bookings', { params }),
  getBookingById: id => api.get(`/admin/bookings/${id}`),
  updateBookingStatus: (id, data) => api.put(`/admin/bookings/${id}/status`, data),
}

export default api
