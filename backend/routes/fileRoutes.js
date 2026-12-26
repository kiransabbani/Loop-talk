import { Router } from 'express';
import multer from 'multer';
import { authenticate } from '../middleware/auth.js';
import { getFile } from '../controllers/userController.js';
import { saveUpload } from '../services/fileService.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 10 * 1024 * 1024, files: 1 } });

router.use(authenticate);
router.post('/', upload.single('file'), async (req, res, next) => {
  try {
    const file = await saveUpload(req.user._id, req.file, 'attachment');
    res.status(201).json({ file: { id: file.id, originalName: file.originalName, mimeType: file.mimeType, size: file.size } });
  } catch (error) {
    next(error);
  }
});
router.get('/:id', getFile);

export default router;
