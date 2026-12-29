import { User } from '../models/User.js';

const escape = (text) => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

/** Numbers are saved as people typed them, with spaces and with or without 880 or 0 in front. */
const phonePattern = (text) => {
  const digits = text.replace(/\D/g, '');
  const local = digits.replace(/^(00)?(880|0)/, '').replace(/^0/, '');
  if (/^1\d{9}$/.test(local)) return new RegExp(`^\\D*(0\\D*0\\D*)?(8\\D*8\\D*0\\D*|0\\D*)*${[...local].join('\\D*')}\\D*$`);
  return digits.length >= 10 && digits.length <= 15 ? new RegExp(`^\\D*${[...digits].join('\\D*')}\\D*$`) : null;
};

/** People with exactly this email or phone number. Part of one finds nobody, so nobody can copy a list of users. */
export const findByContact = async (text, askerId) => {
  const wanted = typeof text === 'string' ? text.trim() : '';
  if (wanted.length < 5 || wanted.length > 254) return [];
  const phone = wanted.includes('@') ? null : phonePattern(wanted);
  if (!phone && !/^\S+@\S+\.\S+$/.test(wanted)) return [];
  return User.find({
    _id: { $ne: askerId },
    role: { $in: ['commuter', 'guardian'] },
    ...(phone ? { phone } : { email: new RegExp(`^${escape(wanted)}$`, 'i') }),
  })
    .select('name avatarUrl phone')
    .limit(5);
};
