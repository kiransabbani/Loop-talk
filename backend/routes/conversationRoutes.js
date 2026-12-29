import { Router } from 'express';
import { createConversation, createGroup, getConversation, listConversations, updateGroup } from '../controllers/conversationController.js';
import { authenticate } from '../middleware/auth.js';
import { asyncHandler } from '../utils/asyncHandler.js';

const router = Router();
router.use(authenticate);
router.get('/', asyncHandler(listConversations));
router.post('/', asyncHandler(createConversation));
router.post('/group', asyncHandler(createGroup));
router.get('/:id', asyncHandler(getConversation));
router.put('/:id', asyncHandler(updateGroup));

export default router;
