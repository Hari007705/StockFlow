const currencyFormatter = new Intl.NumberFormat('en-IN', {
  style: 'currency',
  currency: 'INR',
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat('en-IN');

export const formatCurrency = (value = 0) => currencyFormatter.format(value || 0);

export const formatNumber = (value = 0) => numberFormatter.format(value || 0);

export const formatDate = (value) =>
  value ? new Date(value).toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' }) : '-';

export const formatDateTime = (value) =>
  value
    ? new Date(value).toLocaleString('en-IN', {
        day: '2-digit',
        month: 'short',
        hour: '2-digit',
        minute: '2-digit',
      })
    : '-';

export const getInitials = (name = '') =>
  name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0].toUpperCase())
    .join('');

export const STOCK_STATUS = {
  in: { label: 'In Stock', className: 'badge-success' },
  low: { label: 'Low Stock', className: 'badge-warning' },
  out: { label: 'Out of Stock', className: 'badge-danger' },
};

// Uploaded images are served by the API server: build a full URL when the API is on another domain.
export const getImageUrl = (path) => {
  if (!path) return '';
  const apiUrl = import.meta.env.VITE_API_URL;
  return apiUrl ? new URL(path, apiUrl).href : path;
};
