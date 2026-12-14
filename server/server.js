require('dotenv').config();

const express = require('express');
const cors = require('cors');
const connectDB = require('./src/config/db');
const errorHandler = require('./src/middleware/errorHandler');

const app = express();

// ── Middleware ──────────────────────────────────────────────────────────────
app.use(cors({
  origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));

// ── Health check ────────────────────────────────────────────────────────────
app.get('/api/health', (req, res) => {
  res.json({ success: true, message: 'API is running' });
});

// ── Routes ───────────────────────────────────────────────────────────────────
const authRoutes        = require('./src/routes/authRoutes');
const destinationRoutes = require('./src/routes/destinationRoutes');
const hotelRoutes       = require('./src/routes/hotelRoutes');

app.use('/api/auth',         authRoutes);
app.use('/api/destinations', destinationRoutes);
app.use('/api/hotels',       hotelRoutes);

const transportationRoutes = require('./src/routes/transportationRoutes');
app.use('/api/transportation', transportationRoutes);

const tripRoutes = require('./src/routes/tripRoutes');
app.use('/api/trips', tripRoutes);

const itineraryRoutes = require('./src/routes/itineraryRoutes');
app.use('/api/itineraries', itineraryRoutes);

const bookingRoutes = require('./src/routes/bookingRoutes');
const paymentRoutes = require('./src/routes/paymentRoutes');
const userRoutes = require('./src/routes/userRoutes');
const notificationRoutes = require('./src/routes/notificationRoutes');
app.use('/api/bookings', bookingRoutes);
app.use('/api/payments', paymentRoutes);
app.use('/api/users', userRoutes);
app.use('/api/notifications', notificationRoutes);

// Phase 7+ routes (implemented in later phases):
// const adminRoutes          = require('./src/routes/adminRoutes');

// ── 404 handler ─────────────────────────────────────────────────────────────
app.use((req, res) => {
  res.status(404).json({ success: false, message: 'Route not found' });
});

// ── Centralized error handler ───────────────────────────────────────────────
app.use(errorHandler);

// ── Start server ────────────────────────────────────────────────────────────
const PORT = process.env.PORT || 5000;

if (require.main === module) {
  connectDB().then(() => {
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  });
}

module.exports = app;
