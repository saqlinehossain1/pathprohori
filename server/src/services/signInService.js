import jwt from 'jsonwebtoken';
import { User } from '../models/User.js';

export const createToken = (id) => jwt.sign({ id }, process.env.JWT_SECRET, { expiresIn: '30d' });

/**
 * The person a token belongs to, or null when it is broken, too old, or was ended from another phone.
 * Throws only when the database does not answer, so a short failure never looks like "signed out".
 */
export const findSignedIn = async (token) => {
  let decoded;
  try {
    decoded = jwt.verify(token, process.env.JWT_SECRET);
  } catch {
    return null;
  }
  const user = await User.findById(decoded.id)
    .select('-password')
    .populate('guardians.user', 'name email phone avatarUrl role gender');
  // A token knows only the second it was made in.
  const isEnded = user?.signInsFrom && decoded.iat < Math.floor(user.signInsFrom.getTime() / 1000);
  return isEnded ? null : user;
};
