import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../common/Modal';
import Button from '../common/Button';
import FormField from '../common/FormField';
import supplierService from '../../services/supplierService';
import { getErrorMessage, getFieldErrors } from '../../api/axiosClient';

const emptyForm = { name: '', contactPerson: '', email: '', phone: '', address: '' };
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9+\-\s()]{7,20}$/;

export default function SupplierFormModal({ open, supplier, onClose, onSaved }) {
  const isEdit = Boolean(supplier);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      supplier
        ? {
            name: supplier.name,
            contactPerson: supplier.contactPerson || '',
            email: supplier.email || '',
            phone: supplier.phone || '',
            address: supplier.address || '',
          }
        : emptyForm
    );
  }, [open, supplier]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = {};
    if (!form.name.trim()) validationErrors.name = 'Supplier name is required';
    if (form.email && !EMAIL_REGEX.test(form.email)) validationErrors.email = 'Enter a valid email';
    if (form.phone && !PHONE_REGEX.test(form.phone)) validationErrors.phone = 'Enter a valid phone number';
    if (Object.keys(validationErrors).length) {
      setErrors(validationErrors);
      return;
    }

    setSaving(true);
    try {
      const res = isEdit ? await supplierService.update(supplier._id, form) : await supplierService.create(form);
      toast.success(res.message);
      onSaved();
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
      title={isEdit ? 'Edit Supplier' : 'Add Supplier'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="supplier-form" loading={saving}>
            {isEdit ? 'Save Changes' : 'Add Supplier'}
          </Button>
        </>
      }
    >
      <form id="supplier-form" className="form-grid" onSubmit={handleSubmit} noValidate>
        <FormField
          label="Supplier Name"
          name="name"
          value={form.name}
          onChange={handleChange}
          error={errors.name}
          placeholder="e.g. Sri Lakshmi Traders"
          required
          className="full"
        />
        <FormField
          label="Contact Person"
          name="contactPerson"
          value={form.contactPerson}
          onChange={handleChange}
          placeholder="e.g. Ravi Kumar"
        />
        <FormField
          label="Phone"
          name="phone"
          value={form.phone}
          onChange={handleChange}
          error={errors.phone}
          placeholder="+91 98400 12345"
        />
        <FormField
          label="Email"
          name="email"
          type="email"
          value={form.email}
          onChange={handleChange}
          error={errors.email}
          placeholder="sales@supplier.com"
          className="full"
        />
        <FormField
          label="Address"
          name="address"
          as="textarea"
          value={form.address}
          onChange={handleChange}
          placeholder="Street, City"
          className="full"
          maxLength={250}
        />
      </form>
    </Modal>
  );
}
