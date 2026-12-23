import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FiCheckCircle, FiPlusCircle, FiClipboard } from 'react-icons/fi';
import Button from '../components/common/Button';
import Pagination from '../components/common/Pagination';
import StatusBadge from '../components/common/StatusBadge';
import { TableSkeleton } from '../components/common/Loader';
import { EmptyState, ErrorState } from '../components/common/EmptyState';
import StockMovementModal from '../components/stock/StockMovementModal';
import productService from '../services/productService';
import { getErrorMessage } from '../api/axiosClient';
import { formatCurrency, formatNumber } from '../utils/format';

const TABS = [
  { value: 'low', label: 'Low Stock' },
  { value: 'out', label: 'Out of Stock' },
];

export default function LowStock() {
  const navigate = useNavigate();
  const [tab, setTab] = useState('low');
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState(null);
  const [counts, setCounts] = useState({ low: 0, out: 0 });
  const [page, setPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [restock, setRestock] = useState(null);

  const loadCounts = () =>
    Promise.all([productService.getAll({ status: 'low', limit: 1 }), productService.getAll({ status: 'out', limit: 1 })])
      .then(([low, out]) => setCounts({ low: low.meta.total, out: out.meta.total }))
      .catch(() => {});

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    productService
      .getAll({ status: tab, sort: 'qty_asc', page, limit: 10 })
      .then((res) => {
        setProducts(res.data);
        setMeta(res.meta);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [tab, page]);

  useEffect(() => {
    load();
  }, [load]);

  useEffect(() => {
    loadCounts();
  }, []);

  const handleRestocked = () => {
    load();
    loadCounts();
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Low Stock Alerts</h1>
          <p>Products at or below their reorder level. Order from the supplier or restock directly.</p>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="segmented">
            {TABS.map((t) => (
              <button
                key={t.value}
                type="button"
                className={tab === t.value ? 'active' : ''}
                onClick={() => {
                  setTab(t.value);
                  setPage(1);
                }}
              >
                {t.label} ({counts[t.value]})
              </button>
            ))}
          </div>
        </div>

        {loading && !products.length ? (
          <TableSkeleton columns={6} />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : !products.length ? (
          <EmptyState
            icon={FiCheckCircle}
            title={tab === 'low' ? 'No low stock products' : 'Nothing is out of stock'}
            message="Great! Your inventory levels are healthy."
          />
        ) : (
          <div className={`table-wrapper ${loading ? 'is-refreshing' : ''}`}>
            <table className="table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Supplier</th>
                  <th className="text-right">In Stock</th>
                  <th className="text-right">Reorder Level</th>
                  <th className="text-right">Suggested Order</th>
                  <th>Status</th>
                  <th className="text-right">Action</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => {
                  // Suggest ordering enough to reach twice the reorder level.
                  const suggested = Math.max(p.reorderLevel * 2 - p.quantity, 1);
                  return (
                    <tr key={p._id}>
                      <td>
                        <Link to={`/products/${p._id}`} className="cell-title">
                          {p.name}
                        </Link>
                        <div className="cell-sub">{p.sku}</div>
                      </td>
                      <td>{p.supplier?.name || <span className="text-muted">-</span>}</td>
                      <td className="text-right">
                        <strong className={p.quantity === 0 ? 'qty-out' : ''}>{formatNumber(p.quantity)}</strong> {p.unit}
                      </td>
                      <td className="text-right">{p.reorderLevel}</td>
                      <td className="text-right">
                        {suggested} {p.unit}
                        <div className="cell-sub">≈ {formatCurrency(suggested * p.costPrice)}</div>
                      </td>
                      <td>
                        <StatusBadge status={p.stockStatus} />
                      </td>
                      <td>
                        <div className="actions">
                          <Button size="sm" variant="secondary" icon={FiClipboard} onClick={() => navigate(`/purchases/new?productId=${p._id}`)} title="Create purchase order">
                            Order
                          </Button>
                          <Button size="sm" variant="success" icon={FiPlusCircle} onClick={() => setRestock(p)}>
                            Restock
                          </Button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {!error && <Pagination meta={meta} onPageChange={setPage} />}
      </div>

      <StockMovementModal open={Boolean(restock)} product={restock} defaultType="IN" onClose={() => setRestock(null)} onSaved={handleRestocked} />
    </>
  );
}
