import express from 'express';
import {
  createEvent,
  getAllEvents,
  getUpcomingEvents,
  getPastEvents,
  searchEvents,
  getEventById,
  updateEvent,
  cancelEvent
} from '../controllers/eventController.js';
import { registerForEvent } from '../controllers/registrationController.js';
import {
  getEventRegistrations,
  getEventStats,
  getAvailableSeats,
  searchRegisteredStudents
} from '../controllers/organizerController.js';
import { protect } from '../middleware/authMiddleware.js';
import { authorizeRoles } from '../middleware/roleMiddleware.js';

const router = express.Router();

// Static routes must be defined before /:id
router.get('/upcoming', getUpcomingEvents);
router.get('/past', getPastEvents);
router.get('/search', searchEvents);

router
  .route('/')
  .get(getAllEvents)
  .post(protect, authorizeRoles('organizer', 'admin'), createEvent);

router
  .route('/:id')
  .get(getEventById)
  .put(protect, authorizeRoles('organizer', 'admin'), updateEvent)
  .delete(protect, authorizeRoles('organizer', 'admin'), cancelEvent);

// Student event registration
router.post('/:id/register', protect, authorizeRoles('student'), registerForEvent);

// Organizer / Admin event-scoped dashboard endpoints
router.get(
  '/:id/registrations',
  protect,
  authorizeRoles('organizer', 'admin'),
  getEventRegistrations
);
router.get(
  '/:id/stats',
  protect,
  authorizeRoles('organizer', 'admin'),
  getEventStats
);
router.get(
  '/:id/available-seats',
  protect,
  authorizeRoles('organizer', 'admin'),
  getAvailableSeats
);
router.get(
  '/:id/search-students',
  protect,
  authorizeRoles('organizer', 'admin'),
  searchRegisteredStudents
);

export default router;
