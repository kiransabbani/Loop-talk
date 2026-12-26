import mongoose from 'mongoose';

const conversationSchema = new mongoose.Schema({
  participants: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }],
  directKey: { type: String, unique: true, sparse: true },
  isGroup: { type: Boolean, default: false },
  groupName: { type: String, trim: true, maxlength: 64 },
  groupPicture: { type: mongoose.Schema.Types.ObjectId, ref: 'File', default: null },
  admins: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  lastMessage: { type: mongoose.Schema.Types.ObjectId, ref: 'Message', default: null }
}, { timestamps: true });

conversationSchema.index({ participants: 1, updatedAt: -1 });

export default mongoose.model('Conversation', conversationSchema);
