import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { apiRequest } from '../api/client.js';

export default function MyRegistrationsPage() {
  const [registrations, setRegistrations] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [successMsg, setSuccessMsg] = useState('');
  const [cancellingId, setCancellingId] = useState(null);

  const loadRegistrations = async () => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest('/registrations/my');
      setRegistrations(data.registrations || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadRegistrations();
  }, []);

  const handleCancel = async (registrationId) => {
    setError('');
    setSuccessMsg('');
    setCancellingId(registrationId);
    try {
      const data = await apiRequest(`/registrations/${registrationId}`, {
        method: 'DELETE'
      });
      setSuccessMsg(data.message || 'Registration cancelled');
      await loadRegistrations();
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
          <h1 className="page-title">My Registrations</h1>
          <p className="page-subtitle">
            Track your registered college events and manage cancellations.
          </p>
        </div>
        <Link to="/" className="btn btn-primary">
          Browse Events
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {successMsg && <div className="alert alert-success">{successMsg}</div>}

      <div className="card">
        {loading ? (
          <div className="empty-state">Loading your registrations...</div>
        ) : registrations.length === 0 ? (
          <div className="empty-state">
            You haven&apos;t registered for any events yet.
          </div>
        ) : (
          <div className="table-wrap">
            <table>
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Venue</th>
                  <th>Event Date</th>
                  <th>Registered On</th>
                  <th>Status</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {registrations.map((reg) => {
                  const ev = reg.event;
                  const isPast = ev && (ev.status === 'completed' || new Date(ev.date) <= new Date());
                  return (
                    <tr key={reg._id}>
                      <td>
                        {ev ? (
                          <Link to={`/events/${ev._id}`} style={{ fontWeight: 600, color: 'var(--primary)' }}>
                            {ev.title}
                          </Link>
                        ) : (
                          'Event unavailable'
                        )}
                      </td>
                      <td>{ev?.venue || '—'}</td>
                      <td>{ev ? new Date(ev.date).toLocaleString() : '—'}</td>
                      <td>{new Date(reg.registrationDate).toLocaleDateString()}</td>
                      <td>
                        <span className={`badge badge-${reg.status}`}>{reg.status}</span>
                      </td>
                      <td>
                        {reg.status === 'registered' && !isPast ? (
                          <button
                            onClick={() => handleCancel(reg._id)}
                            className="btn btn-danger btn-sm"
                            disabled={cancellingId === reg._id}
                          >
                            {cancellingId === reg._id ? 'Cancelling...' : 'Cancel'}
                          </button>
                        ) : (
                          <span style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
