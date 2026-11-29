import mongoose from 'mongoose';
import Event from '../models/Event.js';
import Registration from '../models/Registration.js';

// Helper to fetch event and verify organizer/admin access
const getAuthorizedEvent = async (eventId, user) => {
  if (!mongoose.Types.ObjectId.isValid(eventId)) {
    return { error: { status: 400, message: 'Invalid event ID' } };
  }

  const event = await Event.findById(eventId);
  if (!event) {
    return { error: { status: 404, message: 'Event not found' } };
  }

  if (
    user.role === 'organizer' &&
    event.createdBy.toString() !== user._id.toString()
  ) {
    return {
      error: {
        status: 403,
        message: 'You are not authorized to access this event'
      }
    };
  }

  return { event };
};

// GET /api/events/:id/registrations
export const getEventRegistrations = async (req, res, next) => {
  try {
    const { event, error } = await getAuthorizedEvent(req.params.id, req.user);
    if (error) {
      return res.status(error.status).json({ success: false, message: error.message });
    }

    const registrations = await Registration.find({
      event: event._id,
      status: 'registered'
    })
      .populate('student', 'name email role createdAt')
      .sort({ registrationDate: -1 });

    res.status(200).json({
      success: true,
      eventTitle: event.title,
      count: registrations.length,
      registrations
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/events/:id/stats
export const getEventStats = async (req, res, next) => {
  try {
    const { event, error } = await getAuthorizedEvent(req.params.id, req.user);
    if (error) {
      return res.status(error.status).json({ success: false, message: error.message });
    }

    const [registeredCount, cancelledCount] = await Promise.all([
      Registration.countDocuments({ event: event._id, status: 'registered' }),
      Registration.countDocuments({ event: event._id, status: 'cancelled' })
    ]);

    const availableSeats = Math.max(0, event.maxCapacity - registeredCount);
    const occupancyRate =
      event.maxCapacity > 0
        ? Number(((registeredCount / event.maxCapacity) * 100).toFixed(2))
        : 0;

    res.status(200).json({
      success: true,
      stats: {
        eventId: event._id,
        title: event.title,
        status: event.status,
        date: event.date,
        registrationDeadline: event.registrationDeadline,
        maxCapacity: event.maxCapacity,
        registeredCount,
        cancelledCount,
        availableSeats,
        occupancyRate: `${occupancyRate}%`
      }
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/events/:id/available-seats
export const getAvailableSeats = async (req, res, next) => {
  try {
    const { event, error } = await getAuthorizedEvent(req.params.id, req.user);
    if (error) {
      return res.status(error.status).json({ success: false, message: error.message });
    }

    const availableSeats = Math.max(0, event.maxCapacity - event.registeredCount);

    res.status(200).json({
      success: true,
      eventId: event._id,
      title: event.title,
      maxCapacity: event.maxCapacity,
      registeredCount: event.registeredCount,
      availableSeats
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/events/:id/search-students?q=alice
export const searchRegisteredStudents = async (req, res, next) => {
  try {
    const { event, error } = await getAuthorizedEvent(req.params.id, req.user);
    if (error) {
      return res.status(error.status).json({ success: false, message: error.message });
    }

    const searchQuery = (req.query.q || req.query.query || req.query.name || req.query.email || '').trim();
    if (!searchQuery) {
      return res.status(400).json({
        success: false,
        message: 'Please provide a search query using ?q=nameOrEmail'
      });
    }

    const regex = new RegExp(searchQuery, 'i');

    const registrations = await Registration.find({
      event: event._id,
      status: 'registered'
    })
      .populate({
        path: 'student',
        match: { $or: [{ name: regex }, { email: regex }] },
        select: 'name email role createdAt'
      })
      .sort({ registrationDate: -1 });

    const matchedRegistrations = registrations.filter((reg) => reg.student !== null);

    res.status(200).json({
      success: true,
      eventTitle: event.title,
      count: matchedRegistrations.length,
      students: matchedRegistrations
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/organizer/dashboard
export const getOrganizerDashboard = async (req, res, next) => {
  try {
    const filter =
      req.user.role === 'admin' ? {} : { createdBy: req.user._id };

    const events = await Event.find(filter).sort({ date: 1 });

    const summary = events.reduce(
      (acc, ev) => {
        acc.totalEvents += 1;
        acc.totalCapacity += ev.maxCapacity;
        acc.totalRegistrations += ev.registeredCount;
        if (ev.status === 'upcoming') acc.upcomingEvents += 1;
        if (ev.status === 'completed') acc.completedEvents += 1;
        if (ev.status === 'cancelled') acc.cancelledEvents += 1;
        return acc;
      },
      {
        totalEvents: 0,
        upcomingEvents: 0,
        completedEvents: 0,
        cancelledEvents: 0,
        totalCapacity: 0,
        totalRegistrations: 0
      }
    );

    res.status(200).json({
      success: true,
      dashboard: {
        ...summary,
        totalAvailableSeats: Math.max(
          0,
          summary.totalCapacity - summary.totalRegistrations
        ),
        events: events.map((ev) => ({
          _id: ev._id,
          title: ev.title,
          category: ev.category,
          date: ev.date,
          status: ev.status,
          maxCapacity: ev.maxCapacity,
          registeredCount: ev.registeredCount,
          availableSeats: Math.max(0, ev.maxCapacity - ev.registeredCount)
        }))
      }
    });
  } catch (error) {
    next(error);
  }
};
