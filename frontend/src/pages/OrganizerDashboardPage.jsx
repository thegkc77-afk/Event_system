import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Plus } from 'lucide-react';
import { apiRequest } from '../api/client.js';

export default function OrganizerDashboardPage() {
  const [dashboard, setDashboard] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

  const loadDashboard = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/organizer/dashboard');
      setDashboard(data.dashboard);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadDashboard();
  }, []);

  const handleCancelEvent = async (eventId) => {
    setError('');
    setSuccessMsg('');
    setCancellingId(eventId);
    try {
      const data = await apiRequest(`/events/${eventId}`, { method: 'DELETE' });
      setSuccessMsg(data.message || 'Event cancelled');
      await loadDashboard();
    } catch (err) {
      setError(err.message);
    } finally {
      setCancellingId(null);
    }
  };

  return (
    <div className="container main-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">Organizer Dashboard</h1>
          <p className="page-subtitle">
            Monitor event performance, manage capacity, and view attendee lists.
          </p>
        </div>
        <Link to="/organizer/create-event" className="btn btn-primary">
          <Plus size={17} /> Create Event
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {successMsg && <div className="alert alert-success">{successMsg}</div>}

      {loading ? (
        <div className="card empty-state">Loading dashboard...</div>
      ) : dashboard ? (
        <>
          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">Total Events</div>
              <div className="stat-value">{dashboard.totalEvents}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Upcoming Events</div>
              <div className="stat-value" style={{ color: 'var(--success)' }}>
                {dashboard.upcomingEvents}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Total Registrations</div>
              <div className="stat-value" style={{ color: 'var(--primary)' }}>
                {dashboard.totalRegistrations}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Available Seats</div>
              <div className="stat-value">{dashboard.totalAvailableSeats}</div>
            </div>
          </div>

          <div className="card">
            <h2 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '1rem' }}>
              Managed Events
            </h2>
            {dashboard.events.length === 0 ? (
              <div className="empty-state">
                No events created yet. Click &ldquo;Create Event&rdquo; to host your first event.
              </div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Title</th>
                      <th>Category</th>
                      <th>Date</th>
                      <th>Status</th>
                      <th>Seats</th>
                      <th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {dashboard.events.map((ev) => (
                      <tr key={ev._id}>
                        <td style={{ fontWeight: 600 }}>
                          <Link to={`/events/${ev._id}`} style={{ color: 'var(--primary)' }}>
                            {ev.title}
                          </Link>
                        </td>
                        <td>{ev.category}</td>
                        <td>{new Date(ev.date).toLocaleDateString()}</td>
                        <td>
                          <span className={`badge badge-${ev.status}`}>{ev.status}</span>
                        </td>
                        <td>
                          {ev.registeredCount} / {ev.maxCapacity} ({ev.availableSeats} left)
                        </td>
                        <td>
                          <div style={{ display: 'flex', gap: '0.4rem', flexWrap: 'wrap' }}>
                            <Link
                              to={`/organizer/events/${ev._id}/manage`}
                              className="btn btn-outline btn-sm"
                            >
                              Attendees
                            </Link>
                            <Link
                              to={`/organizer/events/${ev._id}/edit`}
                              className="btn btn-outline btn-sm"
                            >
                              Edit
                            </Link>
                            {ev.status !== 'cancelled' && (
                              <button
                                onClick={() => handleCancelEvent(ev._id)}
                                className="btn btn-danger btn-sm"
                                disabled={cancellingId === ev._id}
                              >
                                {cancellingId === ev._id ? '...' : 'Cancel'}
                              </button>
                            )}
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
      ) : null}
    </div>
  );
}
