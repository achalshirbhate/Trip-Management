import { lazy, Suspense } from 'react'
import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import { ProtectedRoute, AdminRoute } from './components/ProtectedRoute'
import Navbar from './components/Navbar'
import Footer from './components/Footer'
import AdminLayout from './components/AdminLayout'

// ─── Lazy page imports ────────────────────────────────────────────────────────
// Public
const Home               = lazy(() => import('./pages/Home/Home'))
const Login              = lazy(() => import('./pages/Auth/Login'))
const Register           = lazy(() => import('./pages/Auth/Register'))
const Explore            = lazy(() => import('./pages/Destinations/Explore'))
const DestinationDetail  = lazy(() => import('./pages/Destinations/DestinationDetail'))
const TransportationPage = lazy(() => import('./pages/Bookings/TransportationPage'))
const HotelsPage         = lazy(() => import('./pages/Bookings/HotelsPage'))

// Protected – user
const Dashboard          = lazy(() => import('./pages/Dashboard/Dashboard'))
const Trips              = lazy(() => import('./pages/Trips/Trips'))
const TripDetail         = lazy(() => import('./pages/Trips/TripDetail'))
const CreateTrip         = lazy(() => import('./pages/Trips/CreateTrip'))
const ItineraryPage      = lazy(() => import('./pages/Itinerary/ItineraryPage'))
const MyBookings         = lazy(() => import('./pages/Bookings/MyBookings'))
const BookingSummary     = lazy(() => import('./pages/Payment/BookingSummary'))
const BookingConfirmation = lazy(() => import('./pages/Payment/BookingConfirmation'))
const Profile            = lazy(() => import('./pages/Profile/Profile'))
const Notifications      = lazy(() => import('./pages/Profile/Notifications'))

// Protected – admin
const AdminDashboard     = lazy(() => import('./pages/Admin/AdminDashboard'))
const AdminDestinations  = lazy(() => import('./pages/Admin/AdminDestinations'))
const AdminHotels        = lazy(() => import('./pages/Admin/AdminHotels'))
const AdminTransportation = lazy(() => import('./pages/Admin/AdminTransportation'))
const AdminUsers         = lazy(() => import('./pages/Admin/AdminUsers'))
const AdminBookings      = lazy(() => import('./pages/Admin/AdminBookings'))

// ─── Loading fallback ─────────────────────────────────────────────────────────
function PageSpinner() {
  return (
    <div className="flex items-center justify-center min-h-[60vh]">
      <div className="w-12 h-12 border-4 border-sky-200 border-t-sky-500 rounded-full animate-spin" />
    </div>
  )
}

// ─── Layouts ──────────────────────────────────────────────────────────────────
/** Standard public/user layout: Navbar + content + Footer */
function DefaultLayout({ children }) {
  return (
    <div className="flex flex-col min-h-screen">
      <Navbar />
      <main className="flex-1">{children}</main>
      <Footer />
    </div>
  )
}

// ─── App ──────────────────────────────────────────────────────────────────────
export default function App() {
  return (
    <BrowserRouter>
      <AuthProvider>
        <Suspense fallback={<PageSpinner />}>
          <Routes>
            {/* ── Public routes ───────────────────────────────────────────── */}
            <Route
              path="/"
              element={
                <DefaultLayout>
                  <Home />
                </DefaultLayout>
              }
            />
            <Route
              path="/login"
              element={
                <DefaultLayout>
                  <Login />
                </DefaultLayout>
              }
            />
            <Route
              path="/register"
              element={
                <DefaultLayout>
                  <Register />
                </DefaultLayout>
              }
            />
            <Route
              path="/explore"
              element={
                <DefaultLayout>
                  <Explore />
                </DefaultLayout>
              }
            />
            <Route
              path="/destinations/:id"
              element={
                <DefaultLayout>
                  <DestinationDetail />
                </DefaultLayout>
              }
            />
            <Route
              path="/transportation"
              element={
                <DefaultLayout>
                  <TransportationPage />
                </DefaultLayout>
              }
            />
            <Route
              path="/hotels"
              element={
                <DefaultLayout>
                  <HotelsPage />
                </DefaultLayout>
              }
            />

            {/* ── Protected user routes ────────────────────────────────────── */}
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DefaultLayout>
                    <Dashboard />
                  </DefaultLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/trips"
              element={
                <ProtectedRoute>
                  <DefaultLayout>
                    <Trips />
                  </DefaultLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/trips/new"
              element={
                <ProtectedRoute>
                  <DefaultLayout>
                    <CreateTrip />
                  </DefaultLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/trips/:id"
              element={
                <ProtectedRoute>
                  <DefaultLayout>
                    <TripDetail />
                  </DefaultLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/itinerary/:tripId"
              element={
                <ProtectedRoute>
                  <DefaultLayout>
                    <ItineraryPage />
                  </DefaultLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/bookings"
              element={
                <ProtectedRoute>
                  <DefaultLayout>
                    <MyBookings />
                  </DefaultLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/bookings/summary"
              element={
                <ProtectedRoute>
                  <DefaultLayout>
                    <BookingSummary />
                  </DefaultLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/bookings/confirmation"
              element={
                <ProtectedRoute>
                  <DefaultLayout>
                    <BookingConfirmation />
                  </DefaultLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/profile"
              element={
                <ProtectedRoute>
                  <DefaultLayout>
                    <Profile />
                  </DefaultLayout>
                </ProtectedRoute>
              }
            />
            <Route
              path="/notifications"
              element={
                <ProtectedRoute>
                  <DefaultLayout>
                    <Notifications />
                  </DefaultLayout>
                </ProtectedRoute>
              }
            />

            {/* ── Admin routes ─────────────────────────────────────────────── */}
            <Route
              path="/admin"
              element={
                <AdminRoute>
                  <AdminLayout>
                    <AdminDashboard />
                  </AdminLayout>
                </AdminRoute>
              }
            />
            <Route
              path="/admin/destinations"
              element={
                <AdminRoute>
                  <AdminLayout>
                    <AdminDestinations />
                  </AdminLayout>
                </AdminRoute>
              }
            />
            <Route
              path="/admin/hotels"
              element={
                <AdminRoute>
                  <AdminLayout>
                    <AdminHotels />
                  </AdminLayout>
                </AdminRoute>
              }
            />
            <Route
              path="/admin/transportation"
              element={
                <AdminRoute>
                  <AdminLayout>
                    <AdminTransportation />
                  </AdminLayout>
                </AdminRoute>
              }
            />
            <Route
              path="/admin/users"
              element={
                <AdminRoute>
                  <AdminLayout>
                    <AdminUsers />
                  </AdminLayout>
                </AdminRoute>
              }
            />
            <Route
              path="/admin/bookings"
              element={
                <AdminRoute>
                  <AdminLayout>
                    <AdminBookings />
                  </AdminLayout>
                </AdminRoute>
              }
            />
          </Routes>
        </Suspense>
      </AuthProvider>
    </BrowserRouter>
  )
}
