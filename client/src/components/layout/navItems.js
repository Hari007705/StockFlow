import {
  FiGrid,
  FiPackage,
  FiRepeat,
  FiTruck,
  FiAlertTriangle,
  FiUser,
  FiShoppingCart,
  FiFileText,
  FiUsers,
  FiClipboard,
  FiBarChart2,
  FiSettings,
} from 'react-icons/fi';

export const NAV_SECTIONS = [
  {
    title: 'Overview',
    items: [
      { to: '/dashboard', label: 'Dashboard', icon: FiGrid },
      { to: '/reports', label: 'Reports', icon: FiBarChart2 },
    ],
  },
  {
    title: 'Sales',
    items: [
      { to: '/sales/new', label: 'New Sale', icon: FiShoppingCart, end: true },
      { to: '/sales', label: 'Invoices', icon: FiFileText, match: /^\/sales\/(?!new)/ },
      { to: '/customers', label: 'Customers', icon: FiUsers },
    ],
  },
  {
    title: 'Inventory',
    items: [
      { to: '/products', label: 'Products', icon: FiPackage },
      { to: '/stock-history', label: 'Stock History', icon: FiRepeat },
      { to: '/low-stock', label: 'Low Stock Alerts', icon: FiAlertTriangle },
    ],
  },
  {
    title: 'Purchasing',
    items: [
      { to: '/purchases', label: 'Purchase Orders', icon: FiClipboard },
      { to: '/suppliers', label: 'Suppliers', icon: FiTruck },
    ],
  },
  {
    title: 'Account',
    items: [
      { to: '/settings', label: 'Settings', icon: FiSettings },
      { to: '/profile', label: 'My Profile', icon: FiUser },
    ],
  },
];

const DETAIL_TITLES = [
  [/^\/products\/.+/, 'Product Details'],
  [/^\/sales\/new$/, 'New Sale'],
  [/^\/sales\/.+/, 'Invoice'],
  [/^\/customers\/.+/, 'Customer Details'],
  [/^\/purchases\/new$/, 'New Purchase Order'],
  [/^\/purchases\/.+/, 'Purchase Order'],
];

// Page title shown in the top bar, based on the current URL.
export const getPageTitle = (pathname) => {
  const detail = DETAIL_TITLES.find(([pattern]) => pattern.test(pathname));
  if (detail) return detail[1];
  const item = NAV_SECTIONS.flatMap((s) => s.items).find((i) => pathname.startsWith(i.to));
  return item ? item.label : 'StockFlow';
};
