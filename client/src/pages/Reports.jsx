import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiDollarSign, FiTrendingUp, FiFileText, FiShoppingBag, FiDownload, FiPrinter, FiPercent, FiTruck } from 'react-icons/fi';
import Button from '../components/common/Button';
import StatCard from '../components/dashboard/StatCard';
import RevenueChart from '../components/dashboard/RevenueChart';
import { PageLoader } from '../components/common/Loader';
import { EmptyState, ErrorState } from '../components/common/EmptyState';
import reportService from '../services/reportService';
import exportCsv from '../utils/exportCsv';
import { getErrorMessage } from '../api/axiosClient';
import { formatCurrency, formatNumber } from '../utils/format';

const toInput = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;

const daysBack = (n) => {
  const d = new Date();
  d.setDate(d.getDate() - (n - 1));
  return toInput(d);
};

const PRESETS = [
  { key: '7d', label: '7 days', range: () => [daysBack(7), toInput(new Date())] },
  { key: '30d', label: '30 days', range: () => [daysBack(30), toInput(new Date())] },
  { key: '90d', label: '90 days', range: () => [daysBack(90), toInput(new Date())] },
  {
    key: 'month',
    label: 'This month',
    range: () => {
      const now = new Date();
      return [toInput(new Date(now.getFullYear(), now.getMonth(), 1)), toInput(now)];
    },
  },
  {
    key: 'year',
    label: 'This year',
    range: () => {
      const now = new Date();
      return [toInput(new Date(now.getFullYear(), 0, 1)), toInput(now)];
    },
  },
];

const PAYMENT_TONES = { Cash: 'tone-success', UPI: 'tone-primary', Card: 'tone-info' };

export default function Reports() {
  const [preset, setPreset] = useState('30d');
  const [[from, to], setRange] = useState(PRESETS[1].range());
  const [report, setReport] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = useCallback(() => {
    if (from > to) {
      setError('"From" date must be before "To" date');
      setLoading(false);
      return;
    }
    setLoading(true);
    setError('');
    reportService
      .getSalesReport({ from, to })
      .then(setReport)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [from, to]);

  useEffect(() => {
    load();
  }, [load]);

  const choosePreset = (p) => {
    setPreset(p.key);
    setRange(p.range());
  };

  const setCustom = (index) => (e) => {
    setPreset('custom');
    setRange((prev) => (index === 0 ? [e.target.value, prev[1]] : [prev[0], e.target.value]));
  };

  const exportProducts = () => {
    exportCsv(
      'top-products',
      [
        { label: 'Product', value: (p) => p.name },
        { label: 'SKU', value: (p) => p.sku },
        { label: 'Quantity Sold', value: (p) => p.quantity },
        { label: 'Revenue', value: (p) => p.revenue },
        { label: 'Profit', value: (p) => p.profit },
      ],
      report.topProducts
    );
    toast.success('Top products exported');
  };

  const exportTrend = () => {
    exportCsv(
      'sales-trend',
      [
        { label: report.range.groupBy === 'month' ? 'Month' : 'Date', value: (t) => t.period },
        { label: 'Invoices', value: (t) => t.invoices },
        { label: 'Revenue', value: (t) => t.revenue },
        { label: 'Profit', value: (t) => t.profit },
      ],
      report.trend
    );
    toast.success('Sales trend exported');
  };

  if (loading && !report) return <PageLoader />;

  const s = report?.summary;
  const maxCategory = Math.max(...(report?.categories.map((c) => c.revenue) || [0]), 1);
  const totalPayments = report?.payments.reduce((sum, p) => sum + p.revenue, 0) || 1;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Reports</h1>
          <p>Sales performance, best sellers and profit for any period.</p>
        </div>
        <div className="page-actions no-print">
          <Button variant="secondary" icon={FiDownload} onClick={exportTrend} disabled={!report?.summary.invoices}>
            Export Trend
          </Button>
          <Button variant="secondary" icon={FiPrinter} onClick={() => window.print()} disabled={!report}>
            Print
          </Button>
        </div>
      </div>

      <div className="card mb-20 no-print">
        <div className="toolbar">
          <div className="segmented segmented-wrap">
            {PRESETS.map((p) => (
              <button key={p.key} type="button" className={preset === p.key ? 'active' : ''} onClick={() => choosePreset(p)}>
                {p.label}
              </button>
            ))}
          </div>
          <div className="toolbar-end date-range">
            <input type="date" className="form-control" value={from} max={to} onChange={setCustom(0)} aria-label="From date" />
            <span className="text-muted">to</span>
            <input type="date" className="form-control" value={to} min={from} max={toInput(new Date())} onChange={setCustom(1)} aria-label="To date" />
          </div>
        </div>
      </div>

      {error ? (
        <div className="card">
          <ErrorState message={error} onRetry={load} />
        </div>
      ) : (
        <div className={loading ? 'is-refreshing' : ''}>
          <div className="stats-grid">
            <StatCard label="Revenue" value={formatCurrency(s.revenue)} hint={`GST collected ${formatCurrency(s.tax)}`} icon={FiDollarSign} tone="success" />
            <StatCard label="Profit" value={formatCurrency(s.profit)} hint={`${s.margin.toFixed(1)}% margin`} icon={FiTrendingUp} tone="primary" />
            <StatCard label="Invoices" value={formatNumber(s.invoices)} hint={`Average bill ${formatCurrency(s.averageBill)}`} icon={FiFileText} tone="info" />
            <StatCard label="Items Sold" value={formatNumber(s.itemsSold)} hint={`Discounts given ${formatCurrency(s.discount)}`} icon={FiShoppingBag} tone="warning" />
          </div>

          <div className="dashboard-grid">
            <div className="card">
              <div className="card-header">
                <h3>Revenue &amp; Profit</h3>
                <span className="text-muted">{report.range.groupBy === 'month' ? 'By month' : 'By day'}</span>
              </div>
              <div className="card-body">
                {s.invoices ? <RevenueChart data={report.trend} groupBy={report.range.groupBy} /> : <EmptyState title="No sales in this period" message="Choose a different date range." />}
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h3>Payment Methods</h3>
              </div>
              {report.payments.length ? (
                <ul className="list">
                  {report.payments.map((p) => (
                    <li key={p.method} className="list-item">
                      <div className="cell-with-avatar">
                        <span className={`stat-icon ${PAYMENT_TONES[p.method] || 'tone-primary'}`}>
                          <FiPercent size={18} />
                        </span>
                        <div>
                          <div className="title">{p.method}</div>
                          <div className="sub">{p.count} invoices</div>
                        </div>
                      </div>
                      <div className="text-right">
                        <strong>{formatCurrency(p.revenue)}</strong>
                        <div className="sub">{Math.round((p.revenue / totalPayments) * 100)}%</div>
                      </div>
                    </li>
                  ))}
                  <li className="list-item">
                    <div className="cell-with-avatar">
                      <span className="stat-icon tone-warning">
                        <FiTruck size={18} />
                      </span>
                      <div>
                        <div className="title">Purchases received</div>
                        <div className="sub">{s.purchaseOrders} purchase orders</div>
                      </div>
                    </div>
                    <strong>{formatCurrency(s.purchases)}</strong>
                  </li>
                </ul>
              ) : (
                <EmptyState title="No payments" message="No completed invoices in this period." />
              )}
            </div>
          </div>

          <div className="dashboard-grid">
            <div className="card">
              <div className="card-header">
                <h3>Top Selling Products</h3>
                <Button variant="ghost" size="sm" icon={FiDownload} onClick={exportProducts} disabled={!report.topProducts.length} className="no-print">
                  CSV
                </Button>
              </div>
              {report.topProducts.length ? (
                <div className="table-wrapper">
                  <table className="table">
                    <thead>
                      <tr>
                        <th>#</th>
                        <th>Product</th>
                        <th className="text-right">Sold</th>
                        <th className="text-right">Revenue</th>
                        <th className="text-right">Profit</th>
                      </tr>
                    </thead>
                    <tbody>
                      {report.topProducts.map((p, index) => (
                        <tr key={p.productId}>
                          <td>{index + 1}</td>
                          <td>
                            <Link to={`/products/${p.productId}`} className="cell-title">
                              {p.name}
                            </Link>
                            <div className="cell-sub">{p.sku}</div>
                          </td>
                          <td className="text-right">
                            {formatNumber(p.quantity)} {p.unit}
                          </td>
                          <td className="text-right">{formatCurrency(p.revenue)}</td>
                          <td className="text-right qty-in">{formatCurrency(p.profit)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <EmptyState title="No products sold" message="Nothing was sold in this period." />
              )}
            </div>

            <div>
              <div className="card mb-20">
                <div className="card-header">
                  <h3>Sales by Category</h3>
                </div>
                <div className="card-body">
                  {report.categories.length ? (
                    <div className="bar-list">
                      {report.categories.map((c) => (
                        <div key={c.category} className="bar-row">
                          <div className="bar-label">
                            <span>{c.category}</span>
                            <strong>{formatCurrency(c.revenue)}</strong>
                          </div>
                          <div className="bar-track">
                            <div className="bar-fill" style={{ width: `${(c.revenue / maxCategory) * 100}%` }} />
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-muted">No category data.</p>
                  )}
                </div>
              </div>

              <div className="card">
                <div className="card-header">
                  <h3>Top Customers</h3>
                  <Link to="/customers" className="no-print">
                    View all
                  </Link>
                </div>
                {report.topCustomers.length ? (
                  <ul className="list">
                    {report.topCustomers.map((c) => (
                      <li key={c.name} className="list-item">
                        <div className="min-w-0">
                          <div className="title truncate">{c.name}</div>
                          <div className="sub">{c.invoices} invoices</div>
                        </div>
                        <strong>{formatCurrency(c.revenue)}</strong>
                      </li>
                    ))}
                  </ul>
                ) : (
                  <EmptyState title="No saved customers" message="Bills for saved customers will appear here." />
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
