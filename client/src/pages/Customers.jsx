import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiPlus, FiSearch, FiEdit2, FiTrash2, FiUsers, FiPhone, FiMail } from 'react-icons/fi';
import Button from '../components/common/Button';
import Pagination from '../components/common/Pagination';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { TableSkeleton } from '../components/common/Loader';
import { EmptyState, ErrorState } from '../components/common/EmptyState';
import CustomerFormModal from '../components/customers/CustomerFormModal';
import customerService from '../services/customerService';
import useDebounce from '../hooks/useDebounce';
import { getErrorMessage } from '../api/axiosClient';
import { formatCurrency, formatDate, getInitials } from '../utils/format';

export default function Customers() {
  const [customers, setCustomers] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const debouncedSearch = useDebounce(search);
  const requestId = useRef(0);

  const [formModal, setFormModal] = useState({ open: false, customer: null });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const load = useCallback(() => {
    const current = ++requestId.current;
    setLoading(true);
    setError('');
    customerService
      .getAll({ search: debouncedSearch, page, limit })
      .then((res) => {
        if (current !== requestId.current) return;
        setCustomers(res.data);
        setMeta(res.meta);
      })
      .catch((err) => current === requestId.current && setError(getErrorMessage(err)))
      .finally(() => current === requestId.current && setLoading(false));
  }, [debouncedSearch, page, limit]);

  useEffect(() => {
    load();
  }, [load]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await customerService.remove(deleteTarget._id);
      toast.success(res.message);
      setDeleteTarget(null);
      if (customers.length === 1 && page > 1) setPage(page - 1);
      else load();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const openAdd = () => setFormModal({ open: true, customer: null });

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Customers</h1>
          <p>Save regular customers and see what each one has bought.</p>
        </div>
        <div className="page-actions">
          <Button icon={FiPlus} onClick={openAdd}>
            Add Customer
          </Button>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="input-icon search">
            <FiSearch />
            <input
              className="form-control"
              placeholder="Search by name, phone, email or GSTIN"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              aria-label="Search customers"
            />
          </div>
        </div>

        {loading && !customers.length ? (
          <TableSkeleton columns={5} />
        ) : error ? (
          <ErrorState message={error} onRetry={load} />
        ) : !customers.length ? (
          debouncedSearch ? (
            <EmptyState icon={FiSearch} title="No matching customers" message="Try a different search term." />
          ) : (
            <EmptyState
              icon={FiUsers}
              title="No customers yet"
              message="Add customers to select them quickly while billing."
              action={
                <Button icon={FiPlus} onClick={openAdd}>
                  Add Customer
                </Button>
              }
            />
          )
        ) : (
          <div className={`table-wrapper ${loading ? 'is-refreshing' : ''}`}>
            <table className="table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Contact</th>
                  <th className="text-right">Invoices</th>
                  <th className="text-right">Total Spent</th>
                  <th>Last Purchase</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {customers.map((c) => (
                  <tr key={c._id}>
                    <td>
                      <div className="cell-with-avatar">
                        <span className="avatar">{getInitials(c.name)}</span>
                        <div>
                          <Link to={`/customers/${c._id}`} className="cell-title">
                            {c.name}
                          </Link>
                          <div className="cell-sub">{c.gstin ? `GSTIN ${c.gstin}` : c.address || '-'}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      {c.phone && (
                        <div className="cell-sub">
                          <FiPhone size={12} /> {c.phone}
                        </div>
                      )}
                      {c.email && (
                        <div className="cell-sub">
                          <FiMail size={12} /> {c.email}
                        </div>
                      )}
                      {!c.phone && !c.email && <span className="text-muted">-</span>}
                    </td>
                    <td className="text-right">
                      <span className="badge badge-primary plain">{c.invoiceCount}</span>
                    </td>
                    <td className="text-right">
                      <strong>{formatCurrency(c.totalSpent)}</strong>
                    </td>
                    <td>{c.lastPurchase ? formatDate(c.lastPurchase) : <span className="text-muted">Never</span>}</td>
                    <td>
                      <div className="actions">
                        <button type="button" className="icon-btn" title="Edit" onClick={() => setFormModal({ open: true, customer: c })}>
                          <FiEdit2 />
                        </button>
                        <button type="button" className="icon-btn danger" title="Delete" onClick={() => setDeleteTarget(c)}>
                          <FiTrash2 />
                        </button>
                      </div>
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

      <CustomerFormModal open={formModal.open} customer={formModal.customer} onClose={() => setFormModal({ open: false, customer: null })} onSaved={load} />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete customer?"
        message={`"${deleteTarget?.name}" will be removed. Customers with invoices cannot be deleted.`}
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </>
  );
}
