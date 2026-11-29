import mongoose from 'mongoose';

const registrationSchema = new mongoose.Schema({
  student: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'User',
    required: [true, 'Student reference is required']
  },
  event: {
    type: mongoose.Schema.Types.ObjectId,
    ref: 'Event',
    required: [true, 'Event reference is required']
  },
  registrationDate: {
    type: Date,
    default: Date.now
  },
  status: {
    type: String,
    enum: {
      values: ['registered', 'cancelled'],
      message: 'Status must be registered or cancelled'
    },
    default: 'registered'
  }
});

// Prevent duplicate active registrations for the same student and event
registrationSchema.index(
  { student: 1, event: 1 },
  {
    unique: true,
    partialFilterExpression: { status: 'registered' }
  }
);

const Registration = mongoose.model('Registration', registrationSchema);
export default Registration;
