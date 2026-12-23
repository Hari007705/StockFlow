import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { FiArrowLeft, FiMinus, FiPlus, FiTrash2, FiShoppingCart, FiUserPlus } from 'react-icons/fi';
import Button from '../components/common/Button';
import FormField from '../components/common/FormField';
import { PageLoader } from '../components/common/Loader';
import { EmptyState, ErrorState } from '../components/common/EmptyState';
import productService from '../services/productService';
import saleService from '../services/saleService';
import customerService from '../services/customerService';
import CustomerFormModal from '../components/customers/CustomerFormModal';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage, getFieldErrors } from '../api/axiosClient';
import { formatCurrency } from '../utils/format';

const GST_RATES = [0, 5, 12, 18, 28];
const PHONE_REGEX = /^[0-9+\-\s()]{7,20}$/;

export default function NewSale() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const [searchParams] = useSearchParams();
  const [products, setProducts] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [customerId, setCustomerId] = useState(searchParams.get('customerId') || '');
  const [customerModal, setCustomerModal] = useState(false);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  const [customer, setCustomer] = useState({ customerName: '', customerPhone: '', paymentMethod: 'Cash', note: '' });
  const [items, setItems] = useState([]);
  const [selectedId, setSelectedId] = useState('');
  const [discount, setDiscount] = useState('');
  const [taxRate, setTaxRate] = useState(user?.settings?.defaultTaxRate || 0);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  const loadProducts = () => {
    setLoading(true);
    setLoadError('');
    productService
      .getOptions()
      .then(setProducts)
      .catch((err) => setLoadError(getErrorMessage(err)))
      .finally(() => setLoading(false));
  };

  useEffect(loadProducts, []);

  useEffect(() => {
    customerService.getOptions().then(setCustomers).catch(() => toast.error('Could not load customers'));
  }, []);

  const selectedCustomer = customers.find((c) => c._id === customerId);

  const handleCustomerCreated = (created) => {
    setCustomers((prev) => [...prev, { _id: created._id, name: created.name, phone: created.phone }].sort((a, b) => a.name.localeCompare(b.name)));
    setCustomerId(created._id);
  };

  const productMap = useMemo(() => new Map(products.map((p) => [p._id, p])), [products]);

  // After reloading products, drop deleted ones and keep quantities within the latest stock.
  useEffect(() => {
    setItems((prev) =>
      prev
        .filter((i) => productMap.get(i.productId)?.quantity > 0)
        .map((i) => ({ ...i, quantity: Math.min(i.quantity, productMap.get(i.productId).quantity) }))
    );
  }, [productMap]);

  const addItem = () => {
    if (!selectedId) return;
    const product = productMap.get(selectedId);
    setItems((prev) => {
      const existing = prev.find((i) => i.productId === selectedId);
      if (existing) {
        if (existing.quantity >= product.quantity) {
          toast.error(`Only ${product.quantity} ${product.unit} available`);
          return prev;
        }
        return prev.map((i) => (i.productId === selectedId ? { ...i, quantity: i.quantity + 1 } : i));
      }
      return [...prev, { productId: selectedId, quantity: 1 }];
    });
    setSelectedId('');
    setErrors((e) => ({ ...e, items: undefined }));
  };

  const setQuantity = (productId, value) => {
    const product = productMap.get(productId);
    if (!product) return;
    const qty = Math.max(1, Math.min(Number(value) || 1, product.quantity));
    setItems((prev) => prev.map((i) => (i.productId === productId ? { ...i, quantity: qty } : i)));
  };

  const removeItem = (productId) => setItems((prev) => prev.filter((i) => i.productId !== productId));

  // Preview only: the server recalculates everything from database prices.
  const subtotal = items.reduce((sum, i) => sum + (productMap.get(i.productId)?.sellingPrice || 0) * i.quantity, 0);
  const discountValue = Math.min(Number(discount) || 0, subtotal);
  const taxAmount = ((subtotal - discountValue) * taxRate) / 100;
  const grandTotal = subtotal - discountValue + taxAmount;

  const handleCustomerChange = (e) => {
    setCustomer((c) => ({ ...c, [e.target.name]: e.target.value }));
    setErrors((er) => ({ ...er, [e.target.name]: undefined }));
  };

  const handleSubmit = async () => {
    const v = {};
    if (!items.length) v.items = 'Add at least one product';
    if (!customerId && customer.customerPhone && !PHONE_REGEX.test(customer.customerPhone)) v.customerPhone = 'Enter a valid phone number';
    if (Number(discount) < 0) v.discount = 'Discount cannot be negative';
    if (Object.keys(v).length) {
      setErrors(v);
      return;
    }

    setSaving(true);
    try {
      const res = await saleService.create({
        ...customer,
        customerId: customerId || undefined,
        items: items.map(({ productId, quantity }) => ({ productId, quantity })),
        discount: discountValue,
        taxRate,
      });
      toast.success(res.message);
      navigate(`/sales/${res.data._id}`, { replace: true });
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
      loadProducts();
    } finally {
      setSaving(false);
    }
  };

  if (loading && !products.length) return <PageLoader />;
  if (loadError) return <ErrorState message={loadError} onRetry={loadProducts} />;

  const available = products.filter((p) => !items.some((i) => i.productId === p._id));

  return (
    <>
      <Link to="/sales" className="back-link">
        <FiArrowLeft /> Back to sales
      </Link>
      <div className="page-header">
        <div>
          <h1>New Sale</h1>
          <p>Add products to the bill. Stock is reduced automatically when you save.</p>
        </div>
      </div>

      <div className="sale-grid">
        <div className="sale-main">
          <div className="card mb-20">
            <div className="card-header">
              <h3>Customer</h3>
            </div>
            <div className="card-body form-grid">
              <div className="form-group full">
                <label className="form-label" htmlFor="field-customerId">
                  Saved Customer
                </label>
                <div className="input-with-action">
                  <select
                    id="field-customerId"
                    className={`form-control ${errors.customerId ? 'is-invalid' : ''}`}
                    value={customerId}
                    onChange={(e) => setCustomerId(e.target.value)}
                  >
                    <option value="">Walk-in customer (enter details below)</option>
                    {customers.map((c) => (
                      <option key={c._id} value={c._id}>
                        {c.name}
                        {c.phone ? ` - ${c.phone}` : ''}
                      </option>
                    ))}
                  </select>
                  <Button variant="secondary" icon={FiUserPlus} onClick={() => setCustomerModal(true)}>
                    New
                  </Button>
                </div>
                {errors.customerId && <span className="form-error">{errors.customerId}</span>}
              </div>
              {selectedCustomer ? (
                <div className="stock-preview full">
                  <span>
                    Billing to <strong>{selectedCustomer.name}</strong>
                  </span>
                  <Link to={`/customers/${selectedCustomer._id}`}>View history</Link>
                </div>
              ) : (
                <>
                  <FormField label="Customer Name" name="customerName" value={customer.customerName} onChange={handleCustomerChange} placeholder="Walk-in Customer" maxLength={80} />
                  <FormField
                    label="Phone"
                    name="customerPhone"
                    value={customer.customerPhone}
                    onChange={handleCustomerChange}
                    error={errors.customerPhone}
                    placeholder="+91 98400 12345"
                  />
                </>
              )}
            </div>
          </div>

          <div className="card">
            <div className="card-header">
              <h3>Items</h3>
              <span className="text-muted">{items.length} product(s)</span>
            </div>
            <div className="toolbar">
              <select className="form-control add-item-select" value={selectedId} onChange={(e) => setSelectedId(e.target.value)} aria-label="Select product">
                <option value="">Select a product to add</option>
                {available.map((p) => (
                  <option key={p._id} value={p._id} disabled={p.quantity === 0}>
                    {p.name} ({p.sku}) - {formatCurrency(p.sellingPrice)} - {p.quantity === 0 ? 'Out of stock' : `${p.quantity} ${p.unit} left`}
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
                      <th className="text-right">Price</th>
                      <th>Quantity</th>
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
                          <td className="text-right">{formatCurrency(p.sellingPrice)}</td>
                          <td>
                            <div className="qty-stepper">
                              <button type="button" onClick={() => setQuantity(item.productId, item.quantity - 1)} disabled={item.quantity <= 1} aria-label="Decrease">
                                <FiMinus />
                              </button>
                              <input
                                type="number"
                                min="1"
                                max={p.quantity}
                                value={item.quantity}
                                onChange={(e) => setQuantity(item.productId, e.target.value)}
                                aria-label={`Quantity of ${p.name}`}
                              />
                              <button type="button" onClick={() => setQuantity(item.productId, item.quantity + 1)} disabled={item.quantity >= p.quantity} aria-label="Increase">
                                <FiPlus />
                              </button>
                            </div>
                          </td>
                          <td className="text-right">
                            <strong>{formatCurrency(p.sellingPrice * item.quantity)}</strong>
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
              <EmptyState icon={FiShoppingCart} title="The bill is empty" message={errors.items || 'Select a product above and click Add.'} />
            )}
          </div>
        </div>

        <div className="card sale-summary">
          <div className="card-header">
            <h3>Summary</h3>
          </div>
          <div className="card-body info-list">
            <div className="info-row">
              <span>Subtotal</span>
              <span>{formatCurrency(subtotal)}</span>
            </div>
            <FormField
              label="Discount (₹)"
              name="discount"
              type="number"
              min="0"
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
              error={errors.discount}
              placeholder="0"
            />
            <FormField label="GST" name="taxRate" as="select" value={taxRate} onChange={(e) => setTaxRate(Number(e.target.value))}>
              {GST_RATES.map((r) => (
                <option key={r} value={r}>
                  {r === 0 ? 'No GST' : `${r}%`}
                </option>
              ))}
            </FormField>
            <div className="info-row">
              <span>GST amount</span>
              <span>{formatCurrency(taxAmount)}</span>
            </div>
            <div className="info-row grand-total">
              <span>Grand Total</span>
              <span>{formatCurrency(grandTotal)}</span>
            </div>
            <FormField label="Payment Method" name="paymentMethod" as="select" value={customer.paymentMethod} onChange={handleCustomerChange}>
              <option value="Cash">Cash</option>
              <option value="UPI">UPI</option>
              <option value="Card">Card</option>
            </FormField>
            <FormField label="Note" name="note" value={customer.note} onChange={handleCustomerChange} placeholder="Optional" maxLength={250} />
            <Button block onClick={handleSubmit} loading={saving} disabled={!items.length}>
              Create Invoice
            </Button>
          </div>
        </div>
      </div>
      <CustomerFormModal open={customerModal} onClose={() => setCustomerModal(false)} onSaved={handleCustomerCreated} />
    </>
  );
}
