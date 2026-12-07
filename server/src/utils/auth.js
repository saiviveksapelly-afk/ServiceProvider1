import jwt from 'jsonwebtoken';
import { getRuntimeValue } from './runtimeEnv.js';

const getJwtSecret = () => {
  const secret = getRuntimeValue('JWT_SECRET');
  if (!secret || secret.length < 32) {
    throw new Error('JWT_SECRET must be configured with at least 32 characters.');
  }

  return secret;
};

const getTokenExpiresIn = () => getRuntimeValue('JWT_EXPIRES_IN') || '1d';

const durationToMilliseconds = (duration) => {
  if (typeof duration === 'number') return duration * 1000;
  if (/^\d+$/.test(duration)) return Number(duration) * 1000;

  const match = duration.match(/^(\d+)\s*(s|m|h|d)$/i);
  if (!match) return 24 * 60 * 60 * 1000;

  const units = { s: 1000, m: 60_000, h: 3_600_000, d: 86_400_000 };
  return Number(match[1]) * units[match[2].toLowerCase()];
};

const getAuthCookieOptions = () => ({
  httpOnly: true,
  secure: getRuntimeValue('NODE_ENV') === 'production',
  sameSite: getRuntimeValue('NODE_ENV') === 'production' ? 'none' : 'lax',
  path: '/',
});

export const createAuthToken = (userId) =>
  jwt.sign({ sub: userId.toString() }, getJwtSecret(), {
    expiresIn: getTokenExpiresIn(),
  });

export const getAuthCookie = (token) => ({
  name: 'token',
  value: token,
  options: {
    ...getAuthCookieOptions(),
    maxAge: durationToMilliseconds(getTokenExpiresIn()),
  },
});

export const getAuthCookieClearOptions = () => getAuthCookieOptions();

export const verifyAuthToken = (token) => jwt.verify(token, getJwtSecret());
