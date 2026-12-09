import { useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';

export default function Navbar() {
  const { user, isAuthenticated, isAdmin, logout } = useAuth();
  const [menuOpen, setMenuOpen] = useState(false);
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    setMenuOpen(false);
    navigate('/login');
  };

  const userInitial = user?.name?.trim()?.charAt(0)?.toUpperCase() || 'U';

  return (
    <header className="navbar">
      <div className="container navbar-inner">
        <Link
          to={isAuthenticated ? '/dashboard' : '/login'}
          className="navbar-brand"
          onClick={() => setMenuOpen(false)}
        >
          <span className="brand-text">
            <span className="brand-title">OnlineTest Pro</span>
            <span className="brand-subtitle">MCQ Assessment Portal</span>
          </span>
        </Link>

        {isAuthenticated ? (
          <>
            <button
              type="button"
              className="navbar-toggle"
              aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              aria-expanded={menuOpen}
              onClick={() => setMenuOpen((prev) => !prev)}
            >
              {menuOpen ? (
                <svg
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <line x1="18" y1="6" x2="6" y2="18" />
                  <line x1="6" y1="6" x2="18" y2="18" />
                </svg>
              ) : (
                <svg
                  viewBox="0 0 24 24"
                  width="20"
                  height="20"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2.2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  aria-hidden="true"
                >
                  <line x1="3" y1="6" x2="21" y2="6" />
                  <line x1="3" y1="12" x2="21" y2="12" />
                  <line x1="3" y1="18" x2="21" y2="18" />
                </svg>
              )}
            </button>

            <nav className={`navbar-links ${menuOpen ? 'open' : ''}`}>
              <div className="navbar-nav-group">
                <NavLink
                  to="/dashboard"
                  className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                  onClick={() => setMenuOpen(false)}
                >
                  Dashboard
                </NavLink>

                {isAdmin && (
                  <NavLink
                    to="/admin"
                    className={({ isActive }) => `nav-link ${isActive ? 'active' : ''}`}
                    onClick={() => setMenuOpen(false)}
                  >
                    Admin Questions
                  </NavLink>
                )}
              </div>

              <div className="navbar-divider" aria-hidden="true" />

              <div className="navbar-account-group">
                <div className="navbar-user">
                  <span className="user-avatar" aria-hidden="true">
                    {userInitial}
                  </span>
                  <span className="user-name">{user.name}</span>
                  <span className={`role-badge ${isAdmin ? 'role-admin' : 'role-student'}`}>
                    {user.role}
                  </span>
                </div>

                <button
                  type="button"
                  className="btn btn-danger-soft btn-sm navbar-logout-btn"
                  onClick={handleLogout}
                >
                  Logout
                </button>
              </div>
            </nav>
          </>
        ) : (
          <nav className="navbar-auth-actions" aria-label="Authentication navigation">
            <NavLink
              to="/login"
              className={({ isActive }) =>
                `btn btn-sm ${isActive ? 'btn-blue' : 'btn-gray'}`
              }
            >
              Sign In
            </NavLink>
            <NavLink
              to="/signup"
              className={({ isActive }) =>
                `btn btn-sm ${isActive ? 'btn-green' : 'btn-gray'}`
              }
            >
              Sign Up
            </NavLink>
          </nav>
        )}
      </div>
    </header>
  );
}
