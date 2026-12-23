import { useEffect, useRef, useState } from 'react';
import { FiImage, FiUpload, FiX } from 'react-icons/fi';
import toast from 'react-hot-toast';
import Modal from '../common/Modal';
import Button from '../common/Button';
import FormField from '../common/FormField';
import productService from '../../services/productService';
import supplierService from '../../services/supplierService';
import { getErrorMessage, getFieldErrors } from '../../api/axiosClient';
import { getImageUrl } from '../../utils/format';

const IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_IMAGE_SIZE = 2 * 1024 * 1024;

const UNITS = ['pcs', 'box', 'pack', 'set', 'kg', 'litre', 'bottle', 'bag', 'ream', 'dozen'];

const emptyForm = {
  name: '',
  sku: '',
  category: '',
  supplier: '',
  unit: 'pcs',
  costPrice: '',
  sellingPrice: '',
  quantity: '',
  reorderLevel: '10',
  description: '',
};

const validate = (form, isEdit) => {
  const errors = {};
  if (!form.name.trim()) errors.name = 'Product name is required';
  if (!form.sku.trim()) errors.sku = 'SKU is required';
  if (!form.category.trim()) errors.category = 'Category is required';
  if (form.costPrice === '' || Number(form.costPrice) < 0) errors.costPrice = 'Enter a valid cost price';
  if (form.sellingPrice === '' || Number(form.sellingPrice) < 0) errors.sellingPrice = 'Enter a valid selling price';
  if (!errors.costPrice && !errors.sellingPrice && Number(form.sellingPrice) < Number(form.costPrice)) {
    errors.sellingPrice = 'Selling price should not be less than cost price';
  }
  if (!isEdit && form.quantity !== '' && (!Number.isInteger(Number(form.quantity)) || Number(form.quantity) < 0)) {
    errors.quantity = 'Opening stock must be a whole number';
  }
  if (form.reorderLevel === '' || !Number.isInteger(Number(form.reorderLevel)) || Number(form.reorderLevel) < 0) {
    errors.reorderLevel = 'Reorder level must be a whole number';
  }
  return errors;
};

export default function ProductFormModal({ open, product, onClose, onSaved }) {
  const isEdit = Boolean(product);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);
  const [suppliers, setSuppliers] = useState([]);
  const [categories, setCategories] = useState([]);
  const [imageFile, setImageFile] = useState(null);
  const [imagePreview, setImagePreview] = useState('');
  const [removeImage, setRemoveImage] = useState(false);
  const fileInput = useRef(null);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setImageFile(null);
    setRemoveImage(false);
    setImagePreview(getImageUrl(product?.image));
    setForm(
      product
        ? {
            name: product.name,
            sku: product.sku,
            category: product.category,
            supplier: product.supplier?._id || product.supplier || '',
            unit: product.unit,
            costPrice: String(product.costPrice),
            sellingPrice: String(product.sellingPrice),
            quantity: String(product.quantity),
            reorderLevel: String(product.reorderLevel),
            description: product.description || '',
          }
        : emptyForm
    );
    Promise.all([supplierService.getOptions(), productService.getCategories()])
      .then(([supplierList, categoryList]) => {
        setSuppliers(supplierList);
        setCategories(categoryList);
      })
      .catch(() => toast.error('Could not load suppliers'));
  }, [open, product]);

  // Free the temporary preview URL when it is replaced or the modal closes.
  useEffect(
    () => () => {
      if (imagePreview.startsWith('blob:')) URL.revokeObjectURL(imagePreview);
    },
    [imagePreview]
  );

  const handleImageSelect = (e) => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    if (!IMAGE_TYPES.includes(file.type)) {
      setErrors((prev) => ({ ...prev, image: 'Only JPG, PNG or WEBP images are allowed' }));
      return;
    }
    if (file.size > MAX_IMAGE_SIZE) {
      setErrors((prev) => ({ ...prev, image: 'Image must be smaller than 2 MB' }));
      return;
    }
    setErrors((prev) => ({ ...prev, image: undefined }));
    setImageFile(file);
    setRemoveImage(false);
    setImagePreview(URL.createObjectURL(file));
  };

  const handleImageRemove = () => {
    setImageFile(null);
    setImagePreview('');
    setRemoveImage(true);
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate(form, isEdit);
    if (Object.keys(validationErrors).length) {
      setErrors(validationErrors);
      return;
    }

    const payload = {
      ...form,
      costPrice: Number(form.costPrice),
      sellingPrice: Number(form.sellingPrice),
      reorderLevel: Number(form.reorderLevel),
      supplier: form.supplier || null,
    };
    if (isEdit) delete payload.quantity;
    else payload.quantity = Number(form.quantity || 0);

    setSaving(true);
    try {
      const res = isEdit ? await productService.update(product._id, payload) : await productService.create(payload);
      let saved = res.data;

      // The image is uploaded separately (multipart/form-data) after the product exists.
      try {
        if (imageFile) saved = (await productService.uploadImage(saved._id, imageFile)).data;
        else if (removeImage && product?.image) saved = (await productService.removeImage(saved._id)).data;
      } catch (imageErr) {
        toast.error(`Product saved, but image failed: ${getErrorMessage(imageErr)}`);
      }

      toast.success(res.message);
      onSaved(saved);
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
      title={isEdit ? 'Edit Product' : 'Add New Product'}
      onClose={onClose}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="product-form" loading={saving}>
            {isEdit ? 'Save Changes' : 'Add Product'}
          </Button>
        </>
      }
    >
      <form id="product-form" className="form-grid" onSubmit={handleSubmit} noValidate>
        <div className="form-group full">
          <span className="form-label">Product Image</span>
          <div className="image-picker">
            <div className="thumb">{imagePreview ? <img src={imagePreview} alt="Product preview" /> : <FiImage size={24} />}</div>
            <div>
              <div className="image-picker-actions">
                <Button variant="secondary" size="sm" icon={FiUpload} onClick={() => fileInput.current.click()}>
                  {imagePreview ? 'Change' : 'Upload'}
                </Button>
                {imagePreview && (
                  <Button variant="ghost" size="sm" icon={FiX} onClick={handleImageRemove}>
                    Remove
                  </Button>
                )}
              </div>
              {errors.image ? <span className="form-error">{errors.image}</span> : <span className="form-hint">JPG, PNG or WEBP, up to 2 MB</span>}
            </div>
            <input ref={fileInput} type="file" accept="image/jpeg,image/png,image/webp" onChange={handleImageSelect} />
          </div>
        </div>
        <FormField
          label="Product Name"
          name="name"
          value={form.name}
          onChange={handleChange}
          error={errors.name}
          placeholder="e.g. Wireless Mouse"
          required
          className="full"
        />
        <FormField
          label="SKU"
          name="sku"
          value={form.sku}
          onChange={handleChange}
          error={errors.sku}
          placeholder="e.g. ELE-001"
          hint="Unique product code"
          required
        />
        <FormField
          label="Category"
          name="category"
          value={form.category}
          onChange={handleChange}
          error={errors.category}
          placeholder="e.g. Electronics"
          list="category-options"
          required
        />
        <datalist id="category-options">
          {categories.map((c) => (
            <option key={c} value={c} />
          ))}
        </datalist>
        <FormField label="Supplier" name="supplier" as="select" value={form.supplier} onChange={handleChange} error={errors.supplier}>
          <option value="">No supplier</option>
          {suppliers.map((s) => (
            <option key={s._id} value={s._id}>
              {s.name}
            </option>
          ))}
        </FormField>
        <FormField label="Unit" name="unit" as="select" value={form.unit} onChange={handleChange}>
          {UNITS.map((u) => (
            <option key={u} value={u}>
              {u}
            </option>
          ))}
        </FormField>
        <FormField
          label="Cost Price (₹)"
          name="costPrice"
          type="number"
          min="0"
          step="0.01"
          value={form.costPrice}
          onChange={handleChange}
          error={errors.costPrice}
          required
        />
        <FormField
          label="Selling Price (₹)"
          name="sellingPrice"
          type="number"
          min="0"
          step="0.01"
          value={form.sellingPrice}
          onChange={handleChange}
          error={errors.sellingPrice}
          required
        />
        <FormField
          label={isEdit ? 'Current Stock' : 'Opening Stock'}
          name="quantity"
          type="number"
          min="0"
          value={form.quantity}
          onChange={handleChange}
          error={errors.quantity}
          disabled={isEdit}
          hint={isEdit ? 'Use Stock In / Stock Out to change quantity' : 'Recorded as the first stock entry'}
          placeholder="0"
        />
        <FormField
          label="Reorder Level"
          name="reorderLevel"
          type="number"
          min="0"
          value={form.reorderLevel}
          onChange={handleChange}
          error={errors.reorderLevel}
          hint="Alert when stock falls to this level"
          required
        />
        <FormField
          label="Description"
          name="description"
          as="textarea"
          value={form.description}
          onChange={handleChange}
          placeholder="Optional notes about this product"
          className="full"
          maxLength={500}
        />
      </form>
    </Modal>
  );
}
