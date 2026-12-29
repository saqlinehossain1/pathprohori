import mongoose from 'mongoose';

const locationLogSchema = new mongoose.Schema(
  {
    trip: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Trip',
      required: true,
    },
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true,
    },
    location: {
      type: {
        type: String,
        enum: ['Point'],
        default: 'Point',
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
      },
    },
    speed: {
      type: Number,
      default: 0,
    },
    // Left out when the phone does not say.
    batteryLevel: {
      type: Number,
    },
    trackingMode: {
      type: String,
      enum: ['NORMAL', 'UNSAFE', 'EMERGENCY'],
      default: 'NORMAL',
    },
    isSafeTripCompleted: {
      type: Boolean,
      default: false,
    },
    purged: {
      type: Boolean,
      default: false,
    },
    // When the phone was there. createdAt is later for points that waited on a phone without signal.
    recordedAt: {
      type: Date,
      default: Date.now,
    },
    expiresAt: {
      type: Date,
    },
  },
  { timestamps: true }
);

locationLogSchema.index({ location: '2dsphere' });
locationLogSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
locationLogSchema.index({ trip: 1, createdAt: -1 });

export const LocationLog = mongoose.model('LocationLog', locationLogSchema);
