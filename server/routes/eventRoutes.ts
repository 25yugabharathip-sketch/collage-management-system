import { Router } from 'express';
import { listPublishedEvents, validateEvent } from '../controllers/eventController.js';
import { requireAdmin, requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.get('/', listPublishedEvents);
router.post('/validate', requireAuth, requireAdmin, validateEvent);

export default router;
