const CLASSES = { Pending: 'badge-warning', Received: 'badge-success', Cancelled: 'badge-danger' };

export default function PurchaseStatusBadge({ status }) {
  return <span className={`badge ${CLASSES[status] || 'badge-neutral'}`}>{status}</span>;
}
