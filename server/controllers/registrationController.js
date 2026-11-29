import mongoose from 'mongoose';
import Event from '../models/Event.js';
import Registration from '../models/Registration.js';

// POST /api/events/:id/register
export const registerForEvent = async (req, res, next) => {
  try {
    const { id: eventId } = req.params;
    if (!mongoose.Types.ObjectId.isValid(eventId)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid event ID'
      });
    }

    const event = await Event.findById(eventId);
    if (!event) {
      return res.status(404).json({
        success: false,
        message: 'Event not found'
      });
    }

    const now = new Date();

    if (event.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Cannot register for a cancelled event'
      });
    }

    if (event.status === 'completed' || new Date(event.date) <= now) {
      return res.status(400).json({
        success: false,
        message: 'Cannot register for a past or completed event'
      });
    }

    if (now > new Date(event.registrationDeadline)) {
      return res.status(400).json({
        success: false,
        message: 'Registration deadline has passed'
      });
    }

    const existingRegistration = await Registration.findOne({
      student: req.user._id,
      event: eventId,
      status: 'registered'
    });

    if (existingRegistration) {
      return res.status(409).json({
        success: false,
        message: 'You are already registered for this event'
      });
    }

    // Atomically reserve a seat only if capacity is available and event is open
    const reservedEvent = await Event.findOneAndUpdate(
      {
        _id: eventId,
        status: 'upcoming',
        date: { $gt: now },
        registrationDeadline: { $gte: now },
        $expr: { $lt: ['$registeredCount', '$maxCapacity'] }
      },
      { $inc: { registeredCount: 1 } },
      { new: true }
    );

    if (!reservedEvent) {
      return res.status(400).json({
        success: false,
        message: 'Event is full or no longer open for registration'
      });
    }

    try {
      const registration = await Registration.create({
        student: req.user._id,
        event: eventId,
        status: 'registered'
      });

      return res.status(201).json({
        success: true,
        message: 'Successfully registered for the event',
        registration,
        availableSeats: Math.max(
          0,
          reservedEvent.maxCapacity - reservedEvent.registeredCount
        )
      });
    } catch (createError) {
      // Roll back the reserved seat if registration creation fails (e.g., concurrent duplicate)
      await Event.findOneAndUpdate(
        { _id: eventId, registeredCount: { $gt: 0 } },
        { $inc: { registeredCount: -1 } }
      );

      if (createError.code === 11000) {
        return res.status(409).json({
          success: false,
          message: 'You are already registered for this event'
        });
      }
      throw createError;
    }
  } catch (error) {
    next(error);
  }
};

// GET /api/registrations/my
export const getMyRegistrations = async (req, res, next) => {
  try {
    const registrations = await Registration.find({ student: req.user._id })
      .populate({
        path: 'event',
        select: 'title category venue date registrationDeadline maxCapacity registeredCount status createdBy',
        populate: { path: 'createdBy', select: 'name email' }
      })
      .sort({ registrationDate: -1 });

    res.status(200).json({
      success: true,
      count: registrations.length,
      registrations
    });
  } catch (error) {
    next(error);
  }
};

// DELETE /api/registrations/:id
export const cancelRegistration = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'Invalid registration ID'
      });
    }

    const registration = await Registration.findById(id).populate('event');
    if (!registration) {
      return res.status(404).json({
        success: false,
        message: 'Registration not found'
      });
    }

    if (registration.student.toString() !== req.user._id.toString()) {
      return res.status(403).json({
        success: false,
        message: 'You are not authorized to cancel this registration'
      });
    }

    if (registration.status === 'cancelled') {
      return res.status(400).json({
        success: false,
        message: 'Registration is already cancelled'
      });
    }

    if (
      registration.event &&
      (registration.event.status === 'completed' ||
        new Date(registration.event.date) <= new Date())
    ) {
      return res.status(400).json({
        success: false,
        message: 'Cannot cancel registration for a past or completed event'
      });
    }

    // Atomically mark as cancelled to prevent double seat decrement
    const updatedRegistration = await Registration.findOneAndUpdate(
      { _id: id, student: req.user._id, status: 'registered' },
      { $set: { status: 'cancelled' } },
      { new: true }
    );

    if (!updatedRegistration) {
      return res.status(400).json({
        success: false,
        message: 'Registration is already cancelled'
      });
    }

    const updatedEvent = await Event.findOneAndUpdate(
      { _id: updatedRegistration.event, registeredCount: { $gt: 0 } },
      { $inc: { registeredCount: -1 } },
      { new: true }
    );

    res.status(200).json({
      success: true,
      message: 'Registration cancelled successfully',
      registration: updatedRegistration,
      availableSeats: updatedEvent
        ? Math.max(0, updatedEvent.maxCapacity - updatedEvent.registeredCount)
        : null
    });
  } catch (error) {
    next(error);
  }
};
