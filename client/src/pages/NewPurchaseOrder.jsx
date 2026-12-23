import { useEffect, useMemo, useRef, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiPlus, FiTrash2, FiClipboard } from 'react-icons/fi';
import Button from '../components/common/Button';
import FormField from '../components/common/FormField';
import { PageLoader } from '../components/common/Loader';
import { EmptyState, ErrorState } from '../components/common/EmptyState';
import productService from '../services/productService';
import supplierService from '../services/supplierService';
import purchaseService from '../services/purchaseService';
import { getErrorMessage, getFieldErrors } from '../api/axiosClient';
import { formatCurrency } from '../utils/format';

const today = () => new Date().toISOString().slice(0, 10);

export default function NewPurchaseOrder() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [suppliers, setSuppliers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [supplierId, setSupplierId] = useState('');
  const [items, setItems] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [expectedDate, setExpectedDate] = useState('');
  const [note, setNote] = useState('');
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const prefilled = useRef(false);

  const load = () => {
    setLoading(true);
    setLoadError('');
    Promise.all([productService.getOptions(), supplierService.getOptions()])
      .then(([productList, supplierList]) => {
        setProducts(productList);
        setSuppliers(supplierList);
      })
      .catch((err) => setLoadError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(load, []);

  const productMap = useMemo(() => new Map(products.map((p) => [p._id, p])), [products]);

  // Coming from "Low Stock Alerts": pre-fill the product, its supplier and a suggested quantity.
  useEffect(() => {
    const productId = searchParams.get('productId');
    const product = productMap.get(productId);
    if (prefilled.current || !product) return;
    prefilled.current = true;
    setItems([{ productId, quantity: Math.max(product.reorderLevel * 2 - product.quantity, 1), unitCost: String(product.costPrice) }]);
    if (product.supplier) setSupplierId(product.supplier);
  }, [productMap, searchParams]);

  const addItem = () => {
    if (!selectedId) return;
    const product = productMap.get(selectedId);
    setItems((prev) => [...prev, { productId: selectedId, quantity: Math.max(product.reorderLevel, 1), unitCost: String(product.costPrice) }]);
    setSelectedId('');
    setErrors((e) => ({ ...e, items: undefined }));
  };

  const updateItem = (productId, field, value) =>
    setItems((prev) => prev.map((i) => (i.productId === productId ? { ...i, [field]: value } : i)));

  const removeItem = (productId) => setItems((prev) => prev.filter((i) => i.productId !== productId));

  const total = items.reduce((sum, i) => sum + (Number(i.quantity) || 0) * (Number(i.unitCost) || 0), 0);

  // Products from the chosen supplier are listed first.
  const available = products
    .filter((p) => !items.some((i) => i.productId === p._id))
    .sort((a, b) => Number(b.supplier === supplierId) - Number(a.supplier === supplierId));

  const handleSubmit = async () => {
    const v = {};
    if (!supplierId) v.supplierId = 'Select a supplier';
    if (!items.length) v.items = 'Add at least one product';
    const badItem = items.find((i) => !Number.isInteger(Number(i.quantity)) || Number(i.quantity) < 1 || i.unitCost === '' || Number(i.unitCost) < 0);
    if (badItem) v.items = `Check quantity and cost for ${productMap.get(badItem.productId)?.name}`;
    if (expectedDate && expectedDate < today()) v.expectedDate = 'Expected date cannot be in the past';
    if (Object.keys(v).length) {
      setErrors(v);
      if (v.items && items.length) toast.error(v.items);
      return;
    }

    setSaving(true);
    try {
      const res = await purchaseService.create({
        supplierId,
        items: items.map((i) => ({ productId: i.productId, quantity: Number(i.quantity), unitCost: Number(i.unitCost) })),
        expectedDate: expectedDate || undefined,
        note,
      });
      toast.success(res.message);
      navigate(`/purchases/${res.data._id}`, { replace: true });
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading && !products.length) return <PageLoader />;
  if (loadError) return <ErrorState message={loadError} onRetry={load} />;

  return (
    <>
      <Link to="/purchases" className="back-link">
        <FiArrowLeft /> Back to purchase orders
      </Link>
      <div className="page-header">
        <div>
          <h1>New Purchase Order</h1>
          <p>Stock is added only when you mark the order as received.</p>
        </div>
      </div>

      <div className="sale-grid">
        <div className="sale-main">
          <div className="card mb-20">
            <div className="card-header">
              <h3>Supplier</h3>
            </div>
            <div className="card-body form-grid">
              <FormField
                label="Supplier"
                name="supplierId"
                as="select"
                value={supplierId}
                onChange={(e) => {
                  setSupplierId(e.target.value);
                  setErrors((er) => ({ ...er, supplierId: undefined }));
                }}
                error={errors.supplierId}
                required
              >
                <option value="">Select a supplier</option>
                {suppliers.map((s) => (
                  <option key={s._id} value={s._id}>
                    {s.name}
                  </option>
                ))}
              </FormField>
              <FormField
                label="Expected Delivery"
                name="expectedDate"
                type="date"
                min={today()}
                value={expectedDate}
                onChange={(e) => {
                  setExpectedDate(e.target.value);
                  setErrors((er) => ({ ...er, expectedDate: undefined }));
                }}
                error={errors.expectedDate}
              />
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3>Items</h3>
              <span className="text-muted">{items.length} product(s)</span>
            </div>
            <div className="toolbar">
              <select className="form-control add-item-select" value={selectedId} onChange={(e) => setSelectedId(e.target.value)} aria-label="Select product">
                <option value="">Select a product to order</option>
                {available.map((p) => (
                  <option key={p._id} value={p._id}>
                    {p.name} ({p.sku}) - in stock {p.quantity} {p.unit}
                    {supplierId && p.supplier === supplierId ? ' ★' : ''}
                  </option>
                ))}
              </select>
              <Button icon={FiPlus} onClick={addItem} disabled={!selectedId}>
                Add
              </Button>
            </div>

            {items.length ? (
              <div className="table-wrapper">
                <table className="table">
                  <thead>
                    <tr>
                      <th>Product</th>
                      <th>Quantity</th>
                      <th>Unit Cost (₹)</th>
                      <th className="text-right">Total</th>
                      <th aria-label="Remove" />
                    </tr>
                  </thead>
                  <tbody>
                    {items.map((item) => {
                      const p = productMap.get(item.productId);
                      if (!p) return null;
                      return (
                        <tr key={item.productId}>
                          <td>
                            <div className="cell-title">{p.name}</div>
                            <div className="cell-sub">
                              {p.sku} · {p.quantity} {p.unit} in stock
                            </div>
                          </td>
                          <td>
                            <input
                              type="number"
                              min="1"
                              className="form-control input-sm"
                              value={item.quantity}
                              onChange={(e) => updateItem(item.productId, 'quantity', e.target.value)}
                              aria-label={`Quantity of ${p.name}`}
                            />
                          </td>
                          <td>
                            <input
                              type="number"
                              min="0"
                              step="0.01"
                              className="form-control input-sm"
                              value={item.unitCost}
                              onChange={(e) => updateItem(item.productId, 'unitCost', e.target.value)}
                              aria-label={`Unit cost of ${p.name}`}
                            />
                          </td>
                          <td className="text-right">
                            <strong>{formatCurrency((Number(item.quantity) || 0) * (Number(item.unitCost) || 0))}</strong>
                          </td>
                          <td>
                            <div className="actions">
                              <button type="button" className="icon-btn danger" onClick={() => removeItem(item.productId)} title="Remove">
                                <FiTrash2 />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              <EmptyState icon={FiClipboard} title="No items yet" message={errors.items || 'Select a product above and click Add.'} />
            )}
          </div>
        </div>

        <div className="card sale-summary">
          <div className="card-header">
            <h3>Summary</h3>
          </div>
          <div className="card-body info-list">
            <div className="info-row">
              <span>Products</span>
              <span>{items.length}</span>
            </div>
            <div className="info-row">
              <span>Total units</span>
              <span>{items.reduce((sum, i) => sum + (Number(i.quantity) || 0), 0)}</span>
            </div>
            <div className="info-row grand-total">
              <span>Order Total</span>
              <span>{formatCurrency(total)}</span>
            </div>
            <FormField label="Note" name="note" value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. Deliver before Friday" maxLength={250} />
            <Button block onClick={handleSubmit} loading={saving} disabled={!items.length}>
              Create Purchase Order
            </Button>
          </div>
        </div>
      </div>
    </>
  );
}
