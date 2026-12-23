import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiPrinter, FiXCircle, FiBox } from 'react-icons/fi';
import Button from '../components/common/Button';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { PageLoader } from '../components/common/Loader';
import { ErrorState } from '../components/common/EmptyState';
import saleService from '../services/saleService';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage } from '../api/axiosClient';
import { formatCurrency, formatDateTime, formatNumber } from '../utils/format';

export default function InvoiceDetails() {
  const { id } = useParams();
  const { user } = useAuth();
  const [sale, setSale] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    saleService
      .getById(id)
      .then(setSale)
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  const handleCancel = async () => {
    setCancelling(true);
    try {
      const res = await saleService.cancel(id);
      toast.success(res.message);
      setSale(res.data);
      setConfirmOpen(false);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setCancelling(false);
    }
  };

  if (loading && !sale) return <PageLoader />;
  if (error && !sale) {
    return (
      <>
        <Link to="/sales" className="back-link">
          <FiArrowLeft /> Back to sales
        </Link>
        <div className="card">
          <ErrorState message={error} onRetry={load} />
        </div>
      </>
    );
  }

  const isCancelled = sale.status === 'Cancelled';
  const settings = user.settings || {};

  return (
    <>
      <Link to="/sales" className="back-link no-print">
        <FiArrowLeft /> Back to sales
      </Link>

      <div className="page-header no-print">
        <div>
          <h1>Invoice {sale.invoiceNumber}</h1>
          <p>{formatDateTime(sale.createdAt)}</p>
        </div>
        <div className="page-actions">
          {!isCancelled && (
            <Button variant="secondary" icon={FiXCircle} onClick={() => setConfirmOpen(true)}>
              Cancel Invoice
            </Button>
          )}
          <Button icon={FiPrinter} onClick={() => window.print()}>
            Print / Save PDF
          </Button>
        </div>
      </div>

      <div className="card invoice">
        {isCancelled && <div className="invoice-stamp">CANCELLED</div>}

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
              {!settings.address && !settings.phone && <div>{user.email}</div>}
            </div>
          </div>
          <div className="invoice-meta">
            <h2>INVOICE</h2>
            <div>
              <span>Invoice No</span>
              <strong>{sale.invoiceNumber}</strong>
            </div>
            <div>
              <span>Date</span>
              <strong>{formatDateTime(sale.createdAt)}</strong>
            </div>
            <div>
              <span>Payment</span>
              <strong>{sale.paymentMethod}</strong>
            </div>
          </div>
        </div>

        <div className="invoice-bill-to">
          <span className="text-muted">Bill To</span>
          {sale.customer ? (
            <Link to={`/customers/${sale.customer}`} className="cell-title no-print-link">
              <strong>{sale.customerName}</strong>
            </Link>
          ) : (
            <strong>{sale.customerName}</strong>
          )}
          {sale.customerPhone && <span>{sale.customerPhone}</span>}
        </div>

        <div className="table-wrapper">
          <table className="table invoice-table">
            <thead>
              <tr>
                <th>#</th>
                <th>Item</th>
                <th className="text-right">Qty</th>
                <th className="text-right">Rate</th>
                <th className="text-right">Amount</th>
              </tr>
            </thead>
            <tbody>
              {sale.items.map((item, index) => (
                <tr key={`${item.product}-${index}`}>
                  <td>{index + 1}</td>
                  <td>
                    <div className="cell-title">{item.name}</div>
                    <div className="cell-sub">{item.sku}</div>
                  </td>
                  <td className="text-right">
                    {formatNumber(item.quantity)} {item.unit}
                  </td>
                  <td className="text-right">{formatCurrency(item.unitPrice)}</td>
                  <td className="text-right">{formatCurrency(item.total)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>

        <div className="invoice-totals">
          <div className="info-list">
            <div className="info-row">
              <span>Subtotal</span>
              <span>{formatCurrency(sale.subtotal)}</span>
            </div>
            {sale.discount > 0 && (
              <div className="info-row">
                <span>Discount</span>
                <span>- {formatCurrency(sale.discount)}</span>
              </div>
            )}
            {sale.taxRate > 0 && (
              <>
                <div className="info-row">
                  <span>CGST ({sale.taxRate / 2}%)</span>
                  <span>{formatCurrency(sale.taxAmount / 2)}</span>
                </div>
                <div className="info-row">
                  <span>SGST ({sale.taxRate / 2}%)</span>
                  <span>{formatCurrency(sale.taxAmount / 2)}</span>
                </div>
              </>
            )}
            <div className="info-row grand-total">
              <span>Grand Total</span>
              <span>{formatCurrency(sale.grandTotal)}</span>
            </div>
          </div>
        </div>

        {sale.note && <p className="invoice-note">Note: {sale.note}</p>}
        <p className="invoice-footer">{settings.invoiceFooter || 'Thank you for your business!'}</p>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Cancel this invoice?"
        message={`${sale.invoiceNumber} will be marked as cancelled and all items will be added back to stock.`}
        confirmText="Cancel Invoice"
        loading={cancelling}
        onConfirm={handleCancel}
        onClose={() => setConfirmOpen(false)}
      />
    </>
  );
}
