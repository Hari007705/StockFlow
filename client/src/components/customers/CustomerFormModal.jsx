import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import Modal from '../common/Modal';
import Button from '../common/Button';
import FormField from '../common/FormField';
import customerService from '../../services/customerService';
import { getErrorMessage, getFieldErrors } from '../../api/axiosClient';

const emptyForm = { name: '', phone: '', email: '', address: '', gstin: '', notes: '' };
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const PHONE_REGEX = /^[0-9+\-\s()]{7,20}$/;

export default function CustomerFormModal({ open, customer, onClose, onSaved }) {
  const isEdit = Boolean(customer);
  const [form, setForm] = useState(emptyForm);
  const [errors, setErrors] = useState({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!open) return;
    setErrors({});
    setForm(
      customer
        ? {
            name: customer.name,
            phone: customer.phone || '',
            email: customer.email || '',
            address: customer.address || '',
            gstin: customer.gstin || '',
            notes: customer.notes || '',
          }
        : emptyForm
    );
  }, [open, customer]);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const v = {};
    if (!form.name.trim()) v.name = 'Customer name is required';
    if (form.phone && !PHONE_REGEX.test(form.phone)) v.phone = 'Enter a valid phone number';
    if (form.email && !EMAIL_REGEX.test(form.email)) v.email = 'Enter a valid email';
    if (form.gstin && form.gstin.trim().length !== 15) v.gstin = 'GSTIN must be 15 characters';
    if (Object.keys(v).length) {
      setErrors(v);
      return;
    }

    setSaving(true);
    try {
      const res = isEdit ? await customerService.update(customer._id, form) : await customerService.create(form);
      toast.success(res.message);
      onSaved(res.data);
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
      title={isEdit ? 'Edit Customer' : 'Add Customer'}
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose} disabled={saving}>
            Cancel
          </Button>
          <Button type="submit" form="customer-form" loading={saving}>
            {isEdit ? 'Save Changes' : 'Add Customer'}
          </Button>
        </>
      }
    >
      <form id="customer-form" className="form-grid" onSubmit={handleSubmit} noValidate>
        <FormField label="Customer Name" name="name" value={form.name} onChange={handleChange} error={errors.name} placeholder="e.g. Arun Kumar" required className="full" />
        <FormField label="Phone" name="phone" value={form.phone} onChange={handleChange} error={errors.phone} placeholder="+91 98400 12345" hint="Must be unique" />
        <FormField label="Email" name="email" type="email" value={form.email} onChange={handleChange} error={errors.email} placeholder="name@example.com" />
        <FormField
          label="GSTIN"
          name="gstin"
          value={form.gstin}
          onChange={handleChange}
          error={errors.gstin}
          placeholder="33ABCDE1234F1Z5"
          hint="For business customers (optional)"
          maxLength={15}
          className="full"
        />
        <FormField label="Address" name="address" as="textarea" value={form.address} onChange={handleChange} placeholder="Street, City" className="full" maxLength={250} />
        <FormField label="Notes" name="notes" value={form.notes} onChange={handleChange} placeholder="e.g. Prefers UPI payment" className="full" maxLength={250} />
      </form>
    </Modal>
  );
}
