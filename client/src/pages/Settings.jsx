import { useEffect, useState } from 'react';
import toast from 'react-hot-toast';
import { FiMoon, FiSun } from 'react-icons/fi';
import Button from '../components/common/Button';
import FormField from '../components/common/FormField';
import { PageLoader } from '../components/common/Loader';
import { ErrorState } from '../components/common/EmptyState';
import settingsService from '../services/settingsService';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';
import { getErrorMessage, getFieldErrors } from '../api/axiosClient';

const GST_RATES = [0, 5, 12, 18, 28];
const PHONE_REGEX = /^[0-9+\-\s()]{7,20}$/;
const PREFIX_REGEX = /^[A-Za-z]{1,6}$/;

export default function Settings() {
  const { setUser } = useAuth();
  const { isDark, toggleTheme } = useTheme();
  const [form, setForm] = useState(null);
  const [errors, setErrors] = useState({});
  const [loadError, setLoadError] = useState('');
  const [saving, setSaving] = useState(false);

  const load = () => {
    setLoadError('');
    settingsService
      .get()
      .then(setForm)
      .catch((err) => setLoadError(getErrorMessage(err)));
  };

  useEffect(load, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: name === 'defaultTaxRate' ? Number(value) : value }));
    if (errors[name]) setErrors((prev) => ({ ...prev, [name]: undefined }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const v = {};
    if (form.phone && !PHONE_REGEX.test(form.phone)) v.phone = 'Enter a valid phone number';
    if (form.gstin && form.gstin.trim().length !== 15) v.gstin = 'GSTIN must be 15 characters';
    if (!PREFIX_REGEX.test(form.invoicePrefix)) v.invoicePrefix = 'Use 1-6 letters only';
    if (!PREFIX_REGEX.test(form.poPrefix)) v.poPrefix = 'Use 1-6 letters only';
    if (Object.keys(v).length) {
      setErrors(v);
      return;
    }

    setSaving(true);
    try {
      const res = await settingsService.update(form);
      setForm(res.data);
      const { businessName, ...settings } = res.data;
      setUser((prev) => ({ ...prev, businessName, settings }));
      toast.success(res.message);
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loadError) return <ErrorState message={loadError} onRetry={load} />;
  if (!form) return <PageLoader />;

  return (
    <>
      <div className="page-header">
        <div>
          <h1>Settings</h1>
          <p>Business details are printed on your invoices and purchase orders.</p>
        </div>
      </div>

      <form onSubmit={handleSubmit} noValidate>
        <div className="profile-grid">
          <div className="card">
            <div className="card-header">
              <h3>Business Profile</h3>
            </div>
            <div className="card-body settings-form">
              <FormField label="Business Name" name="businessName" value={form.businessName} onChange={handleChange} placeholder="e.g. Sri Murugan Stores" maxLength={100} />
              <FormField label="Address" name="address" as="textarea" value={form.address} onChange={handleChange} placeholder="Shop address shown on invoices" maxLength={250} />
              <FormField label="Phone" name="phone" value={form.phone} onChange={handleChange} error={errors.phone} placeholder="+91 44 2434 5678" />
              <FormField
                label="GSTIN"
                name="gstin"
                value={form.gstin}
                onChange={handleChange}
                error={errors.gstin}
                placeholder="33AAACS1234A1Z9"
                maxLength={15}
                hint="15-character GST number (optional)"
              />
            </div>
          </div>

          <div>
            <div className="card mb-20">
              <div className="card-header">
                <h3>Invoice &amp; Purchase Settings</h3>
              </div>
              <div className="card-body settings-form">
                <div className="form-grid">
                  <FormField
                    label="Invoice Prefix"
                    name="invoicePrefix"
                    value={form.invoicePrefix}
                    onChange={handleChange}
                    error={errors.invoicePrefix}
                    hint={`Next: ${(form.invoicePrefix || 'INV').toUpperCase()}-0001`}
                    maxLength={6}
                  />
                  <FormField
                    label="PO Prefix"
                    name="poPrefix"
                    value={form.poPrefix}
                    onChange={handleChange}
                    error={errors.poPrefix}
                    hint={`Next: ${(form.poPrefix || 'PO').toUpperCase()}-0001`}
                    maxLength={6}
                  />
                </div>
                <FormField label="Default GST Rate" name="defaultTaxRate" as="select" value={form.defaultTaxRate} onChange={handleChange} hint="Pre-selected on every new sale">
                  {GST_RATES.map((r) => (
                    <option key={r} value={r}>
                      {r === 0 ? 'No GST' : `${r}%`}
                    </option>
                  ))}
                </FormField>
                <FormField
                  label="Invoice Footer"
                  name="invoiceFooter"
                  value={form.invoiceFooter}
                  onChange={handleChange}
                  placeholder="Thank you for your business!"
                  maxLength={150}
                />
              </div>
            </div>

            <div className="card">
              <div className="card-header">
                <h3>Appearance</h3>
              </div>
              <div className="card-body setting-row">
                <div>
                  <strong>Dark mode</strong>
                  <p className="text-muted">Easier on the eyes at night. Saved on this device.</p>
                </div>
                <button type="button" className={`switch ${isDark ? 'on' : ''}`} onClick={toggleTheme} role="switch" aria-checked={isDark} aria-label="Dark mode">
                  <span>{isDark ? <FiMoon size={12} /> : <FiSun size={12} />}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        <div className="form-actions">
          <Button type="submit" loading={saving}>
            Save Settings
          </Button>
        </div>
      </form>
    </>
  );
}
