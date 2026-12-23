import { Link } from 'react-router-dom';
import {
  FiBox,
  FiFileText,
  FiRepeat,
  FiClipboard,
  FiUsers,
  FiBarChart2,
  FiAlertTriangle,
  FiArrowRight,
  FiMoon,
  FiSun,
  FiShield,
  FiSmartphone,
  FiCheck,
} from 'react-icons/fi';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

const FEATURES = [
  { icon: FiFileText, title: 'GST Billing & Invoices', text: 'Multi-item bills with discount, CGST/SGST and Cash, UPI or Card. Print or save as PDF in one click.' },
  { icon: FiRepeat, title: 'Stock Ledger', text: 'Every stock in and stock out is recorded with the balance after it, so your numbers always add up.' },
  { icon: FiClipboard, title: 'Purchase Orders', text: 'Order from suppliers and mark goods as received. Stock is added automatically.' },
  { icon: FiUsers, title: 'Customers', text: 'Save regular customers, bill them in seconds and see their full purchase history.' },
  { icon: FiBarChart2, title: 'Reports & Analytics', text: 'Revenue, profit, top products, category sales and payment trends for any date range.' },
  { icon: FiAlertTriangle, title: 'Low Stock Alerts', text: 'See what is running out, with a suggested reorder quantity and one-click purchase order.' },
];

const STEPS = [
  { title: 'Add products & suppliers', text: 'Build your catalogue with prices, reorder levels and images.' },
  { title: 'Receive stock', text: 'Create purchase orders and receive them to fill your shelves.' },
  { title: 'Bill your customers', text: 'Create invoices. Stock goes down automatically.' },
  { title: 'Track your growth', text: 'Watch revenue, profit and stock value on the dashboard.' },
];

const HIGHLIGHTS = [
  { icon: FiShield, text: 'JWT login & encrypted passwords' },
  { icon: FiSmartphone, text: 'Works on mobile, tablet & desktop' },
  { icon: FiMoon, text: 'Light and dark mode' },
];

const TECH = ['MongoDB', 'Express', 'React', 'Node.js', 'JWT', 'Recharts', 'Jest'];

// Decorative preview of the app shown in the hero section.
function AppPreview() {
  const bars = [45, 70, 55, 85, 60, 95, 75];
  return (
    <div className="preview" aria-hidden="true">
      <div className="preview-top">
        <span />
        <span />
        <span />
      </div>
      <div className="preview-body">
        <div className="preview-stats">
          {['Today\u2019s Sales', 'Stock Value', 'Low Stock'].map((label, i) => (
            <div key={label} className="preview-stat">
              <small>{label}</small>
              <div className={`preview-line w-${i}`} />
            </div>
          ))}
        </div>
        <div className="preview-chart">
          {bars.map((h, i) => (
            // eslint-disable-next-line react/no-array-index-key
            <div key={i} className="preview-bar" style={{ height: `${h}%` }} />
          ))}
        </div>
        <div className="preview-rows">
          {[0, 1, 2].map((i) => (
            <div key={i} className="preview-row">
              <div className="preview-dot" />
              <div className="preview-line" />
              <div className={`preview-pill ${i === 1 ? 'warn' : ''}`} />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

export default function Landing() {
  const { isAuthenticated } = useAuth();
  const { isDark, toggleTheme } = useTheme();

  return (
    <div className="landing">
      <header className="landing-nav">
        <div className="landing-container landing-nav-inner">
          <Link to="/" className="brand landing-brand">
            <span className="brand-logo">
              <FiBox size={18} />
            </span>
            StockFlow
          </Link>
          <nav className="landing-links">
            <a href="#features">Features</a>
            <a href="#how-it-works">How it works</a>
          </nav>
          <div className="landing-actions">
            <button type="button" className="icon-btn theme-toggle" onClick={toggleTheme} aria-label="Toggle dark mode">
              {isDark ? <FiSun size={18} /> : <FiMoon size={18} />}
            </button>
            {isAuthenticated ? (
              <Link to="/dashboard" className="btn btn-primary">
                Open Dashboard
              </Link>
            ) : (
              <>
                <Link to="/login" className="btn btn-ghost hide-sm">
                  Login
                </Link>
                <Link to="/register" className="btn btn-primary">
                  Get Started
                </Link>
              </>
            )}
          </div>
        </div>
      </header>

      <section className="landing-hero">
        <div className="landing-container hero-grid">
          <div>
            <span className="eyebrow">Inventory · Billing · Reports</span>
            <h1>
              Run your shop with <span className="gradient-text">confidence</span>
            </h1>
            <p className="hero-text">
              StockFlow brings products, suppliers, purchase orders, GST invoices and reports into one simple app, so you always know what is in
              stock and what is selling.
            </p>
            <div className="hero-cta">
              <Link to={isAuthenticated ? '/dashboard' : '/register'} className="btn btn-primary btn-lg">
                {isAuthenticated ? 'Go to Dashboard' : 'Create free account'} <FiArrowRight />
              </Link>
              {!isAuthenticated && (
                <Link to="/login" state={{ demo: true }} className="btn btn-secondary btn-lg">
                  Try the demo
                </Link>
              )}
            </div>
            <ul className="hero-highlights">
              {HIGHLIGHTS.map(({ icon: Icon, text }) => (
                <li key={text}>
                  <Icon /> {text}
                </li>
              ))}
            </ul>
          </div>
          <AppPreview />
        </div>
      </section>

      <section id="features" className="landing-section">
        <div className="landing-container">
          <div className="section-head">
            <span className="eyebrow">Features</span>
            <h2>Everything a growing business needs</h2>
            <p>From the first purchase to the final invoice, every step is connected.</p>
          </div>
          <div className="feature-grid">
            {FEATURES.map(({ icon: Icon, title, text }) => (
              <div key={title} className="card feature-card">
                <div className="stat-icon tone-primary">
                  <Icon size={20} />
                </div>
                <h3>{title}</h3>
                <p>{text}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="landing-section landing-muted">
        <div className="landing-container">
          <div className="section-head">
            <span className="eyebrow">How it works</span>
            <h2>Up and running in four steps</h2>
          </div>
          <ol className="steps">
            {STEPS.map((step, index) => (
              <li key={step.title} className="step">
                <span className="step-number">{index + 1}</span>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="landing-section">
        <div className="landing-container">
          <div className="cta-band">
            <div>
              <h2>Ready to organise your inventory?</h2>
              <ul className="cta-points">
                <li>
                  <FiCheck /> Free to use
                </li>
                <li>
                  <FiCheck /> Demo data included
                </li>
                <li>
                  <FiCheck /> No setup needed
                </li>
              </ul>
            </div>
            <Link to={isAuthenticated ? '/dashboard' : '/register'} className="btn btn-lg cta-btn">
              {isAuthenticated ? 'Open Dashboard' : 'Get Started'} <FiArrowRight />
            </Link>
          </div>
        </div>
      </section>

      <footer className="landing-footer">
        <div className="landing-container footer-inner">
          <div className="brand">
            <span className="brand-logo">
              <FiBox size={16} />
            </span>
            StockFlow
          </div>
          <div className="tech-list">
            {TECH.map((t) => (
              <span key={t} className="badge badge-neutral plain">
                {t}
              </span>
            ))}
          </div>
          <small className="text-muted">© {new Date().getFullYear()} StockFlow · Built with the MERN stack</small>
        </div>
      </footer>
    </div>
  );
}
