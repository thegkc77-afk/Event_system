import mongoose from 'mongoose';
import Event from '../models/Event.js';

const validateEventDates = (eventDateValue, deadlineValue) => {
  const eventDate = new Date(eventDateValue);
  const deadline = new Date(deadlineValue);

  if (Number.isNaN(eventDate.getTime()) || Number.isNaN(deadline.getTime())) {
    return 'Invalid event date or registration deadline format';
  }

  if (deadline > eventDate) {
    return 'Registration deadline cannot be after the event date';
  }

  return null;
};

// POST /api/events
export const createEvent = async (req, res, next) => {
  try {
    const {
      title,
      description,
      category,
      venue,
      date,
      registrationDeadline,
      maxCapacity
    } = req.body;

    if (
      !title ||
      !description ||
      !category ||
      !venue ||
      !date ||
      !registrationDeadline ||
      maxCapacity === undefined
    ) {
      return res.status(400).json({
        success: false,
        message:
          'All fields (title, description, category, venue, date, registrationDeadline, maxCapacity) are required'
      });
    }

    const dateError = validateEventDates(date, registrationDeadline);
    if (dateError) {
      return res.status(400).json({ success: false, message: dateError });
    }

    const now = new Date();
    if (new Date(date) <= now) {
      return res.status(400).json({
        success: false,
        message: 'Event date must be in the future'
      });
    }

    if (new Date(registrationDeadline) <= now) {
      return res.status(400).json({
        success: false,
        message: 'Registration deadline must be in the future'
      });
    }

    const capacity = Number(maxCapacity);
    if (!Number.isInteger(capacity) || capacity < 1) {
      return res.status(400).json({
        success: false,
        message: 'maxCapacity must be a positive integer'
      });
    }

    const event = await Event.create({
      title,
      description,
      category,
      venue,
      date,
      registrationDeadline,
      maxCapacity: capacity,
      createdBy: req.user._id
    });

    res.status(201).json({
      success: true,
      message: 'Event created successfully',
      event
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/events
export const getAllEvents = async (_req, res, next) => {
  try {
    const events = await Event.find()
      .populate('createdBy', 'name email role')
      .sort({ date: 1 });

    res.status(200).json({
      success: true,
      count: events.length,
      events
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/events/upcoming
export const getUpcomingEvents = async (_req, res, next) => {
  try {
    const now = new Date();
    const events = await Event.find({
      status: 'upcoming',
      date: { $gte: now }
    })
      .populate('createdBy', 'name email role')
      .sort({ date: 1 });

    res.status(200).json({
      success: true,
      count: events.length,
      events
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/events/past
export const getPastEvents = async (_req, res, next) => {
  try {
    const now = new Date();
    const events = await Event.find({
      $or: [
        { status: 'completed' },
        { date: { $lt: now }, status: { $ne: 'cancelled' } }
      ]
    })
      .populate('createdBy', 'name email role')
      .sort({ date: -1 });

    res.status(200).json({
      success: true,
      count: events.length,
      events
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/events/search?title=...&category=...&date=YYYY-MM-DD
export const searchEvents = async (req, res, next) => {
  try {
    const { title, category, date } = req.query;
    const filter = {};

    if (title) {
      filter.title = { $regex: title.trim(), $options: 'i' };
    }

    if (category) {
      filter.category = { $regex: category.trim(), $options: 'i' };
    }

    if (date) {
      const parsedDate = new Date(date);
      if (Number.isNaN(parsedDate.getTime())) {
        return res.status(400).json({
          success: false,
          message: 'Invalid date query parameter. Use YYYY-MM-DD format.'
        });
      }
      const startOfDay = new Date(parsedDate);
      startOfDay.setUTCHours(0, 0, 0, 0);
      const endOfDay = new Date(parsedDate);
      endOfDay.setUTCHours(23, 59, 59, 999);
      filter.date = { $gte: startOfDay, $lte: endOfDay };
    }

    const events = await Event.find(filter)
      .populate('createdBy', 'name email role')
      .sort({ date: 1 });

    res.status(200).json({
      success: true,
      count: events.length,
      events
    });
  } catch (error) {
    next(error);
  }
};

// GET /api/events/:id
export const getEventById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID'
      });
    }

    const event = await Event.findById(id).populate('createdBy', 'name email role');
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    res.status(200).json({
      success: true,
      event
    });
  } catch (error) {
    next(error);
  }
};

// PUT /api/events/:id
export const updateEvent = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID'
      });
    }

    const event = await Event.findById(id);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    // Organizers can only update their own events; admins can update any
    if (
      req.user.role === 'organizer' &&
      event.createdBy.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to update this event'
      });
    }

    const {
      title,
      description,
      category,
      venue,
      date,
      registrationDeadline,
      maxCapacity,
      status
    } = req.body;

    const updatedDate = date !== undefined ? date : event.date;
    const updatedDeadline =
      registrationDeadline !== undefined
        ? registrationDeadline
        : event.registrationDeadline;

    const dateError = validateEventDates(updatedDate, updatedDeadline);
    if (dateError) {
      return res.status(400).json({ success: false, message: dateError });
    }

    if (maxCapacity !== undefined) {
      const capacity = Number(maxCapacity);
      if (!Number.isInteger(capacity) || capacity < 1) {
        return res.status(400).json({
          success: false,
          message: 'maxCapacity must be a positive integer'
        });
      }
      if (capacity < event.registeredCount) {
        return res.status(400).json({
          success: false,
          message: `maxCapacity cannot be less than current registered count (${event.registeredCount})`
        });
      }
      event.maxCapacity = capacity;
    }

    if (title !== undefined) event.title = title;
    if (description !== undefined) event.description = description;
    if (category !== undefined) event.category = category;
    if (venue !== undefined) event.venue = venue;
    if (date !== undefined) event.date = date;
    if (registrationDeadline !== undefined) {
      event.registrationDeadline = registrationDeadline;
    }
    if (status !== undefined) {
      if (!['upcoming', 'completed', 'cancelled'].includes(status)) {
        return res.status(400).json({
          success: false,
          message: 'Status must be upcoming, completed, or cancelled'
        });
      }
      event.status = status;
    }

    await event.save();

    res.status(200).json({
      success: true,
      message: 'Event updated successfully',
      event
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/events/:id (Cancel an event)
export const cancelEvent = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID'
      });
    }

    const event = await Event.findById(id);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    if (
      req.user.role === 'organizer' &&
      event.createdBy.toString() !== req.user._id.toString()
    ) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to cancel this event'
      });
    }

    if (event.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Event is already cancelled'
      });
    }

    event.status = 'cancelled';
    await event.save();

    res.status(200).json({
      success: true,
      message: 'Event cancelled successfully',
      event
    });
  } catch (error) {
    next(error);
  }
};
