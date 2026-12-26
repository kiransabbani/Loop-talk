import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import { createMessage } from '../services/messageService.js';

export async function listMessages(req, res) {
  const { conversationId } = req.params;
  if (!(await Conversation.exists({ _id: conversationId, participants: req.user._id }))) {
    return res.status(404).json({ message: 'Conversation not found.' });
  }
  const limit = Math.min(Math.max(Number.parseInt(req.query.limit, 10) || 40, 1), 100);
  const filter = { conversationId };
  if (typeof req.query.before === 'string' && req.query.before) {
    const cursor = await Message.findOne({ _id: req.query.before, conversationId }).select('createdAt');
    if (!cursor) return res.status(400).json({ message: 'Message cursor is invalid.' });
    filter.createdAt = { $lt: cursor.createdAt };
  }
  const messages = await Message.find(filter).sort({ createdAt: -1, _id: -1 }).limit(limit)
    .populate('sender', 'username profilePicture').populate('sender.profilePicture', '_id')
    .populate('attachments', 'originalName mimeType size');
  res.json({ messages: messages.reverse(), hasMore: messages.length === limit });
}

export async function postMessage(req, res, next) {
  try {
    const message = await createMessage({
      io: req.app.get('io'),
      user: req.user,
      conversationId: req.body.conversationId,
      content: req.body.content,
      attachmentIds: req.body.attachmentIds || []
    });
    res.status(201).json({ message });
  } catch (error) {
    next(error);
  }
}

export async function markRead(req, res) {
  const message = await Message.findById(req.params.id);
  if (!message) return res.status(404).json({ message: 'Message not found.' });
  const conversation = await Conversation.findOne({ _id: message.conversationId, participants: req.user._id });
  if (!conversation) return res.status(403).json({ message: 'You cannot read this conversation.' });
  await Message.updateMany(
    { conversationId: conversation._id, sender: { $ne: req.user._id }, readBy: { $ne: req.user._id } },
    { $addToSet: { readBy: req.user._id, deliveredTo: req.user._id } }
  );
  req.app.get('io').to(`conversation:${conversation.id}`).emit('message_read', {
    conversationId: conversation.id,
    userId: req.user.id,
    messageId: message.id
  });
  res.json({ message: 'Messages marked as read.' });
}

export async function deleteMessage(req, res) {
  const message = await Message.findOne({ _id: req.params.id, sender: req.user._id });
  if (!message) return res.status(404).json({ message: 'Message not found or already deleted.' });
  const conversation = await Conversation.findOne({ _id: message.conversationId, participants: req.user._id });
  if (!conversation) return res.status(403).json({ message: 'You cannot delete this message.' });
  await message.deleteOne();
  if (conversation.lastMessage?.equals(message._id)) {
    const previous = await Message.findOne({ conversationId: conversation._id }).sort({ createdAt: -1 });
    conversation.lastMessage = previous?._id || null;
    await conversation.save();
  }
  req.app.get('io').to(`conversation:${conversation.id}`).emit('message_deleted', { conversationId: conversation.id, messageId: message.id });
  res.json({ message: 'Message deleted.' });
}
