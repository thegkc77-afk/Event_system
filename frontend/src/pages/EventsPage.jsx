import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, CheckCircle2, MapPin, Search, Users } from 'lucide-react';
import { apiRequest } from '../api/client.js';
import { useAuth } from '../context/AuthContext.jsx';

export default function EventsPage() {
  const { user } = useAuth();
  const [events, setEvents] = useState([]);
  const [registeredIds, setRegisteredIds] = useState(new Set());
  const [tab, setTab] = useState('upcoming'); // 'all' | 'upcoming' | 'past'
  const [searchTitle, setSearchTitle] = useState('');
  const [searchCategory, setSearchCategory] = useState('');
  const [searchDate, setSearchDate] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const fetchEvents = async (endpoint) => {
    setLoading(true);
    setError('');
    try {
      const data = await apiRequest(endpoint);
      setEvents(data.events || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const endpoint =
      tab === 'upcoming'
        ? '/events/upcoming'
        : tab === 'past'
          ? '/events/past'
          : '/events';
    fetchEvents(endpoint);
  }, [tab]);

  useEffect(() => {
    if (user?.role !== 'student') {
      setRegisteredIds(new Set());
      return;
    }
    apiRequest('/registrations/my')
      .then((data) => {
        const ids = new Set(
          (data.registrations || [])
            .filter((r) => r.status === 'registered' && r.event?._id)
            .map((r) => r.event._id)
        );
        setRegisteredIds(ids);
      })
      .catch(() => {});
  }, [user]);

  const handleSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchTitle.trim()) params.append('title', searchTitle.trim());
    if (searchCategory.trim()) params.append('category', searchCategory.trim());
    if (searchDate) params.append('date', searchDate);

    const qs = params.toString();
    fetchEvents(qs ? `/events/search?${qs}` : '/events');
  };

  const handleResetSearch = () => {
    setSearchTitle('');
    setSearchCategory('');
    setSearchDate('');
    setTab('upcoming');
    fetchEvents('/events/upcoming');
  };

  return (
    <div className="container main-content">
      <div className="page-header">
        <div>
          <h1 className="page-title">College Events</h1>
          <p className="page-subtitle">
            Discover workshops, hackathons, seminars, and cultural fests across campus.
          </p>
        </div>
      </div>

      <div className="filter-bar">
        <div className="tabs">
          <button
            className={`tab-btn ${tab === 'upcoming' ? 'active' : ''}`}
            onClick={() => setTab('upcoming')}
          >
            Upcoming
          </button>
          <button
            className={`tab-btn ${tab === 'all' ? 'active' : ''}`}
            onClick={() => setTab('all')}
          >
            All Events
          </button>
          <button
            className={`tab-btn ${tab === 'past' ? 'active' : ''}`}
            onClick={() => setTab('past')}
          >
            Past
          </button>
        </div>

        <form onSubmit={handleSearch} className="search-group">
          <input
            type="text"
            className="form-control"
            style={{ width: '180px' }}
            placeholder="Search title..."
            value={searchTitle}
            onChange={(e) => setSearchTitle(e.target.value)}
          />
          <input
            type="text"
            className="form-control"
            style={{ width: '150px' }}
            placeholder="Category..."
            value={searchCategory}
            onChange={(e) => setSearchCategory(e.target.value)}
          />
          <input
            type="date"
            className="form-control"
            style={{ width: '155px' }}
            value={searchDate}
            onChange={(e) => setSearchDate(e.target.value)}
          />
          <button type="submit" className="btn btn-primary btn-sm">
            <Search size={15} />
            Search
          </button>
          {(searchTitle || searchCategory || searchDate) && (
            <button type="button" onClick={handleResetSearch} className="btn btn-outline btn-sm">
              Reset
            </button>
          )}
        </form>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="card empty-state">Loading events...</div>
      ) : events.length === 0 ? (
        <div className="card empty-state">No events found matching your criteria.</div>
      ) : (
        <div className="grid-3">
          {events.map((event) => {
            const seatsLeft = Math.max(0, event.maxCapacity - (event.registeredCount || 0));
            return (
              <div key={event._id} className="card" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: '1rem' }}>
                <div>
                  <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '0.5rem', marginBottom: '0.65rem' }}>
                    <span className="badge badge-category">{event.category}</span>
                    <div style={{ display: 'flex', gap: '0.35rem', alignItems: 'center' }}>
                      {registeredIds.has(event._id) && (
                        <span className="badge badge-registered" style={{ display: 'inline-flex', gap: '0.25rem' }}>
                          <CheckCircle2 size={12} /> Registered
                        </span>
                      )}
                      <span className={`badge badge-${event.status}`}>{event.status}</span>
                    </div>
                  </div>

                  <h2 style={{ fontSize: '1.15rem', fontWeight: 700, marginBottom: '0.4rem' }}>
                    {event.title}
                  </h2>
                  <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
                    {event.description}
                  </p>
                </div>

                <div>
                  <div style={{ display: 'flex', flexDirection: 'column', gap: '0.35rem', fontSize: '0.85rem', color: 'var(--text-muted)', marginBottom: '0.9rem' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Calendar size={14} />
                      {new Date(event.date).toLocaleString()}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                      <MapPin size={14} />
                      {event.venue}
                    </span>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: '0.4rem' }}>
                      <Users size={14} />
                      {seatsLeft} / {event.maxCapacity} seats available
                    </span>
                  </div>

                  <Link to={`/events/${event._id}`} className="btn btn-outline" style={{ width: '100%' }}>
                    View Details
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
