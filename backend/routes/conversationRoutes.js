import { Router } from 'express';
import { createConversation, createGroup, getConversation, listConversations, updateGroup } from '../controllers/conversationController.js';
import { authenticate } from '../middleware/auth.js';

const router = Router();
router.use(authenticate);
router.get('/', listConversations);
router.post('/', createConversation);
router.post('/group', createGroup);
router.get('/:id', getConversation);
router.put('/:id', updateGroup);

export default router;
