import mongoose from 'mongoose';

const fileSchema = new mongoose.Schema({
  owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  originalName: { type: String, required: true, maxlength: 180 },
  storageName: { type: String, required: true, unique: true },
  mimeType: { type: String, required: true },
  size: { type: Number, required: true },
  purpose: { type: String, enum: ['avatar', 'attachment'], required: true }
}, { timestamps: true });

export default mongoose.model('File', fileSchema);
