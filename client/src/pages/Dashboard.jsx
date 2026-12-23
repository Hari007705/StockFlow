import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiPackage, FiDollarSign, FiAlertTriangle, FiTruck, FiRepeat, FiShoppingCart, FiTrendingUp, FiFileText } from 'react-icons/fi';
import StatCard from '../components/dashboard/StatCard';
import StockMovementChart from '../components/dashboard/StockMovementChart';
import CategoryChart from '../components/dashboard/CategoryChart';
import StockMovementModal from '../components/stock/StockMovementModal';
import Button from '../components/common/Button';
import { PageLoader } from '../components/common/Loader';
import { EmptyState, ErrorState } from '../components/common/EmptyState';
import dashboardService from '../services/dashboardService';
import { getErrorMessage } from '../api/axiosClient';
import { useAuth } from '../context/AuthContext';
import { formatCurrency, formatDateTime, formatNumber } from '../utils/format';

const RANGES = [
  { label: '7 days', value: 7 },
  { label: '14 days', value: 14 },
  { label: '30 days', value: 30 },
];

const greeting = () => {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
};

export default function Dashboard() {
  const { user } = useAuth();
  const [days, setDays] = useState(7);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [stockModal, setStockModal] = useState(false);

  const loadStats = useCallback(() => {
    setLoading(true);
    setError('');
    dashboardService
      .getStats(days)
      .then(setStats)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [days]);

  useEffect(() => {
    loadStats();
  }, [loadStats]);

  if (loading && !stats) return <PageLoader />;
  if (error && !stats) return <ErrorState message={error} onRetry={loadStats} />;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>
            {greeting()}, {user?.name?.split(' ')[0]} 👋
          </h1>
          <p>Here is what is happening with your inventory today.</p>
        </div>
        <div className="page-actions">
          <Button variant="secondary" icon={FiRepeat} onClick={() => setStockModal(true)}>
            Stock In / Out
          </Button>
          <Link to="/sales/new" className="btn btn-primary">
            <FiShoppingCart size={16} /> New Sale
          </Link>
        </div>
      </div>

      <div className="stats-grid">
        <StatCard label="Today's Sales" value={formatCurrency(stats.todaySales.revenue)} hint={`${stats.todaySales.count} invoice(s) today`} icon={FiShoppingCart} tone="success" />
        <StatCard label={`Revenue (${days} days)`} value={formatCurrency(stats.sales.revenue)} hint={`${stats.sales.count} invoices`} icon={FiFileText} tone="primary" />
        <StatCard label={`Profit (${days} days)`} value={formatCurrency(stats.sales.profit)} hint="Sales minus cost price" icon={FiTrendingUp} tone="info" />
        <StatCard label="Stock Value" value={formatCurrency(stats.stockValue)} hint={`Potential profit ${formatCurrency(stats.potentialProfit)}`} icon={FiDollarSign} tone="warning" />
      </div>

      <div className="stats-grid">
        <StatCard label="Total Products" value={formatNumber(stats.totalProducts)} hint="Items in your catalogue" icon={FiPackage} tone="primary" />
        <StatCard label="Units in Stock" value={formatNumber(stats.totalUnits)} hint="Across all products" icon={FiRepeat} tone="success" />
        <StatCard label="Low / Out of Stock" value={`${stats.lowStockCount} / ${stats.outOfStockCount}`} hint="Products that need reorder" icon={FiAlertTriangle} tone="danger" />
        <StatCard label="Suppliers" value={formatNumber(stats.totalSuppliers)} hint="Active supplier partners" icon={FiTruck} tone="info" />
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <div className="card-header">
            <h3>Stock Movement</h3>
            <div className="segmented">
              {RANGES.map((r) => (
                <button key={r.value} type="button" className={days === r.value ? 'active' : ''} onClick={() => setDays(r.value)}>
                  {r.label}
                </button>
              ))}
            </div>
          </div>
          <div className="card-body">
            <StockMovementChart data={stats.stockMovement} />
          </div>
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Stock Value by Category</h3>
          </div>
          <div className="card-body">
            {stats.categoryValue.length ? (
              <CategoryChart data={stats.categoryValue} />
            ) : (
              <EmptyState title="No data yet" message="Add products to see category value." />
            )}
          </div>
        </div>
      </div>

      <div className="dashboard-grid">
        <div className="card">
          <div className="card-header">
            <h3>Recent Stock Activity</h3>
            <Link to="/stock-history">View all</Link>
          </div>
          {stats.recentTransactions.length ? (
            <ul className="list">
              {stats.recentTransactions.map((t) => (
                <li key={t._id} className="list-item">
                  <div className="min-w-0">
                    <div className="title truncate">{t.product?.name || 'Deleted product'}</div>
                    <div className="sub">
                      {t.reason} · {formatDateTime(t.createdAt)}
                    </div>
                  </div>
                  <span className={t.type === 'IN' ? 'qty-in' : 'qty-out'}>
                    {t.type === 'IN' ? '+' : '-'}
                    {formatNumber(t.quantity)} {t.product?.unit}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="No activity yet" message="Stock in and stock out entries will appear here." />
          )}
        </div>

        <div className="card">
          <div className="card-header">
            <h3>Needs Reorder</h3>
            <Link to="/low-stock">View all</Link>
          </div>
          {stats.lowStockProducts.length ? (
            <ul className="list">
              {stats.lowStockProducts.map((p) => (
                <li key={p._id} className="list-item">
                  <div className="min-w-0">
                    <Link to={`/products/${p._id}`} className="title truncate cell-title">
                      {p.name}
                    </Link>
                    <div className="sub">
                      {p.sku} · Reorder at {p.reorderLevel}
                    </div>
                  </div>
                  <span className={`badge ${p.quantity === 0 ? 'badge-danger' : 'badge-warning'} plain`}>
                    {p.quantity} {p.unit}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyState title="All stocked up" message="No products are below their reorder level." />
          )}
        </div>
      </div>

      <StockMovementModal open={stockModal} onClose={() => setStockModal(false)} onSaved={loadStats} />
    </>
  );
}
