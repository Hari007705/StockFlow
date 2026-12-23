import { NavLink, useLocation } from 'react-router-dom';
import { FiBox, FiX, FiLogOut } from 'react-icons/fi';
import { NAV_SECTIONS } from './navItems';

export default function Sidebar({ open, onClose, onLogout }) {
  const { pathname } = useLocation();

  return (
    <>
      <aside className={`sidebar ${open ? 'open' : ''}`} aria-label="Main navigation">
        <div className="sidebar-header">
          <div className="brand">
            <span className="brand-logo">
              <FiBox size={18} />
            </span>
            StockFlow
          </div>
          <button type="button" className="icon-btn sidebar-close" onClick={onClose} aria-label="Close menu">
            <FiX size={18} />
          </button>
        </div>

        <nav className="sidebar-nav">
          {NAV_SECTIONS.map((section) => (
            <div key={section.title}>
              <div className="nav-section">{section.title}</div>
              {section.items.map(({ to, label, icon: Icon, end, match }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end || Boolean(match)}
                  className={({ isActive }) => `nav-link ${isActive || match?.test(pathname) ? 'active' : ''}`}
                  onClick={onClose}
                >
                  <Icon size={18} />
                  {label}
                </NavLink>
              ))}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <button type="button" className="nav-link nav-logout" onClick={onLogout}>
            <FiLogOut size={18} />
            Logout
          </button>
        </div>
      </aside>
      <div className={`sidebar-backdrop ${open ? 'show' : ''}`} onClick={onClose} aria-hidden="true" />
    </>
  );
}
