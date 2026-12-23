import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiPlus, FiSearch, FiDownload, FiFileText, FiTrendingUp, FiDollarSign } from 'react-icons/fi';
import Button from '../components/common/Button';
import Pagination from '../components/common/Pagination';
import { TableSkeleton } from '../components/common/Loader';
import { EmptyState, ErrorState } from '../components/common/EmptyState';
import StatCard from '../components/dashboard/StatCard';
import saleService from '../services/saleService';
import useDebounce from '../hooks/useDebounce';
import exportCsv from '../utils/exportCsv';
import { getErrorMessage } from '../api/axiosClient';
import { formatCurrency, formatDateTime, formatNumber } from '../utils/format';

const CSV_COLUMNS = [
  { label: 'Invoice', value: (s) => s.invoiceNumber },
  { label: 'Date', value: (s) => new Date(s.createdAt).toLocaleString('en-IN') },
  { label: 'Customer', value: (s) => s.customerName },
  { label: 'Phone', value: (s) => s.customerPhone },
  { label: 'Items', value: (s) => s.items.length },
  { label: 'Subtotal', value: (s) => s.subtotal },
  { label: 'Discount', value: (s) => s.discount },
  { label: 'GST', value: (s) => s.taxAmount },
  { label: 'Total', value: (s) => s.grandTotal },
  { label: 'Payment', value: (s) => s.paymentMethod },
  { label: 'Status', value: (s) => s.status },
];

export default function Sales() {
  const navigate = useNavigate();
  const [sales, setSales] = useState([]);
  const [meta, setMeta] = useState(null);
  const [summary, setSummary] = useState({ revenue: 0, profit: 0, count: 0 });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  const [search, setSearch] = useState('');
  const [status, setStatus] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const debouncedSearch = useDebounce(search);
  const requestId = useRef(0);

  const load = useCallback(() => {
    const current = ++requestId.current;
    setLoading(true);
    setError('');
    saleService
      .getAll({ search: debouncedSearch, status, from, to, page, limit })
      .then((res) => {
        if (current !== requestId.current) return;
        setSales(res.data);
        setMeta(res.meta);
        setSummary(res.summary);
      })
      .catch((err) => current === requestId.current && setError(getErrorMessage(err)))
      .finally(() => current === requestId.current && setLoading(false));
  }, [debouncedSearch, status, from, to, page, limit]);

  useEffect(() => {
    load();
  }, [load]);

  const withReset = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  const hasFilters = Boolean(debouncedSearch || status || from || to);

  const clearFilters = () => {
    setSearch('');
    setStatus('');
    setFrom('');
    setTo('');
    setPage(1);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await saleService.getAll({ search: debouncedSearch, status, from, to, page: 1, limit: 100 });
      exportCsv('sales', CSV_COLUMNS, res.data);
      toast.success(`Exported ${res.data.length} invoices`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Sales &amp; Invoices</h1>
          <p>Create bills, track revenue and print invoices.</p>
        </div>
        <div className="page-actions">
          <Button variant="secondary" icon={FiDownload} onClick={handleExport} loading={exporting} disabled={!meta?.total}>
            Export CSV
          </Button>
          <Button icon={FiPlus} onClick={() => navigate('/sales/new')}>
            New Sale
          </Button>
        </div>
      </div>

      <div className="stats-grid stats-grid-3">
        <StatCard label="Revenue" value={formatCurrency(summary.revenue)} hint={hasFilters ? 'For the current filters' : 'All completed sales'} icon={FiDollarSign} tone="success" />
        <StatCard label="Profit" value={formatCurrency(summary.profit)} hint="Revenue minus cost price" icon={FiTrendingUp} tone="primary" />
        <StatCard label="Invoices" value={formatNumber(summary.count)} hint="Completed invoices" icon={FiFileText} tone="info" />
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="input-icon search">
            <FiSearch />
            <input className="form-control" placeholder="Search invoice no, customer or phone" value={search} onChange={withReset(setSearch)} aria-label="Search sales" />
          </div>
          <select className="form-control" value={status} onChange={withReset(setStatus)} aria-label="Filter by status">
            <option value="">All status</option>
            <option value="Completed">Completed</option>
            <option value="Cancelled">Cancelled</option>
          </select>
          <input type="date" className="form-control" value={from} max={to || undefined} onChange={withReset(setFrom)} aria-label="From date" />
          <input type="date" className="form-control" value={to} min={from || undefined} onChange={withReset(setTo)} aria-label="To date" />
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              Clear filters
            </Button>
          )}
        </div>

        {loading && !sales.length ? (
          <TableSkeleton columns={7} />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : !sales.length ? (
          <EmptyState
            icon={FiFileText}
            title={hasFilters ? 'No invoices match these filters' : 'No sales yet'}
            message={hasFilters ? 'Try changing or clearing the filters.' : 'Create your first invoice to start tracking revenue.'}
            action={
              !hasFilters && (
                <Button icon={FiPlus} onClick={() => navigate('/sales/new')}>
                  New Sale
                </Button>
              )
            }
          />
        ) : (
          <div className={`table-wrapper ${loading ? 'is-refreshing' : ''}`}>
            <table className="table">
              <thead>
                <tr>
                  <th>Invoice</th>
                  <th>Customer</th>
                  <th className="text-right">Items</th>
                  <th>Payment</th>
                  <th className="text-right">Total</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {sales.map((s) => (
                  <tr key={s._id}>
                    <td>
                      <Link to={`/sales/${s._id}`} className="cell-title">
                        {s.invoiceNumber}
                      </Link>
                      <div className="cell-sub">{formatDateTime(s.createdAt)}</div>
                    </td>
                    <td>
                      {s.customerName}
                      {s.customerPhone && <div className="cell-sub">{s.customerPhone}</div>}
                    </td>
                    <td className="text-right">{s.items.reduce((sum, i) => sum + i.quantity, 0)}</td>
                    <td>
                      <span className="badge badge-neutral plain">{s.paymentMethod}</span>
                    </td>
                    <td className="text-right">
                      <strong>{formatCurrency(s.grandTotal)}</strong>
                    </td>
                    <td>
                      <span className={`badge ${s.status === 'Completed' ? 'badge-success' : 'badge-danger'}`}>{s.status}</span>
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
