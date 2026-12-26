import jwt from 'jsonwebtoken';
import User from '../models/User.js';
import Conversation from '../models/Conversation.js';
import Message from '../models/Message.js';
import { createMessage } from '../services/messageService.js';

const connectedUsers = new Map();

function readSession(cookieHeader = '') {
  const cookie = cookieHeader.split(';').map(part => part.trim()).find(part => part.startsWith('session='));
  return cookie ? decodeURIComponent(cookie.slice('session='.length)) : null;
}

export function configureSocket(io) {
  io.use(async (socket, next) => {
    try {
      const token = readSession(socket.handshake.headers.cookie || '');
      if (!token) return next(new Error('Authentication required.'));
      const payload = jwt.verify(token, process.env.JWT_SECRET);
      const user = await User.findById(payload.sub).select('_id username');
      if (!user) return next(new Error('Authentication required.'));
      socket.data.user = user;
      next();
    } catch {
      next(new Error('Authentication required.'));
    }
  });

  io.on('connection', async socket => {
    const user = socket.data.user;
    const userId = user.id;
    const sockets = connectedUsers.get(userId) || new Set();
    const wasOffline = sockets.size === 0;
    sockets.add(socket.id);
    connectedUsers.set(userId, sockets);
    socket.join(`user:${userId}`);
    if (wasOffline) {
      await User.findByIdAndUpdate(userId, { isOnline: true });
      io.emit('user_online', { userId });
    }

    socket.on('join_conversation', async (data = {}, acknowledge = () => {}) => {
      try {
        const conversation = await Conversation.findOne({ _id: data.conversationId, participants: user._id }).select('_id');
        if (!conversation) return acknowledge({ error: 'Conversation not found.' });
        socket.join(`conversation:${conversation.id}`);
        acknowledge({ success: true });
      } catch {
        acknowledge({ error: 'Unable to join this conversation.' });
      }
    });

    socket.on('send_message', async (data = {}, acknowledge = () => {}) => {
      try {
        const message = await createMessage({
          io,
          user,
          conversationId: data.conversationId,
          content: data.content,
          attachmentIds: data.attachmentIds || []
        });
        acknowledge({ success: true, message });
      } catch (error) {
        acknowledge({ error: error.message || 'Unable to send this message.' });
      }
    });

    socket.on('typing', async (data = {}) => {
      try {
        const conversation = await Conversation.findOne({ _id: data.conversationId, participants: user._id }).select('_id');
        if (conversation) socket.to(`conversation:${conversation.id}`).emit('typing', { conversationId: conversation.id, userId });
      } catch {
        socket.emit('socket_error', { message: 'Unable to update typing status.' });
      }
    });

    socket.on('stop_typing', data => {
      if (typeof data?.conversationId === 'string') {
        socket.to(`conversation:${data.conversationId}`).emit('stop_typing', { conversationId: data.conversationId, userId });
      }
    });

    socket.on('message_delivered', async data => {
      try {
        const message = await Message.findById(data?.messageId).select('conversationId sender');
        if (!message) return;
        const conversation = await Conversation.findOne({ _id: message.conversationId, participants: user._id }).select('_id');
        if (!conversation) return;
        await Message.updateOne({ _id: message._id }, { $addToSet: { deliveredTo: user._id } });
        io.to(`conversation:${conversation.id}`).emit('message_delivered', { conversationId: conversation.id, messageId: message.id, userId });
      } catch {
        socket.emit('socket_error', { message: 'Unable to update delivery status.' });
      }
    });

    socket.on('mark_read', async data => {
      try {
        const conversation = await Conversation.findOne({ _id: data?.conversationId, participants: user._id }).select('_id');
        if (!conversation) return;
        await Message.updateMany(
          { conversationId: conversation._id, sender: { $ne: user._id }, readBy: { $ne: user._id } },
          { $addToSet: { readBy: user._id, deliveredTo: user._id } }
        );
        io.to(`conversation:${conversation.id}`).emit('message_read', { conversationId: conversation.id, userId });
      } catch {
        socket.emit('socket_error', { message: 'Unable to mark messages as read.' });
      }
    });

    socket.on('disconnect', async () => {
      const current = connectedUsers.get(userId);
      if (!current) return;
      current.delete(socket.id);
      if (current.size === 0) {
        connectedUsers.delete(userId);
        const lastSeen = new Date();
        await User.findByIdAndUpdate(userId, { isOnline: false, lastSeen });
        io.emit('user_offline', { userId, lastSeen });
      }
    });
  });
}
