import mongoose from 'mongoose';
import User from '../models/User.js';
import { verifyAuthToken } from '../utils/auth.js';

const authMiddleware = async (req, res, next) => {
  try {
    const token = req.cookies?.token;

    if (!token) {
      return res.status(401).json({ success: false, message: 'Authentication required.' });
    }

    const payload = verifyAuthToken(token);
    if (typeof payload.sub !== 'string' || !mongoose.isValidObjectId(payload.sub)) {
      return res.status(401).json({ success: false, message: 'Invalid or expired authentication token.' });
    }

    const user = await User.findById(payload.sub);
    if (!user) {
      return res.status(401).json({ success: false, message: 'Invalid or expired authentication token.' });
    }

    // Read the role from MongoDB rather than trusting a client-provided or token role.
    req.user = user;
    return next();
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError' || error.name === 'CastError') {
      return res.status(401).json({ success: false, message: 'Invalid or expired authentication token.' });
    }

    return next(error);
  }
};

export default authMiddleware;
