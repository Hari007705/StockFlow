import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiPlus, FiSearch, FiClipboard, FiClock, FiCheckCircle, FiXCircle } from 'react-icons/fi';
import Button from '../components/common/Button';
import Pagination from '../components/common/Pagination';
import { TableSkeleton } from '../components/common/Loader';
import { EmptyState, ErrorState } from '../components/common/EmptyState';
import StatCard from '../components/dashboard/StatCard';
import PurchaseStatusBadge from '../components/purchases/PurchaseStatusBadge';
import purchaseService from '../services/purchaseService';
import useDebounce from '../hooks/useDebounce';
import { getErrorMessage } from '../api/axiosClient';
import { formatCurrency, formatDate, formatNumber } from '../utils/format';

export default function PurchaseOrders() {
  const navigate = useNavigate();
  const [orders, setOrders] = useState([]);
  const [meta, setMeta] = useState(null);
  const [summary, setSummary] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const debouncedSearch = useDebounce(search);
  const requestId = useRef(0);

  const load = useCallback(() => {
    const current = ++requestId.current;
    setLoading(true);
    setError('');
    purchaseService
      .getAll({ search: debouncedSearch, status, page, limit })
      .then((res) => {
        if (current !== requestId.current) return;
        setOrders(res.data);
        setMeta(res.meta);
        setSummary(res.summary);
      })
      .catch((err) => current === requestId.current && setError(getErrorMessage(err)))
      .finally(() => current === requestId.current && setLoading(false));
  }, [debouncedSearch, status, page, limit]);

  useEffect(() => {
    load();
  }, [load]);

  const hasFilters = Boolean(debouncedSearch || status);

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Purchase Orders</h1>
          <p>Order stock from suppliers. Receiving an order adds the stock automatically.</p>
        </div>
        <div className="page-actions">
          <Button icon={FiPlus} onClick={() => navigate('/purchases/new')}>
            New Purchase Order
          </Button>
        </div>
      </div>

      <div className="stats-grid stats-grid-3">
        <StatCard
          label="Pending"
          value={formatNumber(summary.Pending?.count || 0)}
          hint={`${formatCurrency(summary.Pending?.amount || 0)} on order`}
          icon={FiClock}
          tone="warning"
        />
        <StatCard
          label="Received"
          value={formatNumber(summary.Received?.count || 0)}
          hint={`${formatCurrency(summary.Received?.amount || 0)} purchased`}
          icon={FiCheckCircle}
          tone="success"
        />
        <StatCard
          label="Cancelled"
          value={formatNumber(summary.Cancelled?.count || 0)}
          hint={`${formatCurrency(summary.Cancelled?.amount || 0)} not ordered`}
          icon={FiXCircle}
          tone="danger"
        />
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="input-icon search">
            <FiSearch />
            <input
              className="form-control"
              placeholder="Search PO number or supplier"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              aria-label="Search purchase orders"
            />
          </div>
          <select
            className="form-control"
            value={status}
            onChange={(e) => {
              setStatus(e.target.value);
              setPage(1);
            }}
            aria-label="Filter by status"
          >
            <option value="">All status</option>
            <option value="Pending">Pending</option>
            <option value="Received">Received</option>
            <option value="Cancelled">Cancelled</option>
          </select>
        </div>

        {loading && !orders.length ? (
          <TableSkeleton columns={6} />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : !orders.length ? (
          <EmptyState
            icon={FiClipboard}
            title={hasFilters ? 'No orders match these filters' : 'No purchase orders yet'}
            message={hasFilters ? 'Try changing the search or status.' : 'Create a purchase order to restock from a supplier.'}
            action={
              !hasFilters && (
                <Button icon={FiPlus} onClick={() => navigate('/purchases/new')}>
                  New Purchase Order
                </Button>
              )
            }
          />
        ) : (
          <div className={`table-wrapper ${loading ? 'is-refreshing' : ''}`}>
            <table className="table">
              <thead>
                <tr>
                  <th>PO Number</th>
                  <th>Supplier</th>
                  <th className="text-right">Items</th>
                  <th className="text-right">Amount</th>
                  <th>Expected / Received</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((o) => (
                  <tr key={o._id}>
                    <td>
                      <Link to={`/purchases/${o._id}`} className="cell-title">
                        {o.poNumber}
                      </Link>
                      <div className="cell-sub">Ordered {formatDate(o.createdAt)}</div>
                    </td>
                    <td>{o.supplierName}</td>
                    <td className="text-right">{o.items.reduce((sum, i) => sum + i.quantity, 0)}</td>
                    <td className="text-right">
                      <strong>{formatCurrency(o.totalAmount)}</strong>
                    </td>
                    <td>
                      {o.status === 'Received' ? (
                        <>
                          {formatDate(o.receivedAt)}
                          <div className="cell-sub">Received</div>
                        </>
                      ) : o.expectedDate ? (
                        <>
                          {formatDate(o.expectedDate)}
                          <div className="cell-sub">Expected</div>
                        </>
                      ) : (
                        <span className="text-muted">-</span>
                      )}
                    </td>
                    <td>
                      <PurchaseStatusBadge status={o.status} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}

        {!error && (
          <Pagination
            meta={meta}
            onPageChange={setPage}
            onLimitChange={(value) => {
              setLimit(value);
              setPage(1);
            }}
          />
        )}
      </div>
    </>
  );
}
