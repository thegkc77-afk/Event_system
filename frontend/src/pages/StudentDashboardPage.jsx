import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, Clock, MapPin, Sparkles, Users } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function StudentDashboardPage() {
  const { user } = useAuth();
  const [registrations, setRegistrations] = useState([]);
  const [upcomingEvents, setUpcomingEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [registeringId, setRegisteringId] = useState(null);

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const [regsRes, eventsRes] = await Promise.all([
        apiRequest('/registrations/my'),
        apiRequest('/events/upcoming')
      ]);
      setRegistrations(regsRes.registrations || []);
      setUpcomingEvents(eventsRes.events || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const activeRegs = registrations.filter((r) => r.status === 'registered');
  const registeredEventIds = new Set(
    activeRegs.map((r) => r.event?._id).filter(Boolean)
  );
  const completedCount = activeRegs.filter(
    (r) =>
      r.event &&
      (r.event.status === 'completed' || new Date(r.event.date) <= new Date())
  ).length;
  const upcomingRegisteredCount = activeRegs.length - completedCount;

  const handleQuickRegister = async (eventId) => {
    setError('');
    setSuccessMsg('');
    setRegisteringId(eventId);
    try {
      const data = await apiRequest(`/events/${eventId}/register`, {
        method: 'POST'
      });
      setSuccessMsg(data.message || 'Successfully registered for the event');
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    } finally {
      setRegisteringId(null);
    }
  };

  return (
    <div className="container main-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Student Dashboard</h1>
          <p className="page-subtitle">
            Welcome back, <strong>{user?.name}</strong>! Manage your events and registrations.
          </p>
        </div>
        <Link to="/my-registrations" className="btn btn-outline">
          View All Registrations
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {successMsg && <div className="alert alert-success">{successMsg}</div>}

      {loading ? (
        <div className="card empty-state">Loading your dashboard...</div>
      ) : (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">Registered Events</div>
              <div className="stat-value" style={{ color: 'var(--primary)' }}>
                {activeRegs.length}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Upcoming Registered</div>
              <div className="stat-value" style={{ color: 'var(--success)' }}>
                {upcomingRegisteredCount}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Completed Events</div>
              <div className="stat-value">{completedCount}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Open Campus Events</div>
              <div className="stat-value">{upcomingEvents.length}</div>
            </div>
          </div>

          <div
            className="card"
            style={{
              background: 'linear-gradient(135deg, #4f46e5 0%, #6366f1 100%)',
              color: '#fff',
              marginBottom: '1.75rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              flexWrap: 'wrap',
              gap: '1rem',
              padding: '1.5rem'
            }}
          >
            <div>
              <h2 style={{ fontSize: '1.25rem', fontWeight: 700, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                <Sparkles size={20} /> Discover Amazing Events!
              </h2>
              <p style={{ opacity: 0.9, fontSize: '0.92rem', marginTop: '0.25rem' }}>
                Expand your knowledge and connect with fellow students across {upcomingEvents.length} upcoming events.
              </p>
            </div>
            <Link
              to="/"
              className="btn"
              style={{ background: '#fff', color: 'var(--primary)', fontWeight: 600 }}
            >
              Browse All Events
            </Link>
          </div>

          <div className="card">
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem' }}>
              Featured Upcoming Events
            </h2>
            {upcomingEvents.length === 0 ? (
              <div className="empty-state">No upcoming events available right now.</div>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                {upcomingEvents.slice(0, 6).map((ev) => {
                  const isRegistered = registeredEventIds.has(ev._id);
                  const seatsLeft = Math.max(0, ev.maxCapacity - (ev.registeredCount || 0));
                  const deadlinePassed = new Date() > new Date(ev.registrationDeadline);

                  return (
                    <div
                      key={ev._id}
                      style={{
                        border: '1px solid var(--border)',
                        borderRadius: '10px',
                        padding: '1.1rem',
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        flexWrap: 'wrap',
                        gap: '1rem'
                      }}
                    >
                      <div style={{ flex: '1 1 320px' }}>
                        <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center', marginBottom: '0.4rem', flexWrap: 'wrap' }}>
                          <span className="badge badge-category">{ev.category}</span>
                          {ev.createdBy?.name && (
                            <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
                              by {ev.createdBy.name}
                            </span>
                          )}
                        </div>
                        <Link
                          to={`/events/${ev._id}`}
                          style={{ fontSize: '1.08rem', fontWeight: 700, color: 'var(--text)' }}
                        >
                          {ev.title}
                        </Link>
                        <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', margin: '0.25rem 0 0.6rem' }}>
                          {ev.description}
                        </p>
                        <div style={{ display: 'flex', gap: '1rem', flexWrap: 'wrap', fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                            <Calendar size={13} /> {new Date(ev.date).toLocaleString()}
                          </span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                            <MapPin size={13} /> {ev.venue}
                          </span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                            <Clock size={13} /> Deadline: {new Date(ev.registrationDeadline).toLocaleDateString()}
                          </span>
                          <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}>
                            <Users size={13} /> {ev.registeredCount || 0}/{ev.maxCapacity} registered
                          </span>
                        </div>
                      </div>

                      <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
                        <Link to={`/events/${ev._id}`} className="btn btn-outline btn-sm">
                          Details
                        </Link>
                        {isRegistered ? (
                          <span className="badge badge-registered" style={{ padding: '0.45rem 0.85rem', fontSize: '0.82rem', display: 'inline-flex', gap: '0.3rem' }}>
                            <CheckCircle2 size={14} /> Registered
                          </span>
                        ) : (
                          <button
                            onClick={() => handleQuickRegister(ev._id)}
                            className="btn btn-primary btn-sm"
                            disabled={seatsLeft === 0 || deadlinePassed || registeringId === ev._id}
                          >
                            {registeringId === ev._id
                              ? 'Registering...'
                              : seatsLeft === 0
                                ? 'Full'
                                : deadlinePassed
                                  ? 'Closed'
                                  : 'Register Now'}
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </>
      )}
    </div>
  );
}
