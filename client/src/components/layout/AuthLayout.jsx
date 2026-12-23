import { Link } from 'react-router-dom';
import { FiBox, FiCheckCircle } from 'react-icons/fi';

const FEATURES = [
  'Track products, suppliers and stock levels',
  'Every stock movement saved in a ledger',
  'Low stock alerts before you run out',
  'Live dashboard with charts and stock value',
];

// Shared split-screen layout for the Login and Register pages.
export default function AuthLayout({ children }) {
  return (
    <div className="auth-page">
      <section className="auth-hero">
        <Link to="/" className="brand auth-brand">
          <span className="brand-logo">
            <FiBox size={18} />
          </span>
          StockFlow
        </Link>

        <div>
          <h1>Smart inventory management for growing businesses</h1>
          <p>Know exactly what you have, what is selling and what needs to be reordered.</p>
          <ul className="auth-features">
            {FEATURES.map((feature) => (
              <li key={feature}>
                <FiCheckCircle size={18} />
                {feature}
              </li>
            ))}
          </ul>
        </div>

        <small>© {new Date().getFullYear()} StockFlow. Built with the MERN stack.</small>
      </section>

      <section className="auth-form-wrapper">
        <div className="auth-card">
          <Link to="/" className="brand auth-brand-mobile">
            <span className="brand-logo">
              <FiBox size={18} />
            </span>
            StockFlow
          </Link>
          {children}
        </div>
      </section>
    </div>
  );
}
