import mongoose from 'mongoose';

const notificationSchema = new mongoose.Schema({
    recipientId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    senderId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    tripId: { type: mongoose.Schema.Types.ObjectId, ref: 'Trip', required: false },
    type: { type: String, enum: ['CRITICAL_EMERGENCY', 'WARNING'], default: 'CRITICAL_EMERGENCY' },
    title: { type: String, default: '🚨 CRITICAL EMERGENCY ALERT' },
    commuterName: { type: String, default: 'Commuter' },
    senderName: { type: String, default: 'Emergency Contact' },
    vehicleInfo: {
        vehicleType: { type: String, default: 'Transport' },
        licensePlate: { type: String, default: 'N/A' },
        driverDetails: { type: String, default: 'N/A' }
    },
    location: {
        latitude: { type: Number },
        longitude: { type: Number },
        address: { type: String, default: 'Location unavailable' },
        // Set when the place is older than the warning.
        recordedAt: { type: Date },
        source: { type: String }
    },
    startingLocation: { type: String, default: 'N/A' },
    destination: { type: String, default: 'N/A' },
    notificationType: { type: String, default: 'EMERGENCY' },
    message: { type: String, default: '' },
    isRead: { type: Boolean, default: false },
    resolvedAt: { type: Date },
    expiresAt: {
        type: Date,
        default: () => new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
}, { timestamps: true });

notificationSchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
notificationSchema.index({ recipientId: 1, createdAt: -1 });

export default mongoose.model('Notification', notificationSchema);
