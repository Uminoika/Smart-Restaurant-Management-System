const mongoose = require('mongoose');

const reservationSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    customerName: { type: String, required: true, trim: true },
    customerEmail: { type: String, required: true, trim: true, lowercase: true },
    date: {
      type: String, // Format: YYYY-MM-DD
      required: true
    },
    time: {
      type: String, // 30-min slot e.g. "06:00 PM" or "18:00"
      required: true
    },
    guests: {
      type: Number,
      required: true,
      min: 1,
      max: 100
    },
    tableNumber: {
      type: Number,
      min: 1,
      max: 30,
      default: 1
    },
    reservationType: {
      type: String,
      enum: ['Standard Table', 'Birthday Party', 'Corporate Gathering', 'Anniversary'],
      default: 'Standard Table'
    },
    additionalRequirements: {
      type: String,
      trim: true,
      default: ''
    },
    status: {
      type: String,
      enum: ['Pending', 'Approved', 'Cancelled'],
      default: 'Pending'
    }
  },
  { timestamps: true }
);

module.exports = mongoose.model('Reservation', reservationSchema);