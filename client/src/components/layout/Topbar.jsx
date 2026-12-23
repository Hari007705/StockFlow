import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiMenu, FiUser, FiLogOut, FiChevronDown, FiMoon, FiSun } from 'react-icons/fi';
import { useTheme } from '../../context/ThemeContext';
import { useAuth } from '../../context/AuthContext';
import { getInitials } from '../../utils/format';

export default function Topbar({ title, onMenuClick, onLogout }) {
  const { user } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef(null);

  // Close the dropdown when clicking anywhere outside it.
  useEffect(() => {
    const handler = (e) => menuRef.current && !menuRef.current.contains(e.target) && setMenuOpen(false);
    document.addEventListener('mousedown', handler);
    return () => document.removeEventListener('mousedown', handler);
  }, []);

  return (
    <header className="topbar">
      <button type="button" className="icon-btn menu-toggle" onClick={onMenuClick} aria-label="Open menu">
        <FiMenu size={20} />
      </button>
      <h2 className="topbar-title">{title}</h2>

      <div className="topbar-right">
        <button
          type="button"
          className="icon-btn theme-toggle"
          onClick={toggleTheme}
          title={isDark ? 'Switch to light mode' : 'Switch to dark mode'}
          aria-label="Toggle dark mode"
        >
          {isDark ? <FiSun size={18} /> : <FiMoon size={18} />}
        </button>
        <div className="user-menu" ref={menuRef}>
          <button type="button" className="user-trigger" onClick={() => setMenuOpen((v) => !v)}>
            <span className="avatar">{getInitials(user?.name)}</span>
            <span className="user-meta">
              <strong>{user?.name}</strong>
              <span>{user?.businessName || user?.email}</span>
            </span>
            <FiChevronDown className="text-muted" />
          </button>

          {menuOpen && (
            <div className="dropdown">
              <Link to="/profile" className="dropdown-item" onClick={() => setMenuOpen(false)}>
                <FiUser /> My Profile
              </Link>
              <button type="button" className="dropdown-item danger" onClick={onLogout}>
                <FiLogOut /> Logout
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
