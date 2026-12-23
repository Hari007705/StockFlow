import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import AuthLayout from '../components/layout/AuthLayout';
import Button from '../components/common/Button';
import FormField from '../components/common/FormField';
import { useAuth } from '../context/AuthContext';
import { getErrorMessage, getFieldErrors } from '../api/axiosClient';

const initialForm = { name: '', businessName: '', email: '', password: '', confirmPassword: '' };

export default function Register() {
  const { register } = useAuth();
  const navigate = useNavigate();
  const [form, setForm] = useState(initialForm);
  const [errors, setErrors] = useState({});
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
    setErrors((prev) => ({ ...prev, [e.target.name]: undefined }));
  };

  const validate = () => {
    const v = {};
    if (!form.name.trim()) v.name = 'Name is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) v.email = 'Enter a valid email';
    if (form.password.length < 6) v.password = 'Password must be at least 6 characters';
    if (form.confirmPassword !== form.password) v.confirmPassword = 'Passwords do not match';
    return v;
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const validationErrors = validate();
    if (Object.keys(validationErrors).length) {
      setErrors(validationErrors);
      return;
    }

    setLoading(true);
    try {
      const { confirmPassword, ...payload } = form;
      await register(payload);
      toast.success('Account created successfully!');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setErrors(getFieldErrors(err));
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <AuthLayout>
      <h2>Create your account</h2>
      <p className="subtitle">Start tracking your stock in minutes</p>

      <form onSubmit={handleSubmit} noValidate>
        <FormField label="Full Name" name="name" value={form.name} onChange={handleChange} error={errors.name} placeholder="Your name" autoComplete="name" required />
        <FormField
          label="Business Name"
          name="businessName"
          value={form.businessName}
          onChange={handleChange}
          placeholder="e.g. Sri Murugan Stores"
          autoComplete="organization"
        />
        <FormField label="Email" name="email" type="email" value={form.email} onChange={handleChange} error={errors.email} placeholder="you@company.com" autoComplete="email" required />
        <FormField
          label="Password"
          name="password"
          type="password"
          value={form.password}
          onChange={handleChange}
          error={errors.password}
          placeholder="At least 6 characters"
          autoComplete="new-password"
          required
        />
        <FormField
          label="Confirm Password"
          name="confirmPassword"
          type="password"
          value={form.confirmPassword}
          onChange={handleChange}
          error={errors.confirmPassword}
          placeholder="Re-enter password"
          autoComplete="new-password"
          required
        />
        <Button type="submit" block loading={loading}>
          Create Account
        </Button>
      </form>

      <p className="auth-footer">
        Already have an account? <Link to="/login">Sign in</Link>
      </p>
    </AuthLayout>
  );
}
