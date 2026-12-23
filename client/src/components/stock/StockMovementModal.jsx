import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiArrowDownCircle, FiArrowUpCircle } from 'react-icons/fi';
import Modal from '../common/Modal';
import Button from '../common/Button';
import FormField from '../common/FormField';
import productService from '../../services/productService';
import stockService from '../../services/stockService';
import { getErrorMessage, getFieldErrors } from '../../api/axiosClient';
import { formatNumber } from '../../utils/format';

const REASONS = {
  IN: ['Purchase', 'Return', 'Adjustment'],
  OUT: ['Sale', 'Damaged', 'Adjustment'],
};

export default function StockMovementModal({ open, onClose, onSaved, product: fixedProduct, defaultType = 'IN' }) {
  const [type, setType] = useState(defaultType);
  const [products, setProducts] = useState([]);
  const [form, setForm] = useState({ productId: '', quantity: '', reason: REASONS[defaultType][0], note: '' });
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setType(defaultType);
    setErrors({});
    setForm({ productId: fixedProduct?._id || '', quantity: '', reason: REASONS[defaultType][0], note: '' });
    if (!fixedProduct) {
      productService
        .getOptions()
        .then(setProducts)
        .catch(() => toast.error('Could not load products'));
    }
  }, [open, fixedProduct, defaultType]);

  const selected = fixedProduct || products.find((p) => p._id === form.productId);
  const qty = Number(form.quantity) || 0;
  const newStock = selected ? selected.quantity + (type === 'IN' ? qty : -qty) : null;

  const switchType = (next) => {
    setType(next);
    setForm((prev) => ({ ...prev, reason: REASONS[next][0] }));
    setErrors({});
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = {};
    if (!form.productId) validationErrors.productId = 'Select a product';
    if (!Number.isInteger(qty) || qty < 1) validationErrors.quantity = 'Enter a whole number greater than 0';
    else if (type === 'OUT' && selected && qty > selected.quantity) {
      validationErrors.quantity = `Only ${selected.quantity} ${selected.unit} available`;
    }
    if (Object.keys(validationErrors).length) {
      setErrors(validationErrors);
      return;
    }

    setSaving(true);
    try {
      const payload = { ...form, quantity: qty };
      const res = type === 'IN' ? await stockService.stockIn(payload) : await stockService.stockOut(payload);
      toast.success(res.message);
      onSaved(res.data.product);
      onClose();
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  return (
    <Modal
      open={open}
      title="Record Stock Movement"
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="stock-form" variant={type === 'IN' ? 'success' : 'danger'} loading={saving}>
            {type === 'IN' ? 'Add Stock' : 'Remove Stock'}
          </Button>
        </>
      }
    >
      <form id="stock-form" className="form-grid" onSubmit={handleSubmit} noValidate>
        <div className="type-switch full">
          <button type="button" className={type === 'IN' ? 'active-in' : ''} onClick={() => switchType('IN')}>
            <FiArrowDownCircle /> Stock In
          </button>
          <button type="button" className={type === 'OUT' ? 'active-out' : ''} onClick={() => switchType('OUT')}>
            <FiArrowUpCircle /> Stock Out
          </button>
        </div>

        {fixedProduct ? (
          <FormField label="Product" name="productLabel" value={`${fixedProduct.name} (${fixedProduct.sku})`} readOnly disabled className="full" />
        ) : (
          <FormField
            label="Product"
            name="productId"
            as="select"
            value={form.productId}
            onChange={handleChange}
            error={errors.productId}
            required
            className="full"
          >
            <option value="">Select a product</option>
            {products.map((p) => (
              <option key={p._id} value={p._id}>
                {p.name} ({p.sku}) - {p.quantity} {p.unit}
              </option>
            ))}
          </FormField>
        )}

        <FormField
          label="Quantity"
          name="quantity"
          type="number"
          min="1"
          value={form.quantity}
          onChange={handleChange}
          error={errors.quantity}
          placeholder="0"
          required
        />
        <FormField label="Reason" name="reason" as="select" value={form.reason} onChange={handleChange} error={errors.reason}>
          {REASONS[type].map((r) => (
            <option key={r} value={r}>
              {r}
            </option>
          ))}
        </FormField>

        <FormField
          label="Note"
          name="note"
          value={form.note}
          onChange={handleChange}
          placeholder="e.g. Invoice #1024"
          className="full"
          maxLength={250}
        />

        {selected && (
          <div className="stock-preview full">
            <span>
              Current: <strong>{formatNumber(selected.quantity)} {selected.unit}</strong>
            </span>
            <span>
              After:{' '}
              <strong className={newStock < 0 ? 'qty-out' : ''}>
                {formatNumber(newStock)} {selected.unit}
              </strong>
            </span>
          </div>
        )}
      </form>
    </Modal>
  );
}
