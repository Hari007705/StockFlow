import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiPlus, FiDownload, FiRepeat } from 'react-icons/fi';
import Button from '../components/common/Button';
import Pagination from '../components/common/Pagination';
import { TableSkeleton } from '../components/common/Loader';
import { EmptyState, ErrorState } from '../components/common/EmptyState';
import StockMovementModal from '../components/stock/StockMovementModal';
import stockService from '../services/stockService';
import productService from '../services/productService';
import exportCsv from '../utils/exportCsv';
import { getErrorMessage } from '../api/axiosClient';
import { formatCurrency, formatDateTime, formatNumber } from '../utils/format';

const CSV_COLUMNS = [
  { label: 'Date', value: (t) => new Date(t.createdAt).toLocaleString('en-IN') },
  { label: 'Product', value: (t) => t.product?.name || 'Deleted product' },
  { label: 'SKU', value: (t) => t.product?.sku || '' },
  { label: 'Type', value: (t) => t.type },
  { label: 'Reason', value: (t) => t.reason },
  { label: 'Quantity', value: (t) => t.quantity },
  { label: 'Balance After', value: (t) => t.balanceAfter },
  { label: 'Unit Price', value: (t) => t.unitPrice },
  { label: 'Note', value: (t) => t.note },
];

export default function StockHistory() {
  const [searchParams, setSearchParams] = useSearchParams();
  const productId = searchParams.get('productId') || '';

  const [transactions, setTransactions] = useState([]);
  const [meta, setMeta] = useState(null);
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);

  const [type, setType] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(20);
  const requestId = useRef(0);

  const filters = { productId, type, from, to };

  const load = useCallback(() => {
    const current = ++requestId.current;
    setLoading(true);
    setError('');
    stockService
      .getTransactions({ productId, type, from, to, page, limit })
      .then((res) => {
        if (current !== requestId.current) return;
        setTransactions(res.data);
        setMeta(res.meta);
      })
      .catch((err) => current === requestId.current && setError(getErrorMessage(err)))
      .finally(() => current === requestId.current && setLoading(false));
  }, [productId, type, from, to, page, limit]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    productService.getOptions().then(setProducts).catch(() => {});
  }, []);

  const resetPage = (setter) => (e) => {
    setter(e.target.value);
    setPage(1);
  };

  const setProductFilter = (e) => {
    const { value } = e.target;
    setSearchParams(value ? { productId: value } : {});
    setPage(1);
  };

  const hasFilters = Boolean(productId || type || from || to);

  const clearFilters = () => {
    setSearchParams({});
    setType('');
    setFrom('');
    setTo('');
    setPage(1);
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await stockService.getTransactions({ ...filters, page: 1, limit: 100 });
      exportCsv('stock-history', CSV_COLUMNS, res.data);
      toast.success(`Exported ${res.data.length} entries`);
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
          <h1>Stock History</h1>
          <p>Complete ledger of every stock in and stock out entry.</p>
        </div>
        <div className="page-actions">
          <Button variant="secondary" icon={FiDownload} onClick={handleExport} loading={exporting} disabled={!meta?.total}>
            Export CSV
          </Button>
          <Button icon={FiPlus} onClick={() => setModalOpen(true)}>
            New Entry
          </Button>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <select className="form-control" value={productId} onChange={setProductFilter} aria-label="Filter by product">
            <option value="">All products</option>
            {products.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name} ({p.sku})
              </option>
            ))}
          </select>
          <select className="form-control" value={type} onChange={resetPage(setType)} aria-label="Filter by type">
            <option value="">All types</option>
            <option value="IN">Stock In</option>
            <option value="OUT">Stock Out</option>
          </select>
          <input type="date" className="form-control" value={from} max={to || undefined} onChange={resetPage(setFrom)} aria-label="From date" />
          <input type="date" className="form-control" value={to} min={from || undefined} onChange={resetPage(setTo)} aria-label="To date" />
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              Clear filters
            </Button>
          )}
        </div>

        {loading && !transactions.length ? (
          <TableSkeleton columns={7} />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : !transactions.length ? (
          <EmptyState
            icon={FiRepeat}
            title={hasFilters ? 'No entries match these filters' : 'No stock movements yet'}
            message={hasFilters ? 'Try changing or clearing the filters.' : 'Record a stock in or stock out to see it here.'}
          />
        ) : (
          <div className={`table-wrapper ${loading ? 'is-refreshing' : ''}`}>
            <table className="table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Product</th>
                  <th>Type</th>
                  <th>Reason</th>
                  <th className="text-right">Quantity</th>
                  <th className="text-right">Balance</th>
                  <th className="text-right">Unit Price</th>
                </tr>
              </thead>
              <tbody>
                {transactions.map((t) => (
                  <tr key={t._id}>
                    <td>{formatDateTime(t.createdAt)}</td>
                    <td>
                      {t.product ? (
                        <Link to={`/products/${t.product._id}`} className="cell-title">
                          {t.product.name}
                        </Link>
                      ) : (
                        <span className="text-muted">Deleted product</span>
                      )}
                      <div className="cell-sub">{t.product?.sku}</div>
                    </td>
                    <td>
                      <span className={`badge ${t.type === 'IN' ? 'badge-success' : 'badge-danger'}`}>{t.type === 'IN' ? 'Stock In' : 'Stock Out'}</span>
                    </td>
                    <td>
                      {t.reason}
                      {t.note && <div className="cell-sub">{t.note}</div>}
                    </td>
                    <td className={`text-right ${t.type === 'IN' ? 'qty-in' : 'qty-out'}`}>
                      {t.type === 'IN' ? '+' : '-'}
                      {formatNumber(t.quantity)} {t.product?.unit}
                    </td>
                    <td className="text-right">{formatNumber(t.balanceAfter)}</td>
                    <td className="text-right">{formatCurrency(t.unitPrice)}</td>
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

      <StockMovementModal open={modalOpen} onClose={() => setModalOpen(false)} onSaved={load} />
    </>
  );
}
