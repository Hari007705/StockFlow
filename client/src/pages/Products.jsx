import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiPlus, FiSearch, FiEdit2, FiTrash2, FiRepeat, FiDownload, FiPackage, FiImage } from 'react-icons/fi';
import Button from '../components/common/Button';
import Pagination from '../components/common/Pagination';
import StatusBadge from '../components/common/StatusBadge';
import ConfirmDialog from '../components/common/ConfirmDialog';
import { TableSkeleton } from '../components/common/Loader';
import { EmptyState, ErrorState } from '../components/common/EmptyState';
import ProductFormModal from '../components/products/ProductFormModal';
import StockMovementModal from '../components/stock/StockMovementModal';
import productService from '../services/productService';
import useDebounce from '../hooks/useDebounce';
import exportCsv from '../utils/exportCsv';
import { getErrorMessage } from '../api/axiosClient';
import { formatCurrency, formatNumber, getImageUrl } from '../utils/format';

const SORTS = [
  { value: 'newest', label: 'Newest first' },
  { value: 'name_asc', label: 'Name (A-Z)' },
  { value: 'name_desc', label: 'Name (Z-A)' },
  { value: 'qty_asc', label: 'Stock (low to high)' },
  { value: 'qty_desc', label: 'Stock (high to low)' },
  { value: 'price_asc', label: 'Price (low to high)' },
  { value: 'price_desc', label: 'Price (high to low)' },
];

const CSV_COLUMNS = [
  { label: 'SKU', value: (p) => p.sku },
  { label: 'Name', value: (p) => p.name },
  { label: 'Category', value: (p) => p.category },
  { label: 'Supplier', value: (p) => p.supplier?.name || '' },
  { label: 'Quantity', value: (p) => p.quantity },
  { label: 'Unit', value: (p) => p.unit },
  { label: 'Cost Price', value: (p) => p.costPrice },
  { label: 'Selling Price', value: (p) => p.sellingPrice },
  { label: 'Reorder Level', value: (p) => p.reorderLevel },
  { label: 'Stock Value', value: (p) => p.quantity * p.costPrice },
];

export default function Products() {
  const [products, setProducts] = useState([]);
  const [meta, setMeta] = useState(null);
  const [categories, setCategories] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [exporting, setExporting] = useState(false);

  const [search, setSearch] = useState('');
  const [category, setCategory] = useState('');
  const [status, setStatus] = useState('');
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [limit, setLimit] = useState(10);
  const debouncedSearch = useDebounce(search);

  const [formModal, setFormModal] = useState({ open: false, product: null });
  const [stockModal, setStockModal] = useState({ open: false, product: null });
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [deleting, setDeleting] = useState(false);

  const filters = { search: debouncedSearch, category, status, sort };
  const requestId = useRef(0);

  const loadProducts = useCallback(() => {
    // Only the latest request may update the table (avoids out-of-order responses).
    const current = ++requestId.current;
    setLoading(true);
    setError('');
    productService
      .getAll({ search: debouncedSearch, category, status, sort, page, limit })
      .then((res) => {
        if (current !== requestId.current) return;
        setProducts(res.data);
        setMeta(res.meta);
      })
      .catch((err) => current === requestId.current && setError(getErrorMessage(err)))
      .finally(() => current === requestId.current && setLoading(false));
  }, [debouncedSearch, category, status, sort, page, limit]);

  // Any filter change starts again from page 1.
  const withPageReset = (setter) => (value) => {
    setter(value);
    setPage(1);
  };

  const loadCategories = () => productService.getCategories().then(setCategories).catch(() => {});

  useEffect(() => {
    loadProducts();
  }, [loadProducts]);

  useEffect(() => {
    loadCategories();
  }, []);

  const handleSaved = () => {
    loadProducts();
    loadCategories();
  };

  const handleDelete = async () => {
    setDeleting(true);
    try {
      const res = await productService.remove(deleteTarget._id);
      toast.success(res.message);
      setDeleteTarget(null);
      if (products.length === 1 && page > 1) setPage(page - 1);
      else loadProducts();
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setDeleting(false);
    }
  };

  const handleExport = async () => {
    setExporting(true);
    try {
      const res = await productService.getAll({ ...filters, page: 1, limit: 100 });
      exportCsv('products', CSV_COLUMNS, res.data);
      toast.success(`Exported ${res.data.length} products`);
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setExporting(false);
    }
  };

  const hasFilters = Boolean(debouncedSearch || category || status);

  const clearFilters = () => {
    setSearch('');
    setCategory('');
    setStatus('');
    setPage(1);
  };

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Products</h1>
          <p>Manage your product catalogue and stock levels.</p>
        </div>
        <div className="page-actions">
          <Button variant="secondary" icon={FiDownload} onClick={handleExport} loading={exporting} disabled={!meta?.total}>
            Export CSV
          </Button>
          <Button icon={FiPlus} onClick={() => setFormModal({ open: true, product: null })}>
            Add Product
          </Button>
        </div>
      </div>

      <div className="card">
        <div className="toolbar">
          <div className="input-icon search">
            <FiSearch />
            <input
              className="form-control"
              placeholder="Search by name, SKU or category"
              value={search}
              onChange={(e) => withPageReset(setSearch)(e.target.value)}
              aria-label="Search products"
            />
          </div>
          <select className="form-control" value={category} onChange={(e) => withPageReset(setCategory)(e.target.value)} aria-label="Filter by category">
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
          <select className="form-control" value={status} onChange={(e) => withPageReset(setStatus)(e.target.value)} aria-label="Filter by stock status">
            <option value="">All stock status</option>
            <option value="in">In stock</option>
            <option value="low">Low stock</option>
            <option value="out">Out of stock</option>
          </select>
          <select className="form-control" value={sort} onChange={(e) => withPageReset(setSort)(e.target.value)} aria-label="Sort products">
            {SORTS.map((s) => (
              <option key={s.value} value={s.value}>
                {s.label}
              </option>
            ))}
          </select>
          {hasFilters && (
            <Button variant="ghost" size="sm" onClick={clearFilters}>
              Clear filters
            </Button>
          )}
        </div>

        {loading && !products.length ? (
          <TableSkeleton columns={7} />
        ) : error ? (
          <ErrorState message={error} onRetry={loadProducts} />
        ) : !products.length ? (
          hasFilters ? (
            <EmptyState icon={FiSearch} title="No matching products" message="Try a different search or clear the filters." />
          ) : (
            <EmptyState
              icon={FiPackage}
              title="No products yet"
              message="Add your first product to start tracking stock."
              action={
                <Button icon={FiPlus} onClick={() => setFormModal({ open: true, product: null })}>
                  Add Product
                </Button>
              }
            />
          )
        ) : (
          <div className={`table-wrapper ${loading ? 'is-refreshing' : ''}`}>
            <table className="table">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Category</th>
                  <th>Supplier</th>
                  <th className="text-right">Stock</th>
                  <th className="text-right">Price</th>
                  <th>Status</th>
                  <th className="text-right">Actions</th>
                </tr>
              </thead>
              <tbody>
                {products.map((p) => (
                  <tr key={p._id}>
                    <td>
                      <div className="cell-with-avatar">
                        <div className="thumb">{p.image ? <img src={getImageUrl(p.image)} alt="" loading="lazy" /> : <FiImage size={18} />}</div>
                        <div>
                          <Link to={`/products/${p._id}`} className="cell-title">
                            {p.name}
                          </Link>
                          <div className="cell-sub">{p.sku}</div>
                        </div>
                      </div>
                    </td>
                    <td>
                      <span className="badge badge-neutral plain">{p.category}</span>
                    </td>
                    <td>{p.supplier?.name || <span className="text-muted">-</span>}</td>
                    <td className="text-right">
                      <strong>{formatNumber(p.quantity)}</strong> <span className="text-muted">{p.unit}</span>
                    </td>
                    <td className="text-right">
                      {formatCurrency(p.sellingPrice)}
                      <div className="cell-sub">Cost {formatCurrency(p.costPrice)}</div>
                    </td>
                    <td>
                      <StatusBadge status={p.stockStatus} />
                    </td>
                    <td>
                      <div className="actions">
                        <button type="button" className="icon-btn success" title="Stock in / out" onClick={() => setStockModal({ open: true, product: p })}>
                          <FiRepeat />
                        </button>
                        <button type="button" className="icon-btn" title="Edit" onClick={() => setFormModal({ open: true, product: p })}>
                          <FiEdit2 />
                        </button>
                        <button type="button" className="icon-btn danger" title="Delete" onClick={() => setDeleteTarget(p)}>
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

        {!error && <Pagination meta={meta} onPageChange={setPage} onLimitChange={withPageReset(setLimit)} />}
      </div>

      <ProductFormModal
        open={formModal.open}
        product={formModal.product}
        onClose={() => setFormModal({ open: false, product: null })}
        onSaved={handleSaved}
      />
      <StockMovementModal
        open={stockModal.open}
        product={stockModal.product}
        onClose={() => setStockModal({ open: false, product: null })}
        onSaved={loadProducts}
      />
      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Delete product?"
        message={`"${deleteTarget?.name}" and its entire stock history will be permanently deleted.`}
        loading={deleting}
        onConfirm={handleDelete}
        onClose={() => setDeleteTarget(null)}
      />
    </>
  );
}
