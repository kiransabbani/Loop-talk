import mongoose from 'mongoose';

const userSchema = new mongoose.Schema({
  username: { type: String, required: true, trim: true, minlength: 2, maxlength: 32 },
  email: { type: String, required: true, unique: true, lowercase: true, trim: true, maxlength: 254 },
  password: { type: String, required: true, select: false },
  profilePicture: { type: mongoose.Schema.Types.ObjectId, ref: 'File', default: null },
  about: { type: String, default: '', maxlength: 140 },
  isOnline: { type: Boolean, default: false },
  lastSeen: { type: Date, default: Date.now }
}, { timestamps: true });

userSchema.index({ username: 'text', email: 'text' });

export default mongoose.model('User', userSchema);
