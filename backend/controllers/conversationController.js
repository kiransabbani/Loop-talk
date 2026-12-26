import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import User from '../models/User.js';

function directKey(first, second) {
  return [first.toString(), second.toString()].sort().join(':');
}

export async function listConversations(req, res) {
  const conversations = await Conversation.find({ participants: req.user._id })
    .populate('participants', 'username email about isOnline lastSeen profilePicture')
    .populate('participants.profilePicture', '_id')
    .populate({ path: 'lastMessage', select: 'content messageType sender createdAt readBy', populate: { path: 'sender', select: 'username' } })
    .populate('groupPicture', '_id')
    .sort({ updatedAt: -1 });
  const result = await Promise.all(conversations.map(async conversation => ({
    ...conversation.toObject(),
    unreadCount: await Message.countDocuments({
      conversationId: conversation._id,
      sender: { $ne: req.user._id },
      readBy: { $ne: req.user._id }
    })
  })));
  res.json({ conversations: result });
}

export async function getConversation(req, res) {
  const conversation = await Conversation.findOne({ _id: req.params.id, participants: req.user._id })
    .populate('participants', 'username email about isOnline lastSeen profilePicture')
    .populate('participants.profilePicture', '_id').populate('groupPicture', '_id');
  if (!conversation) return res.status(404).json({ message: 'Conversation not found.' });
  res.json({ conversation });
}

export async function createConversation(req, res, next) {
  try {
    const { userId } = req.body;
    if (typeof userId !== 'string' || userId === req.user.id) {
      return res.status(400).json({ message: 'Choose another registered user.' });
    }
    const other = await User.findById(userId);
    if (!other) return res.status(404).json({ message: 'User not found.' });
    const key = directKey(req.user.id, other.id);
    let conversation = await Conversation.findOne({ directKey: key });
    if (!conversation) {
      try {
        conversation = await Conversation.create({ participants: [req.user._id, other._id], directKey: key });
      } catch (error) {
        if (error.code !== 11000) throw error;
        conversation = await Conversation.findOne({ directKey: key });
      }
    }
    conversation = await Conversation.findById(conversation._id)
      .populate('participants', 'username email about isOnline lastSeen profilePicture')
      .populate('participants.profilePicture', '_id');
    res.status(200).json({ conversation });
  } catch (error) {
    next(error);
  }
}

export async function createGroup(req, res) {
  const name = typeof req.body.name === 'string' ? req.body.name.trim() : '';
  const memberIds = Array.isArray(req.body.memberIds) ? [...new Set(req.body.memberIds.map(String))] : [];
  if (name.length < 2 || name.length > 64 || !memberIds.length || memberIds.length > 99) {
    return res.status(400).json({ message: 'A group needs a name and between 1 and 99 other members.' });
  }
  memberIds.push(req.user.id);
  const participants = await User.find({ _id: { $in: memberIds } }).select('_id');
  if (participants.length !== memberIds.length) return res.status(400).json({ message: 'One or more group members do not exist.' });
  const conversation = await Conversation.create({
    participants: participants.map(user => user._id),
    admins: [req.user._id],
    isGroup: true,
    groupName: name
  });
  const populated = await Conversation.findById(conversation._id)
    .populate('participants', 'username email about isOnline lastSeen profilePicture')
    .populate('participants.profilePicture', '_id');
  res.status(201).json({ conversation: populated });
}

export async function updateGroup(req, res) {
  const conversation = await Conversation.findOne({ _id: req.params.id, isGroup: true });
  if (!conversation) return res.status(404).json({ message: 'Group not found.' });
  if (!conversation.admins.some(id => id.equals(req.user._id))) return res.status(403).json({ message: 'Only group admins can update members.' });
  const { addMemberId, removeMemberId, name } = req.body;
  if (name !== undefined) {
    if (typeof name !== 'string' || name.trim().length < 2 || name.trim().length > 64) return res.status(400).json({ message: 'Group name must be between 2 and 64 characters.' });
    conversation.groupName = name.trim();
  }
  if (addMemberId !== undefined) {
    if (typeof addMemberId !== 'string' || !(await User.exists({ _id: addMemberId }))) return res.status(400).json({ message: 'Group member does not exist.' });
    if (!conversation.participants.some(id => id.toString() === addMemberId)) conversation.participants.push(addMemberId);
  }
  if (removeMemberId !== undefined) {
    if (!conversation.admins.some(id => id.toString() === removeMemberId) || conversation.admins.length > 1) {
      conversation.participants = conversation.participants.filter(id => id.toString() !== removeMemberId);
      conversation.admins = conversation.admins.filter(id => id.toString() !== removeMemberId);
    } else return res.status(400).json({ message: 'The only admin cannot leave the group before assigning another admin.' });
  }
  await conversation.save();
  const populated = await Conversation.findById(conversation._id).populate('participants', 'username email about isOnline lastSeen profilePicture').populate('participants.profilePicture', '_id');
  req.app.get('io').to(`conversation:${conversation.id}`).emit('conversation_updated', populated);
  res.json({ conversation: populated });
}
