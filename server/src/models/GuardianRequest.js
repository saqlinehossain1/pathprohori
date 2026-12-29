import mongoose from 'mongoose';

/**
 * Somebody was asked to be a guardian. Only a yes puts them into the commuter's `guardians`, so whoever is
 * still waiting here gets no alarm.
 * _id: `<from>_<to>` for someone with an account, so there is only one for each pair. For someone without an
 * account it is the secret part of the link they open.
 */
const guardianRequestSchema = new mongoose.Schema(
  {
    _id: String,
    from: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    to: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    // Only for someone without an account.
    name: String,
    phone: String,
    relationship: { type: String, default: 'Guardian' },
    status: { type: String, enum: ['waiting', 'accepted', 'refused', 'stopped'], default: 'waiting' },
    // The _id their entry in `guardians` gets.
    guardianId: { type: mongoose.Schema.Types.ObjectId, default: () => new mongoose.Types.ObjectId() },
    answeredAt: Date,
    // The commuter has seen the no and put it away.
    isHidden: { type: Boolean, default: false },
  },
  { timestamps: true, autoCreate: false, autoIndex: false }
);

export const GuardianRequest = mongoose.model('GuardianRequest', guardianRequestSchema);
export default GuardianRequest;
