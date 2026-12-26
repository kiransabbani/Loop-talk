import crypto from 'node:crypto';
import fs from 'node:fs/promises';
import path from 'node:path';
import File from '../models/File.js';

const storageDirectory = path.resolve(process.cwd(), 'storage', 'files');

const signatures = [
  { mime: 'image/jpeg', bytes: [0xff, 0xd8, 0xff] },
  { mime: 'image/png', bytes: [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a] },
  { mime: 'image/gif', bytes: [0x47, 0x49, 0x46, 0x38] },
  { mime: 'application/pdf', bytes: [0x25, 0x50, 0x44, 0x46] }
];

export async function saveUpload(userId, file, purpose) {
  if (!file) throw Object.assign(new Error('Choose a file to upload.'), { status: 400 });
  const signature = signatures.find(item => item.mime === file.mimetype &&
    item.bytes.every((byte, index) => file.buffer[index] === byte));
  const allowed = purpose === 'avatar'
    ? ['image/jpeg', 'image/png', 'image/gif']
    : ['image/jpeg', 'image/png', 'image/gif', 'application/pdf'];
  if (!signature || !allowed.includes(signature.mime)) {
    throw Object.assign(new Error('This file type is not supported.'), { status: 415 });
  }
  await fs.mkdir(storageDirectory, { recursive: true });
  const storageName = crypto.randomUUID();
  await fs.writeFile(path.join(storageDirectory, storageName), file.buffer, { flag: 'wx' });
  try {
    return await File.create({
      owner: userId,
      originalName: path.basename(file.originalname).replace(/[^\w.-]/g, '_').slice(0, 180) || 'upload',
      storageName,
      mimeType: signature.mime,
      size: file.size,
      purpose
    });
  } catch (error) {
    await fs.unlink(path.join(storageDirectory, storageName));
    throw error;
  }
}

export async function readStoredFile(file) {
  return fs.readFile(path.join(storageDirectory, file.storageName));
}
