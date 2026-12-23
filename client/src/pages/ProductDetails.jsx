import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiEdit2, FiRepeat, FiTrash2, FiClock, FiImage } from 'react-icons/fi';
import Button from '../components/common/Button';
import StatusBadge from '../components/common/StatusBadge';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { PageLoader } from '../components/common/Loader';
import { EmptyState, ErrorState } from '../components/common/EmptyState';
import ProductFormModal from '../components/products/ProductFormModal';
import StockMovementModal from '../components/stock/StockMovementModal';
import productService from '../services/productService';
import { getErrorMessage } from '../api/axiosClient';
import { formatCurrency, formatDate, formatDateTime, formatNumber, getImageUrl } from '../utils/format';

export default function ProductDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [product, setProduct] = useState(null);
  const [transactions, setTransactions] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editOpen, setEditOpen] = useState(false);
  const [stockOpen, setStockOpen] = useState(false);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    productService
      .getById(id)
      .then((res) => {
        setProduct(res.data);
        setTransactions(res.transactions);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await productService.remove(id);
      toast.success(res.message);
      navigate('/products', { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err));
      setDeleting(false);
    }
  };

  if (loading && !product) return <PageLoader />;
  if (error && !product) {
    return (
      <>
        <Link to="/products" className="back-link">
          <FiArrowLeft /> Back to products
        </Link>
        <div className="card">
          <ErrorState message={error} onRetry={load} />
        </div>
      </>
    );
  }

  const margin = product.sellingPrice - product.costPrice;
  const marginPct = product.sellingPrice ? Math.round((margin / product.sellingPrice) * 100) : 0;

  return (
    <>
      <Link to="/products" className="back-link">
        <FiArrowLeft /> Back to products
      </Link>

      <div className="page-header">
        <div>
          <h1>{product.name}</h1>
          <p>
            {product.sku} · {product.category}
          </p>
        </div>
        <div className="page-actions">
          <Button variant="secondary" icon={FiTrash2} onClick={() => setConfirmOpen(true)}>
            Delete
          </Button>
          <Button variant="secondary" icon={FiEdit2} onClick={() => setEditOpen(true)}>
            Edit
          </Button>
          <Button icon={FiRepeat} onClick={() => setStockOpen(true)}>
            Stock In / Out
          </Button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="card">
          <div className="card-header">
            <h3>Product Information</h3>
            <StatusBadge status={product.stockStatus} />
          </div>
          <div className="card-body info-list">
            <div className="product-image">
              {product.image ? <img src={getImageUrl(product.image)} alt={product.name} /> : <FiImage size={40} />}
            </div>
            <div className="info-row">
              <span>Current stock</span>
              <span>
                {formatNumber(product.quantity)} {product.unit}
              </span>
            </div>
            <div className="info-row">
              <span>Reorder level</span>
              <span>
                {product.reorderLevel} {product.unit}
              </span>
            </div>
            <div className="info-row">
              <span>Cost price</span>
              <span>{formatCurrency(product.costPrice)}</span>
            </div>
            <div className="info-row">
              <span>Selling price</span>
              <span>{formatCurrency(product.sellingPrice)}</span>
            </div>
            <div className="info-row">
              <span>Margin</span>
              <span>
                {formatCurrency(margin)} ({marginPct}%)
              </span>
            </div>
            <div className="info-row">
              <span>Supplier</span>
              <span>{product.supplier?.name || '-'}</span>
            </div>
            {product.supplier?.phone && (
              <div className="info-row">
                <span>Supplier phone</span>
                <span>{product.supplier.phone}</span>
              </div>
            )}
            <div className="info-row">
              <span>Added on</span>
              <span>{formatDate(product.createdAt)}</span>
            </div>
            {product.description && <p className="text-muted">{product.description}</p>}
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <div className="mini-stats">
              <div className="mini-stat">
                <div className="label">Stock value (cost)</div>
                <div className="value">{formatCurrency(product.quantity * product.costPrice)}</div>
              </div>
              <div className="mini-stat">
                <div className="label">Retail value</div>
                <div className="value">{formatCurrency(product.quantity * product.sellingPrice)}</div>
              </div>
              <div className="mini-stat">
                <div className="label">Potential profit</div>
                <div className="value">{formatCurrency(product.quantity * margin)}</div>
              </div>
            </div>
          </div>
          <div className="card-header">
            <h3>Recent Stock History</h3>
            <Link to={`/stock-history?productId=${product._id}`}>Full history</Link>
          </div>
          {transactions.length ? (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Date</th>
                    <th>Type</th>
                    <th>Reason</th>
                    <th className="text-right">Qty</th>
                    <th className="text-right">Balance</th>
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((t) => (
                    <tr key={t._id}>
                      <td>{formatDateTime(t.createdAt)}</td>
                      <td>
                        <span className={`badge ${t.type === 'IN' ? 'badge-success' : 'badge-danger'}`}>{t.type === 'IN' ? 'Stock In' : 'Stock Out'}</span>
                      </td>
                      <td>
                        {t.reason}
                        {t.note && <div className="cell-sub">{t.note}</div>}
                      </td>
                      <td className={`text-right ${t.type === 'IN' ? 'qty-in' : 'qty-out'}`}>
                        {t.type === 'IN' ? '+' : '-'}
                        {formatNumber(t.quantity)}
                      </td>
                      <td className="text-right">{formatNumber(t.balanceAfter)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState icon={FiClock} title="No stock movements yet" message="Use Stock In / Out to record the first movement." />
          )}
        </div>
      </div>

      <ProductFormModal open={editOpen} product={product} onClose={() => setEditOpen(false)} onSaved={load} />
      <StockMovementModal open={stockOpen} product={product} onClose={() => setStockOpen(false)} onSaved={load} />
      <ConfirmDialog
        open={confirmOpen}
        title="Delete product?"
        message={`"${product.name}" and its entire stock history will be permanently deleted.`}
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setConfirmOpen(false)}
      />
    </>
  );
}
