import express from 'express';
import {
  getMyRegistrations,
  cancelRegistration
} from '../controllers/registrationController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = express.Router();

router.use(protect, authorizeRoles('student'));

router.get('/my', getMyRegistrations);
router.delete('/:id', cancelRegistration);

export default router;
