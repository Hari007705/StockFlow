import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiPrinter, FiXCircle, FiCheckCircle, FiBox } from 'react-icons/fi';
import Button from '../components/common/Button';
import ConfirmDialog from '../components/common/ConfirmDialog';
import Modal from '../components/common/Modal';
import { PageLoader } from '../components/common/Loader';
import { ErrorState } from '../components/common/EmptyState';
import PurchaseStatusBadge from '../components/purchases/PurchaseStatusBadge';
import purchaseService from '../services/purchaseService';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api/axiosClient';
import { formatCurrency, formatDate, formatDateTime, formatNumber } from '../utils/format';

export default function PurchaseOrderDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const [order, setOrder] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [action, setAction] = useState(null);
  const [working, setWorking] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    purchaseService
      .getById(id)
      .then(setOrder)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const runAction = async () => {
    setWorking(true);
    try {
      const res = action === 'receive' ? await purchaseService.receive(id) : await purchaseService.cancel(id);
      toast.success(res.message);
      setAction(null);
      load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setWorking(false);
    }
  };

  if (loading && !order) return <PageLoader />;
  if (error && !order) {
    return (
      <>
        <Link to="/purchases" className="back-link">
          <FiArrowLeft /> Back to purchase orders
        </Link>
        <div className="card">
          <ErrorState message={error} onRetry={load} />
        </div>
      </>
    );
  }

  const isPending = order.status === 'Pending';
  const supplier = order.supplier || {};
  const settings = user.settings || {};

  return (
    <>
      <Link to="/purchases" className="back-link no-print">
        <FiArrowLeft /> Back to purchase orders
      </Link>

      <div className="page-header no-print">
        <div>
          <h1>
            {order.poNumber} <PurchaseStatusBadge status={order.status} />
          </h1>
          <p>Ordered on {formatDateTime(order.createdAt)}</p>
        </div>
        <div className="page-actions">
          {isPending && (
            <>
              <Button variant="secondary" icon={FiXCircle} onClick={() => setAction('cancel')}>
                Cancel Order
              </Button>
              <Button variant="success" icon={FiCheckCircle} onClick={() => setAction('receive')}>
                Mark as Received
              </Button>
            </>
          )}
          <Button variant={isPending ? 'secondary' : 'primary'} icon={FiPrinter} onClick={() => window.print()}>
            Print
          </Button>
        </div>
      </div>

      <div className="card invoice">
        {order.status === 'Cancelled' && <div className="invoice-stamp">CANCELLED</div>}

        <div className="invoice-header">
          <div>
            <div className="brand">
              <span className="brand-logo">
                <FiBox size={18} />
              </span>
              {user.businessName || 'StockFlow'}
            </div>
            <div className="invoice-from text-muted">
              {settings.address && <div>{settings.address}</div>}
              {settings.phone && <div>Phone: {settings.phone}</div>}
              {settings.gstin && <div>GSTIN: {settings.gstin}</div>}
            </div>
          </div>
          <div className="invoice-meta">
            <h2>PURCHASE ORDER</h2>
            <div>
              <span>PO No</span>
              <strong>{order.poNumber}</strong>
            </div>
            <div>
              <span>Date</span>
              <strong>{formatDate(order.createdAt)}</strong>
            </div>
            {order.expectedDate && (
              <div>
                <span>Expected</span>
                <strong>{formatDate(order.expectedDate)}</strong>
              </div>
            )}
            {order.receivedAt && (
              <div>
                <span>Received</span>
                <strong>{formatDate(order.receivedAt)}</strong>
              </div>
            )}
          </div>
        </div>

        <div className="invoice-bill-to">
          <span className="text-muted">Supplier</span>
          <strong>{order.supplierName}</strong>
          {supplier.contactPerson && <span>Attn: {supplier.contactPerson}</span>}
          {supplier.phone && <span>{supplier.phone}</span>}
          {supplier.address && <span>{supplier.address}</span>}
        </div>

        <div className="table-wrapper">
          <table className="table invoice-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Item</th>
                <th className="text-right">Qty</th>
                <th className="text-right">Unit Cost</th>
                <th className="text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {order.items.map((item, index) => (
                <tr key={`${item.product}-${index}`}>
                  <td>{index + 1}</td>
                  <td>
                    <Link to={`/products/${item.product}`} className="cell-title">
                      {item.name}
                    </Link>
                    <div className="cell-sub">{item.sku}</div>
                  </td>
                  <td className="text-right">
                    {formatNumber(item.quantity)} {item.unit}
                  </td>
                  <td className="text-right">{formatCurrency(item.unitCost)}</td>
                  <td className="text-right">{formatCurrency(item.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="invoice-totals">
          <div className="info-list">
            <div className="info-row grand-total">
              <span>Order Total</span>
              <span>{formatCurrency(order.totalAmount)}</span>
            </div>
          </div>
        </div>

        {order.note && <p className="invoice-note">Note: {order.note}</p>}
      </div>

      {action === 'cancel' ? (
        <ConfirmDialog
          open
          title="Cancel this purchase order?"
          message={`${order.poNumber} will be cancelled. Stock will not change.`}
          confirmText="Cancel Order"
          loading={working}
          onConfirm={runAction}
          onClose={() => setAction(null)}
        />
      ) : (
        <Modal
          open={action === 'receive'}
          title="Receive goods?"
          size="sm"
          onClose={() => setAction(null)}
          footer={
            <>
              <Button variant="secondary" onClick={() => setAction(null)} disabled={working}>
                Not yet
              </Button>
              <Button variant="success" onClick={runAction} loading={working}>
                Yes, add stock
              </Button>
            </>
          }
        >
          <p>
            All {order.items.reduce((sum, i) => sum + i.quantity, 0)} units in {order.poNumber} will be added to stock and recorded in the stock
            history.
          </p>
        </Modal>
      )}
    </>
  );
}
