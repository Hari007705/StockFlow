import { useCallback, useEffect, useRef, useState } from 'react';
import toast from 'react-hot-toast';
import { FiPlus, FiSearch, FiEdit2, FiTrash2, FiTruck, FiPhone, FiMail } from 'react-icons/fi';
import Button from '../components/common/Button';
import Pagination from '../components/common/Pagination';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { TableSkeleton } from '../components/common/Loader';
import { EmptyState, ErrorState } from '../components/common/EmptyState';
import SupplierFormModal from '../components/suppliers/SupplierFormModal';
import supplierService from '../services/supplierService';
import useDebounce from '../hooks/useDebounce';
import { getErrorMessage } from '../api/axiosClient';
import { getInitials } from '../utils/format';

export default function Suppliers() {
  const [suppliers, setSuppliers] = useState([]);
  const [meta, setMeta] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const debouncedSearch = useDebounce(search);
  const requestId = useRef(0);

  const [formModal, setFormModal] = useState({ open: false, supplier: null });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const loadSuppliers = useCallback(() => {
    const current = ++requestId.current;
    setLoading(true);
    setError('');
    supplierService
      .getAll({ search: debouncedSearch, page, limit })
      .then((res) => {
        if (current !== requestId.current) return;
        setSuppliers(res.data);
        setMeta(res.meta);
      })
      .catch((err) => current === requestId.current && setError(getErrorMessage(err)))
      .finally(() => current === requestId.current && setLoading(false));
  }, [debouncedSearch, page, limit]);

  useEffect(() => {
    loadSuppliers();
  }, [loadSuppliers]);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await supplierService.remove(deleteTarget._id);
      toast.success(res.message);
      setDeleteTarget(null);
      if (suppliers.length === 1 && page > 1) setPage(page - 1);
      else loadSuppliers();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Suppliers</h1>
          <p>Keep track of the vendors who supply your products.</p>
        </div>
        <div className="page-actions">
          <Button icon={FiPlus} onClick={() => setFormModal({ open: true, supplier: null })}>
            Add Supplier
          </Button>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="input-icon search">
            <FiSearch />
            <input
              className="form-control"
              placeholder="Search by name, contact, email or phone"
              value={search}
              onChange={(e) => {
                setSearch(e.target.value);
                setPage(1);
              }}
              aria-label="Search suppliers"
            />
          </div>
        </div>

        {loading && !suppliers.length ? (
          <TableSkeleton columns={5} />
        ) : error ? (
          <ErrorState message={error} onRetry={loadSuppliers} />
        ) : !suppliers.length ? (
          debouncedSearch ? (
            <EmptyState icon={FiSearch} title="No matching suppliers" message="Try a different search term." />
          ) : (
            <EmptyState
              icon={FiTruck}
              title="No suppliers yet"
              message="Add suppliers so you can link them to products."
              action={
                <Button icon={FiPlus} onClick={() => setFormModal({ open: true, supplier: null })}>
                  Add Supplier
                </Button>
              }
            />
          )
        ) : (
          <div className={`table-wrapper ${loading ? 'is-refreshing' : ''}`}>
            <table className="table">
              <thead>
                <tr>
                  <th>Supplier</th>
                  <th>Contact</th>
                  <th>Address</th>
                  <th className="text-right">Products</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {suppliers.map((s) => (
                  <tr key={s._id}>
                    <td>
                      <div className="cell-with-avatar">
                        <span className="avatar">{getInitials(s.name)}</span>
                        <div>
                          <div className="cell-title">{s.name}</div>
                          <div className="cell-sub">{s.contactPerson || '-'}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      {s.phone && (
                        <div className="cell-sub">
                          <FiPhone size={12} /> {s.phone}
                        </div>
                      )}
                      {s.email && (
                        <div className="cell-sub">
                          <FiMail size={12} /> {s.email}
                        </div>
                      )}
                      {!s.phone && !s.email && <span className="text-muted">-</span>}
                    </td>
                    <td>{s.address || <span className="text-muted">-</span>}</td>
                    <td className="text-right">
                      <span className="badge badge-primary plain">{s.productCount}</span>
                    </td>
                    <td>
                      <div className="actions">
                        <button type="button" className="icon-btn" title="Edit" onClick={() => setFormModal({ open: true, supplier: s })}>
                          <FiEdit2 />
                        </button>
                        <button type="button" className="icon-btn danger" title="Delete" onClick={() => setDeleteTarget(s)}>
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

      <SupplierFormModal
        open={formModal.open}
        supplier={formModal.supplier}
        onClose={() => setFormModal({ open: false, supplier: null })}
        onSaved={loadSuppliers}
      />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete supplier?"
        message={`"${deleteTarget?.name}" will be removed. Suppliers linked to products cannot be deleted.`}
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </>
  );
}
