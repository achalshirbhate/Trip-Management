const mongoose = require('mongoose');

const transportationSchema = new mongoose.Schema(
  {
    type: {
      type: String,
      enum: ['flight', 'train', 'bus', 'cab', 'rental_car'],
      required: [true, 'Transportation type is required'],
    },
    carrierName: {
      type: String,
      required: [true, 'Carrier name is required'],
      trim: true,
    },
    origin: {
      type: String,
      required: [true, 'Origin is required'],
      trim: true,
    },
    destination: {
      type: String,
      required: [true, 'Destination is required'],
      trim: true,
    },
    departureTime: {
      type: Date,
      required: [true, 'Departure time is required'],
    },
    arrivalTime: {
      type: Date,
      required: [true, 'Arrival time is required'],
    },
    pricePerPerson: {
      type: Number,
      required: [true, 'Price per person is required'],
      min: [0, 'Price cannot be negative'],
    },
    destinationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Destination',
      default: null,
    },
    duration: {
      type: String,
      trim: true,
      default: '',
    },
    availableSeats: {
      type: Number,
      min: [0, 'Available seats cannot be negative'],
      default: 20,
    },
    vehicleClass: {
      type: String,
      trim: true,
      default: '',
    },
    image: {
      type: String,
      trim: true,
      default: '',
    },
    isAvailable: {
      type: Boolean,
      default: true,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  { timestamps: true }
);

module.exports = mongoose.model('Transportation', transportationSchema);
