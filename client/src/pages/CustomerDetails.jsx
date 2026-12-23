import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { FiArrowLeft, FiEdit2, FiShoppingCart, FiFileText } from 'react-icons/fi';
import Button from '../components/common/Button';
import { PageLoader } from '../components/common/Loader';
import { EmptyState, ErrorState } from '../components/common/EmptyState';
import CustomerFormModal from '../components/customers/CustomerFormModal';
import customerService from '../services/customerService';
import { getErrorMessage } from '../api/axiosClient';
import { formatCurrency, formatDate, formatDateTime, getInitials } from '../utils/format';

export default function CustomerDetails() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [customer, setCustomer] = useState(null);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [editOpen, setEditOpen] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    setError('');
    customerService
      .getById(id)
      .then((res) => {
        setCustomer(res.data);
        setInvoices(res.invoices);
      })
      .catch((err) => setError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    load();
  }, [load]);

  if (loading && !customer) return <PageLoader />;
  if (error && !customer) {
    return (
      <>
        <Link to="/customers" className="back-link">
          <FiArrowLeft /> Back to customers
        </Link>
        <div className="card">
          <ErrorState message={error} onRetry={load} />
        </div>
      </>
    );
  }

  return (
    <>
      <Link to="/customers" className="back-link">
        <FiArrowLeft /> Back to customers
      </Link>

      <div className="page-header">
        <div className="cell-with-avatar">
          <span className="avatar avatar-lg">{getInitials(customer.name)}</span>
          <div>
            <h1>{customer.name}</h1>
            <p>Customer since {formatDate(customer.createdAt)}</p>
          </div>
        </div>
        <div className="page-actions">
          <Button variant="secondary" icon={FiEdit2} onClick={() => setEditOpen(true)}>
            Edit
          </Button>
          <Button icon={FiShoppingCart} onClick={() => navigate(`/sales/new?customerId=${customer._id}`)}>
            New Sale
          </Button>
        </div>
      </div>

      <div className="detail-grid">
        <div className="card">
          <div className="card-header">
            <h3>Contact Details</h3>
          </div>
          <div className="card-body info-list">
            <div className="info-row">
              <span>Phone</span>
              <span>{customer.phone || '-'}</span>
            </div>
            <div className="info-row">
              <span>Email</span>
              <span>{customer.email || '-'}</span>
            </div>
            <div className="info-row">
              <span>GSTIN</span>
              <span>{customer.gstin || '-'}</span>
            </div>
            <div className="info-row">
              <span>Address</span>
              <span>{customer.address || '-'}</span>
            </div>
            {customer.notes && <p className="text-muted">{customer.notes}</p>}
          </div>
        </div>

        <div className="card">
          <div className="card-body">
            <div className="mini-stats">
              <div className="mini-stat">
                <div className="label">Total spent</div>
                <div className="value">{formatCurrency(customer.totalSpent)}</div>
              </div>
              <div className="mini-stat">
                <div className="label">Invoices</div>
                <div className="value">{customer.invoiceCount}</div>
              </div>
              <div className="mini-stat">
                <div className="label">Average bill</div>
                <div className="value">{formatCurrency(customer.averageBill)}</div>
              </div>
            </div>
          </div>
          <div className="card-header">
            <h3>Purchase History</h3>
          </div>
          {invoices.length ? (
            <div className="table-wrapper">
              <table className="table">
                <thead>
                  <tr>
                    <th>Invoice</th>
                    <th>Date</th>
                    <th className="text-right">Items</th>
                    <th className="text-right">Total</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {invoices.map((inv) => (
                    <tr key={inv._id}>
                      <td>
                        <Link to={`/sales/${inv._id}`} className="cell-title">
                          {inv.invoiceNumber}
                        </Link>
                      </td>
                      <td>{formatDateTime(inv.createdAt)}</td>
                      <td className="text-right">{inv.items.reduce((sum, i) => sum + i.quantity, 0)}</td>
                      <td className="text-right">{formatCurrency(inv.grandTotal)}</td>
                      <td>
                        <span className={`badge ${inv.status === 'Completed' ? 'badge-success' : 'badge-danger'}`}>{inv.status}</span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <EmptyState icon={FiFileText} title="No purchases yet" message="Invoices for this customer will appear here." />
          )}
        </div>
      </div>

      <CustomerFormModal open={editOpen} customer={customer} onClose={() => setEditOpen(false)} onSaved={load} />
    </>
  );
}
