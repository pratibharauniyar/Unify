const mongoose = require('mongoose');

const bookingSchema = new mongoose.Schema(
  {
    passId: {
      type: String,
      required: [true, 'Pass ID is required'],
      unique: true,
      trim: true,
    },
    notice: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Notice',
      required: [true, 'Notice reference is required'],
    },
    student: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Student',
      required: [true, 'Student reference is required'],
    },
    passType: {
      type: String,
      enum: {
        values: ['GENERAL', 'VOLUNTEER', 'VIP'],
        message: 'Pass type must be GENERAL, VOLUNTEER, or VIP',
      },
      default: 'GENERAL',
      required: true,
    },
    status: {
      type: String,
      trim: true,
      default: 'CONFIRMED',
    },
  },
  {
    timestamps: true,
  }
);

module.exports = mongoose.model('Booking', bookingSchema);
