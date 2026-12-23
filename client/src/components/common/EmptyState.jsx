import { FiInbox, FiAlertCircle } from 'react-icons/fi';
import Button from './Button';

export function EmptyState({ icon: Icon = FiInbox, title, message, action }) {
  return (
    <div className="state">
      <div className="stat-icon tone-primary">
        <Icon size={24} />
      </div>
      <h4>{title}</h4>
      {message && <p>{message}</p>}
      {action}
    </div>
  );
}

export function ErrorState({ message, onRetry }) {
  return (
    <div className="state">
      <div className="stat-icon tone-danger">
        <FiAlertCircle size={24} />
      </div>
      <h4>Could not load data</h4>
      <p>{message}</p>
      {onRetry && (
        <Button variant="secondary" size="sm" onClick={onRetry}>
          Try again
        </Button>
      )}
    </div>
  );
}
