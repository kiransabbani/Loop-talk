import { Router } from 'express';
import multer from 'multer';
import { changePassword, getFile, getUser, listUsers, searchUsers, updateProfile, uploadAvatar } from '../controllers/userController.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });

router.use(authenticate);
router.get('/search', asyncHandler(searchUsers));
router.get('/', asyncHandler(listUsers));
router.get('/:id', asyncHandler(getUser));
router.put('/profile', asyncHandler(updateProfile));
router.put('/change-password', asyncHandler(changePassword));
router.post('/profile-picture', upload.single('file'), asyncHandler(uploadAvatar));
router.get('/files/:id', getFile);

export default router;
