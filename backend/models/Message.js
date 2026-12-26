import mongoose from 'mongoose';

const messageSchema = new mongoose.Schema({
  conversationId: { type: mongoose.Schema.Types.ObjectId, ref: 'Conversation', required: true },
  sender: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, trim: true, maxlength: 4000, default: '' },
  messageType: { type: String, enum: ['text', 'image', 'file'], default: 'text' },
  attachments: [{ type: mongoose.Schema.Types.ObjectId, ref: 'File' }],
  deliveredTo: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  readBy: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }]
}, { timestamps: true });

messageSchema.index({ conversationId: 1, createdAt: -1, _id: -1 });

export default mongoose.model('Message', messageSchema);
