import bcrypt from 'bcryptjs';
import Conversation from '../models/Conversation.js';
import File from '../models/File.js';
import Message from '../models/Message.js';
import User from '../models/User.js';
import { readStoredFile, saveUpload } from '../services/fileService.js';

export async function searchUsers(req, res) {
  const term = typeof req.query.q === 'string' ? req.query.q.trim().slice(0, 64) : '';
  if (term.length < 2) return res.json({ users: [] });
  const escaped = term.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const users = await User.find({
    _id: { $ne: req.user._id },
    $or: [{ username: { $regex: escaped, $options: 'i' } }, { email: { $regex: escaped, $options: 'i' } }]
  }).select('username email about isOnline lastSeen profilePicture').populate('profilePicture', '_id').limit(20);
  res.json({ users });
}

export async function listUsers(req, res) {
  const users = await User.find({ _id: { $ne: req.user._id } })
    .select('username about isOnline lastSeen profilePicture')
    .populate('profilePicture', '_id').sort({ username: 1 }).limit(100);
  res.json({ users });
}

export async function getUser(req, res) {
  const user = await User.findById(req.params.id).select('username about isOnline lastSeen profilePicture').populate('profilePicture', '_id');
  if (!user) return res.status(404).json({ message: 'User not found.' });
  res.json({ user });
}

export async function updateProfile(req, res, next) {
  try {
    const updates = {};
    if (req.body.username !== undefined) {
      if (typeof req.body.username !== 'string' || req.body.username.trim().length < 2 || req.body.username.trim().length > 32) {
        return res.status(400).json({ message: 'Username must be between 2 and 32 characters.' });
      }
      updates.username = req.body.username.trim();
    }
    if (req.body.about !== undefined) {
      if (typeof req.body.about !== 'string' || req.body.about.length > 140) {
        return res.status(400).json({ message: 'About must be 140 characters or fewer.' });
      }
      updates.about = req.body.about.trim();
    }
    if (req.body.profilePicture !== undefined) {
      const file = await File.findOne({ _id: req.body.profilePicture, owner: req.user._id, purpose: 'avatar' });
      if (!file) return res.status(400).json({ message: 'Profile picture is invalid.' });
      updates.profilePicture = file._id;
    }
    const user = await User.findByIdAndUpdate(req.user._id, updates, { new: true, runValidators: true }).populate('profilePicture', '_id');
    res.json({ user });
  } catch (error) {
    next(error);
  }
}

export async function changePassword(req, res) {
  const { currentPassword, newPassword } = req.body;
  if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || newPassword.length < 8 || newPassword.length > 128) {
    return res.status(400).json({ message: 'Provide your current password and a new password of at least 8 characters.' });
  }
  const user = await User.findById(req.user._id).select('+password');
  if (!(await bcrypt.compare(currentPassword, user.password))) {
    return res.status(400).json({ message: 'Your current password is incorrect.' });
  }
  user.password = await bcrypt.hash(newPassword, 12);
  await user.save();
  res.json({ message: 'Password updated successfully.' });
}

export async function uploadAvatar(req, res) {
  const file = await saveUpload(req.user._id, req.file, 'avatar');
  res.status(201).json({ file: { id: file.id } });
}

export async function getFile(req, res, next) {
  try {
    const file = await File.findById(req.params.id);
    if (!file) return res.status(404).json({ message: 'File not found.' });
    let allowed = file.owner.equals(req.user._id);
    if (!allowed) {
      const [avatar, shared] = await Promise.all([
        file.purpose === 'avatar'
          ? User.exists({ profilePicture: file._id })
          : Promise.resolve(null),
        Message.exists({ attachments: file._id, conversationId: { $in: await Conversation.find({ participants: req.user._id }).distinct('_id') } })
      ]);
      allowed = Boolean(avatar || shared);
    }
    if (!allowed) return res.status(403).json({ message: 'You do not have access to this file.' });
    res.set('X-Content-Type-Options', 'nosniff');
    res.set('Content-Type', file.mimeType);
    res.set('Cache-Control', 'private, max-age=3600');
    if (!file.mimeType.startsWith('image/')) res.set('Content-Disposition', `attachment; filename="${file.originalName}"`);
    res.send(await readStoredFile(file));
  } catch (error) {
    next(error);
  }
}
