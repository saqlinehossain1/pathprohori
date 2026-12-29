import mongoose from 'mongoose';

const emergencySchema = new mongoose.Schema(
    {
        user: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'User',
            required: true,
        },

        trip: {
            type: mongoose.Schema.Types.ObjectId,
            ref: 'Trip',
        },

        trackingToken: {
            type: String,
        },

        location: {
            latitude: {
                type: Number,
            },
            longitude: {
                type: Number,
            },
            // LAST_KNOWN: recordedAt says how old it is. NONE: no coordinates at all.
            source: {
                type: String,
                enum: ['LIVE', 'LAST_KNOWN', 'NONE'],
            },
            recordedAt: {
                type: Date,
            },
            address: {
                type: String,
                default: '',
            },
        },

        status: {
            type: String,
            enum: ['ACTIVE', 'RESOLVED'],
            default: 'ACTIVE',
        },

        alertType: {
            type: String,
            enum: ['PANIC', 'FALSE_ALARM', 'SILENT_DURESS', 'ROUTE_DEVIATION', 'UNEXPECTED_STOP', 'BATTERY_CRITICAL'],
            default: 'PANIC',
        },

        severity: {
            type: String,
            enum: ['HIGH', 'CRITICAL'],
            default: 'HIGH',
        },

        triggeredAt: {
            type: Date,
            default: Date.now,
        },

        resolvedAt: {
            type: Date,
        },

        expiresAt: {
            type: Date,
        },

        evidence: {
            photos: [
                {
                    // Only files from before they were stored locked have a url.
                    url: { type: String },
                    public_id: { type: String },
                    format: { type: String },
                    delivery: { type: String, enum: ['upload', 'authenticated'] },
                    capturedAt: { type: Date, default: Date.now },
                    sizeBytes: { type: Number, default: 0 },
                    sequenceIndex: { type: Number, default: 0 },
                },
            ],
            audioClips: [
                {
                    // Only files from before they were stored locked have a url.
                    url: { type: String },
                    public_id: { type: String },
                    format: { type: String },
                    delivery: { type: String, enum: ['upload', 'authenticated'] },
                    capturedAt: { type: Date, default: Date.now },
                    durationSec: { type: Number, default: 0 },
                    sizeBytes: { type: Number, default: 0 },
                },
            ],
            captureStatus: {
                type: String,
                enum: ['PENDING', 'CAPTURING', 'COMPLETED', 'PARTIAL', 'FAILED'],
                default: 'PENDING',
            },
            totalSizeBytes: {
                type: Number,
                default: 0,
            },
        },
    },
    {
        timestamps: true,
    }
);

emergencySchema.index({ expiresAt: 1 }, { expireAfterSeconds: 0 });
emergencySchema.index({ user: 1, createdAt: -1 });

export const Emergency = mongoose.model('Emergency', emergencySchema);