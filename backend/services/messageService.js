import Conversation from '../models/Conversation.js';
import File from '../models/File.js';
import Message from '../models/Message.js';

export async function createMessage({ io, user, conversationId, content = '', attachmentIds = [] }) {
  if (typeof content !== 'string' || content.trim().length > 4000 || !Array.isArray(attachmentIds) || attachmentIds.length > 5) {
    throw Object.assign(new Error('Message content or attachments are invalid.'), { status: 400 });
  }
  const conversation = await Conversation.findOne({ _id: conversationId, participants: user._id });
  if (!conversation) throw Object.assign(new Error('Conversation not found.'), { status: 404 });
  const files = attachmentIds.length
    ? await File.find({ _id: { $in: attachmentIds }, owner: user._id, purpose: 'attachment' })
    : [];
  if (files.length !== attachmentIds.length) {
    throw Object.assign(new Error('One or more attachments are invalid.'), { status: 400 });
  }
  if (!content.trim() && !files.length) throw Object.assign(new Error('Write a message or attach a file.'), { status: 400 });

  const message = await Message.create({
    conversationId: conversation._id,
    sender: user._id,
    content: content.trim(),
    messageType: files.some(file => file.mimeType.startsWith('image/')) ? 'image' : files.length ? 'file' : 'text',
    attachments: files.map(file => file._id),
    deliveredTo: [user._id],
    readBy: [user._id]
  });
  conversation.lastMessage = message._id;
  conversation.updatedAt = message.createdAt;
  await conversation.save();
  const populated = await Message.findById(message._id)
    .populate('sender', 'username profilePicture')
    .populate('sender.profilePicture', '_id')
    .populate('attachments', 'originalName mimeType size');
  io.to(`conversation:${conversation.id}`).emit('receive_message', populated);
  return populated;
}
