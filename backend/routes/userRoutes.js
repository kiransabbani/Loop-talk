import { Router } from 'express';
import multer from 'multer';
import { changePassword, getFile, getUser, listUsers, searchUsers, updateProfile, uploadAvatar } from '../controllers/userController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 1 } });

router.use(authenticate);
router.get('/search', searchUsers);
router.get('/', listUsers);
router.get('/:id', getUser);
router.put('/profile', updateProfile);
router.put('/change-password', changePassword);
router.post('/profile-picture', upload.single('file'), uploadAvatar);
router.get('/files/:id', getFile);

export default router;
