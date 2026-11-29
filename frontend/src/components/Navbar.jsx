import { Link, NavLink, useNavigate } from 'react-router-dom';
import { Calendar, LogOut, User as UserIcon } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export default function Navbar() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link to="/" className="brand">
          <Calendar size={22} />
          <span>CampusPulse</span>
        </Link>

        <nav className="nav-links">
          <NavLink to="/" end className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}>
            Events
          </NavLink>

          {user?.role === 'student' && (
            <>
              <NavLink
                to="/student/dashboard"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                Dashboard
              </NavLink>
              <NavLink
                to="/my-registrations"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                My Registrations
              </NavLink>
            </>
          )}

          {(user?.role === 'organizer' || user?.role === 'admin') && (
            <>
              <NavLink
                to="/organizer/dashboard"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                Dashboard
              </NavLink>
              <NavLink
                to="/organizer/create-event"
                className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
              >
                Create Event
              </NavLink>
            </>
          )}
        </nav>

        <div className="nav-user">
          {user ? (
            <>
              <span className="role-pill">{user.role}</span>
              <Link
                to="/profile"
                style={{ fontSize: '0.88rem', fontWeight: 500, display: 'inline-flex', alignItems: 'center', gap: '0.3rem' }}
                title="View Profile"
              >
                <UserIcon size={15} />
                {user.name}
              </Link>
              <button onClick={handleLogout} className="btn btn-outline btn-sm">
                <LogOut size={15} />
                Logout
              </button>
            </>
          ) : (
            <>
              <Link to="/login" className="btn btn-outline btn-sm">
                Login
              </Link>
              <Link to="/register" className="btn btn-primary btn-sm">
                Register
              </Link>
            </>
          )}
        </div>
      </div>
    </header>
  );
}
