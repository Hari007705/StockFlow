import { STOCK_STATUS } from '../../utils/format';

export default function StatusBadge({ status }) {
  const config = STOCK_STATUS[status] || STOCK_STATUS.in;
  return <span className={`badge ${config.className}`}>{config.label}</span>;
}
