import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, CheckCircle2, Clock, MapPin, Users } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function EventDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [event, setEvent] = useState(null);
  const [isAlreadyRegistered, setIsAlreadyRegistered] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [registering, setRegistering] = useState(false);

  const loadEvent = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest(`/events/${id}`);
      setEvent(data.event);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadEvent();
  }, [id]);

  useEffect(() => {
    if (user?.role !== 'student') {
      setIsAlreadyRegistered(false);
      return;
    }
    apiRequest('/registrations/my')
      .then((data) => {
        const found = (data.registrations || []).some(
          (r) => r.status === 'registered' && r.event?._id === id
        );
        setIsAlreadyRegistered(found);
      })
      .catch(() => {});
  }, [id, user]);

  const handleRegister = async () => {
    setError('');
    setSuccessMsg('');
    setRegistering(true);
    try {
      const data = await apiRequest(`/events/${id}/register`, {
        method: 'POST'
      });
      setSuccessMsg(data.message || 'Successfully registered!');
      setIsAlreadyRegistered(true);
      await loadEvent();
    } catch (err) {
      setError(err.message);
    } finally {
      setRegistering(false);
    }
  };

  if (loading) {
    return (
      <div className="container main-content">
        <div className="card empty-state">Loading event details...</div>
      </div>
    );
  }

  if (!event) {
    return (
      <div className="container main-content">
        <div className="alert alert-error">{error || 'Event not found'}</div>
        <Link to="/" className="btn btn-outline">
          <ArrowLeft size={16} /> Back to Events
        </Link>
      </div>
    );
  }

  const seatsLeft = Math.max(0, event.maxCapacity - (event.registeredCount || 0));
  const now = new Date();
  const isClosed =
    event.status !== 'upcoming' ||
    new Date(event.date) <= now ||
    now > new Date(event.registrationDeadline) ||
    seatsLeft === 0;

  const canManage =
    user &&
    (user.role === 'admin' ||
      (user.role === 'organizer' && event.createdBy?._id === user._id));

  return (
    <div className="container main-content">
      <div style={{ marginBottom: '1rem' }}>
        <Link to="/" className="btn btn-outline btn-sm">
          <ArrowLeft size={15} /> Back to Events
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {successMsg && <div className="alert alert-success">{successMsg}</div>}

      <div className="card" style={{ padding: '1.75rem' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', flexWrap: 'wrap', gap: '1rem', marginBottom: '1rem' }}>
          <div>
            <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.6rem' }}>
              <span className="badge badge-category">{event.category}</span>
              <span className={`badge badge-${event.status}`}>{event.status}</span>
            </div>
            <h1 className="page-title">{event.title}</h1>
            {event.createdBy && (
              <p className="page-subtitle">
                Hosted by <strong>{event.createdBy.name}</strong> ({event.createdBy.email})
              </p>
            )}
          </div>

          <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
            {user?.role === 'student' && (
              isAlreadyRegistered ? (
                <span className="badge badge-registered" style={{ padding: '0.55rem 1rem', fontSize: '0.9rem', display: 'inline-flex', gap: '0.35rem' }}>
                  <CheckCircle2 size={16} /> Registered
                </span>
              ) : (
                <button
                  onClick={handleRegister}
                  className="btn btn-primary"
                  disabled={isClosed || registering}
                >
                  {registering
                    ? 'Registering...'
                    : seatsLeft === 0
                      ? 'Event Full'
                      : isClosed
                        ? 'Registration Closed'
                        : 'Register Now'}
                </button>
              )
            )}

            {!user && (
              <button onClick={() => navigate('/login')} className="btn btn-primary">
                Login as Student to Register
              </button>
            )}

            {canManage && (
              <>
                <Link to={`/organizer/events/${event._id}/manage`} className="btn btn-primary">
                  Manage Attendees
                </Link>
                <Link to={`/organizer/events/${event._id}/edit`} className="btn btn-outline">
                  Edit Event
                </Link>
              </>
            )}
          </div>
        </div>

        <p style={{ fontSize: '0.98rem', color: 'var(--text)', marginBottom: '1.5rem', whiteSpace: 'pre-line' }}>
          {event.description}
        </p>

        <div className="stats-grid" style={{ marginBottom: 0 }}>
          <div className="stat-card">
            <div className="stat-label" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <Calendar size={14} /> Event Date
            </div>
            <div style={{ fontWeight: 600, marginTop: '0.3rem', fontSize: '0.95rem' }}>
              {new Date(event.date).toLocaleString()}
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-label" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <Clock size={14} /> Registration Deadline
            </div>
            <div style={{ fontWeight: 600, marginTop: '0.3rem', fontSize: '0.95rem' }}>
              {new Date(event.registrationDeadline).toLocaleString()}
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-label" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <MapPin size={14} /> Venue
            </div>
            <div style={{ fontWeight: 600, marginTop: '0.3rem', fontSize: '0.95rem' }}>
              {event.venue}
            </div>
          </div>

          <div className="stat-card">
            <div className="stat-label" style={{ display: 'flex', alignItems: 'center', gap: '0.35rem' }}>
              <Users size={14} /> Available Seats
            </div>
            <div style={{ fontWeight: 700, marginTop: '0.3rem', fontSize: '1.15rem', color: seatsLeft > 0 ? 'var(--success)' : 'var(--danger)' }}>
              {seatsLeft} / {event.maxCapacity}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
