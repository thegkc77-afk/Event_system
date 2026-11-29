import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { apiRequest } from '../api/client.js';

const toLocalDatetimeInput = (isoString) => {
  if (!isoString) return '';
  const d = new Date(isoString);
  const pad = (n) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
};

export default function EventFormPage() {
  const { id } = useParams();
  const isEdit = Boolean(id);
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    description: '',
    category: '',
    venue: '',
    date: '',
    registrationDeadline: '',
    maxCapacity: 50,
    status: 'upcoming'
  });
  const [loading, setLoading] = useState(isEdit);
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (!isEdit) return;
    apiRequest(`/events/${id}`)
      .then((data) => {
        const ev = data.event;
        setForm({
          title: ev.title,
          description: ev.description,
          category: ev.category,
          venue: ev.venue,
          date: toLocalDatetimeInput(ev.date),
          registrationDeadline: toLocalDatetimeInput(ev.registrationDeadline),
          maxCapacity: ev.maxCapacity,
          status: ev.status
        });
      })
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, [id, isEdit]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);
    try {
      const payload = {
        ...form,
        maxCapacity: Number(form.maxCapacity),
        date: new Date(form.date).toISOString(),
        registrationDeadline: new Date(form.registrationDeadline).toISOString()
      };

      if (isEdit) {
        await apiRequest(`/events/${id}`, {
          method: 'PUT',
          body: JSON.stringify(payload)
        });
      } else {
        delete payload.status;
        await apiRequest('/events', {
          method: 'POST',
          body: JSON.stringify(payload)
        });
      }

      navigate('/organizer/dashboard');
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container main-content">
      <div style={{ marginBottom: '1rem' }}>
        <Link to="/organizer/dashboard" className="btn btn-outline btn-sm">
          <ArrowLeft size={15} /> Back to Dashboard
        </Link>
      </div>

      <div className="card" style={{ maxWidth: '720px', margin: '0 auto' }}>
        <h1 className="page-title" style={{ fontSize: '1.5rem', marginBottom: '1rem' }}>
          {isEdit ? 'Edit Event' : 'Create New Event'}
        </h1>

        {error && <div className="alert alert-error">{error}</div>}

        {loading ? (
          <div className="empty-state">Loading event...</div>
        ) : (
          <form onSubmit={handleSubmit}>
            <div className="form-group">
              <label className="form-label">Event Title</label>
              <input
                type="text"
                name="title"
                className="form-control"
                placeholder="Annual Hackathon 2026"
                value={form.title}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-group">
              <label className="form-label">Description</label>
              <textarea
                name="description"
                className="form-control"
                rows={4}
                placeholder="Describe the event, agenda, and prerequisites..."
                value={form.description}
                onChange={handleChange}
                required
              />
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Category</label>
                <input
                  type="text"
                  name="category"
                  className="form-control"
                  placeholder="Technology, Workshop, Cultural..."
                  value={form.category}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Venue</label>
                <input
                  type="text"
                  name="venue"
                  className="form-control"
                  placeholder="Main Auditorium"
                  value={form.venue}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Event Date & Time</label>
                <input
                  type="datetime-local"
                  name="date"
                  className="form-control"
                  value={form.date}
                  onChange={handleChange}
                  required
                />
              </div>

              <div className="form-group">
                <label className="form-label">Registration Deadline</label>
                <input
                  type="datetime-local"
                  name="registrationDeadline"
                  className="form-control"
                  value={form.registrationDeadline}
                  onChange={handleChange}
                  required
                />
              </div>
            </div>

            <div className="form-row">
              <div className="form-group">
                <label className="form-label">Maximum Capacity</label>
                <input
                  type="number"
                  name="maxCapacity"
                  className="form-control"
                  min={1}
                  value={form.maxCapacity}
                  onChange={handleChange}
                  required
                />
              </div>

              {isEdit && (
                <div className="form-group">
                  <label className="form-label">Status</label>
                  <select
                    name="status"
                    className="form-control"
                    value={form.status}
                    onChange={handleChange}
                  >
                    <option value="upcoming">Upcoming</option>
                    <option value="completed">Completed</option>
                    <option value="cancelled">Cancelled</option>
                  </select>
                </div>
              )}
            </div>

            <div style={{ display: 'flex', justifyContent: 'flex-end', gap: '0.75rem', marginTop: '1rem' }}>
              <Link to="/organizer/dashboard" className="btn btn-outline">
                Cancel
              </Link>
              <button type="submit" className="btn btn-primary" disabled={submitting}>
                {submitting ? 'Saving...' : isEdit ? 'Update Event' : 'Create Event'}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
