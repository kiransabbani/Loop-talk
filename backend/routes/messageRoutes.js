import { Router } from 'express';
import { deleteMessage, listMessages, markRead, postMessage } from '../controllers/messageController.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.use(authenticate);
router.get('/:conversationId', asyncHandler(listMessages));
router.post('/', asyncHandler(postMessage));
router.put('/:id/read', asyncHandler(markRead));
router.delete('/:id', asyncHandler(deleteMessage));

export default router;
