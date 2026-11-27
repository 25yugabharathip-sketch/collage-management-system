import { Router } from 'express';
import {
  exportParticipantsCsv,
  validateRegistration,
} from '../controllers/registrationController.js';
import { requireAdmin, requireAuth } from '../middleware/authMiddleware.js';

const router = Router();

router.post('/validate', requireAuth, validateRegistration);
router.get('/export-csv', requireAuth, requireAdmin, exportParticipantsCsv);

export default router;
