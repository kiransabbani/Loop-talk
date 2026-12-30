import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import { sessionCookieOptions } from '../utils/sessionCookieOptions.js';

function issueSession(user, res) {
  const token = jwt.sign({ sub: user.id }, process.env.JWT_SECRET, { expiresIn: '7d' });
  res.cookie('session', token, sessionCookieOptions());
}

export async function register(req, res, next) {
  try {
    const { username, email, password } = req.body;
    if (typeof username !== 'string' || username.trim().length < 2 || username.trim().length > 32) {
      return res.status(400).json({ message: 'Username must be between 2 and 32 characters.' });
    }
    if (typeof email !== 'string' || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || email.length > 254) {
      return res.status(400).json({ message: 'Enter a valid email address.' });
    }
    if (typeof password !== 'string' || password.length < 8 || password.length > 128) {
      return res.status(400).json({ message: 'Password must be at least 8 characters.' });
    }
    const existing = await User.exists({ email: email.toLowerCase().trim() });
    if (existing) return res.status(409).json({ message: 'An account with this email already exists.' });
    const user = await User.create({
      username: username.trim(),
      email: email.toLowerCase().trim(),
      password: await bcrypt.hash(password, 12)
    });
    issueSession(user, res);
    res.status(201).json({ user: await User.findById(user.id).populate('profilePicture', '_id') });
  } catch (error) {
    if (error.code === 11000) return res.status(409).json({ message: 'An account with this email already exists.' });
    next(error);
  }
}

export async function login(req, res, next) {
  try {
    const { email, password } = req.body;
    if (typeof email !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ message: 'Email and password are required.' });
    }
    const user = await User.findOne({ email: email.toLowerCase().trim() }).select('+password');
    if (!user) {
      return res.status(401).json({ code: 'ACCOUNT_NOT_FOUND', message: 'Please register first.' });
    }
    if (!(await bcrypt.compare(password, user.password))) {
      return res.status(401).json({ message: 'The email or password is incorrect.' });
    }
    issueSession(user, res);
    const safeUser = await User.findById(user.id).populate('profilePicture', '_id');
    res.json({ user: safeUser });
  } catch (error) {
    next(error);
  }
}

export function logout(req, res) {
  res.clearCookie('session', { ...sessionCookieOptions(), maxAge: undefined });
  res.json({ message: 'You have been signed out.' });
}

export async function me(req, res) {
  const token = req.cookies?.session;
  if (!token) return res.json({ user: null });

  let payload;
  try {
    payload = jwt.verify(token, process.env.JWT_SECRET);
  } catch (error) {
    if (error.name === 'JsonWebTokenError' || error.name === 'TokenExpiredError') {
      return res.json({ user: null });
    }
    throw error;
  }

  const user = await User.findById(payload.sub).populate('profilePicture', '_id');
  res.json({ user });
}
