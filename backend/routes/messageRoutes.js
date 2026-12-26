import { Router } from 'express';
import { deleteMessage, listMessages, markRead, postMessage } from '../controllers/messageController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);
router.get('/:conversationId', listMessages);
router.post('/', postMessage);
router.put('/:id/read', markRead);
router.delete('/:id', deleteMessage);

export default router;
