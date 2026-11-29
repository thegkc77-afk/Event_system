import { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Search } from 'lucide-react';
import { apiRequest } from '../api/client.js';

export default function ManageEventPage() {
  const { id } = useParams();

  const [stats, setStats] = useState(null);
  const [registrations, setRegistrations] = useState([]);
  const [searchQuery, setSearchQuery] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const loadData = async () => {
    setLoading(true);
    setError('');
    try {
      const [statsRes, regsRes] = await Promise.all([
        apiRequest(`/events/${id}/stats`),
        apiRequest(`/events/${id}/registrations`)
      ]);
      setStats(statsRes.stats);
      setRegistrations(regsRes.registrations || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadData();
  }, [id]);

  const handleSearch = async (e) => {
    e.preventDefault();
    setError('');
    try {
      if (!searchQuery.trim()) {
        const regsRes = await apiRequest(`/events/${id}/registrations`);
        setRegistrations(regsRes.registrations || []);
        return;
      }
      const res = await apiRequest(
        `/events/${id}/search-students?q=${encodeURIComponent(searchQuery.trim())}`
      );
      setRegistrations(res.students || []);
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="container main-content">
      <div style={{ marginBottom: '1rem' }}>
        <Link to="/organizer/dashboard" className="btn btn-outline btn-sm">
          <ArrowLeft size={15} /> Back to Dashboard
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="card empty-state">Loading event analytics...</div>
      ) : stats ? (
        <>
          <div className="page-header">
            <div>
              <h1 className="page-title">{stats.title}</h1>
              <p className="page-subtitle">
                Event Statistics & Registered Students
              </p>
            </div>
            <span className={`badge badge-${stats.status}`}>{stats.status}</span>
          </div>

          <div className="stats-grid">
            <div className="stat-card">
              <div className="stat-label">Max Capacity</div>
              <div className="stat-value">{stats.maxCapacity}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Registered</div>
              <div className="stat-value" style={{ color: 'var(--primary)' }}>
                {stats.registeredCount}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Available Seats</div>
              <div className="stat-value" style={{ color: 'var(--success)' }}>
                {stats.availableSeats}
              </div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Occupancy Rate</div>
              <div className="stat-value">{stats.occupancyRate}</div>
            </div>
            <div className="stat-card">
              <div className="stat-label">Cancelled</div>
              <div className="stat-value" style={{ color: 'var(--danger)' }}>
                {stats.cancelledCount}
              </div>
            </div>
          </div>

          <div className="card">
            <div className="filter-bar" style={{ marginBottom: '1rem' }}>
              <h2 style={{ fontSize: '1.1rem', fontWeight: 700 }}>
                Registered Students ({registrations.length})
              </h2>

              <form onSubmit={handleSearch} className="search-group">
                <input
                  type="text"
                  className="form-control"
                  style={{ width: '220px' }}
                  placeholder="Search name or email..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
                <button type="submit" className="btn btn-primary btn-sm">
                  <Search size={14} /> Search
                </button>
              </form>
            </div>

            {registrations.length === 0 ? (
              <div className="empty-state">No registered students found.</div>
            ) : (
              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Student Name</th>
                      <th>Email</th>
                      <th>Registered At</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {registrations.map((reg) => (
                      <tr key={reg._id}>
                        <td style={{ fontWeight: 600 }}>{reg.student?.name}</td>
                        <td>{reg.student?.email}</td>
                        <td>{new Date(reg.registrationDate).toLocaleString()}</td>
                        <td>
                          <span className={`badge badge-${reg.status}`}>{reg.status}</span>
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
