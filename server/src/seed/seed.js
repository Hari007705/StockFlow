/* Seeds a demo account with realistic suppliers, products and 30 days of stock history.
   Run with: npm run seed */
require('dotenv').config();
const mongoose = require('mongoose');
const connectDB = require('../config/db');
const User = require('../models/User');
const Supplier = require('../models/Supplier');
const Product = require('../models/Product');
const StockTransaction = require('../models/StockTransaction');
const Sale = require('../models/Sale');
const Counter = require('../models/Counter');
const Customer = require('../models/Customer');
const PurchaseOrder = require('../models/PurchaseOrder');

const DEMO_EMAIL = 'demo@stockflow.com';
const DEMO_PASSWORD = 'demo123';

const suppliers = [
  { name: 'Sri Lakshmi Traders', contactPerson: 'Ravi Kumar', email: 'ravi@srilakshmi.in', phone: '+91 98400 12345', address: 'T. Nagar, Chennai' },
  { name: 'TechZone Distributors', contactPerson: 'Priya Sharma', email: 'sales@techzone.in', phone: '+91 99620 54321', address: 'Electronic City, Bengaluru' },
  { name: 'Annai Office Supplies', contactPerson: 'Karthik', email: 'karthik@annaioffice.in', phone: '+91 94440 67890', address: 'Gandhipuram, Coimbatore' },
  { name: 'Green Leaf Organics', contactPerson: 'Meena', email: 'orders@greenleaf.in', phone: '+91 90030 11223', address: 'Anna Nagar, Madurai' },
  { name: 'Prime Hardware Co.', contactPerson: 'Suresh Babu', email: 'suresh@primehw.in', phone: '+91 97890 44556', address: 'Guindy, Chennai' },
  { name: 'Metro Wholesale Mart', contactPerson: 'Anitha', email: 'anitha@metromart.in', phone: '+91 93800 77889', address: 'Tiruchirappalli' },
];

// [name, sku, category, supplierIndex, unit, cost, price, reorderLevel, openingStock]
const products = [
  ['Wireless Mouse', 'ELE-001', 'Electronics', 1, 'pcs', 350, 599, 15, 60],
  ['USB-C Charger 65W', 'ELE-002', 'Electronics', 1, 'pcs', 900, 1499, 10, 25],
  ['Mechanical Keyboard', 'ELE-003', 'Electronics', 1, 'pcs', 1800, 2799, 8, 12],
  ['HDMI Cable 2m', 'ELE-004', 'Electronics', 1, 'pcs', 120, 249, 20, 80],
  ['Bluetooth Speaker', 'ELE-005', 'Electronics', 1, 'pcs', 1100, 1899, 6, 9],
  ['A4 Copier Paper (500)', 'OFF-001', 'Office Supplies', 2, 'ream', 220, 320, 25, 120],
  ['Ball Pen Blue (Box of 50)', 'OFF-002', 'Office Supplies', 2, 'box', 180, 275, 10, 40],
  ['Stapler Heavy Duty', 'OFF-003', 'Office Supplies', 2, 'pcs', 150, 260, 8, 18],
  ['Whiteboard Marker Set', 'OFF-004', 'Office Supplies', 2, 'set', 90, 160, 15, 30],
  ['Organic Basmati Rice 5kg', 'GRO-001', 'Groceries', 3, 'bag', 520, 699, 20, 70],
  ['Cold Pressed Groundnut Oil 1L', 'GRO-002', 'Groceries', 3, 'bottle', 210, 289, 25, 90],
  ['Filter Coffee Powder 500g', 'GRO-003', 'Groceries', 0, 'pack', 240, 340, 15, 45],
  ['Toor Dal 1kg', 'GRO-004', 'Groceries', 0, 'pack', 130, 175, 30, 110],
  ['Jaggery Powder 1kg', 'GRO-005', 'Groceries', 3, 'pack', 85, 130, 20, 35],
  ['Cordless Drill 18V', 'HRD-001', 'Hardware', 4, 'pcs', 2600, 3999, 4, 8],
  ['Screwdriver Set (32 pcs)', 'HRD-002', 'Hardware', 4, 'set', 420, 699, 10, 22],
  ['LED Bulb 9W', 'HRD-003', 'Hardware', 4, 'pcs', 60, 110, 50, 200],
  ['Measuring Tape 5m', 'HRD-004', 'Hardware', 4, 'pcs', 95, 180, 15, 14],
  ['Steel Water Bottle 1L', 'HOM-001', 'Home & Kitchen', 5, 'pcs', 260, 449, 12, 40],
  ['Non-stick Tawa', 'HOM-002', 'Home & Kitchen', 5, 'pcs', 480, 799, 6, 10],
  ['Pressure Cooker 3L', 'HOM-003', 'Home & Kitchen', 5, 'pcs', 1150, 1650, 5, 7],
  ['Cotton Bath Towel', 'HOM-004', 'Home & Kitchen', 5, 'pcs', 210, 399, 15, 50],
];

const CUSTOMER_PROFILES = [
  { name: 'Arun Kumar', phone: '+91 98410 22334', email: 'arun.k@gmail.com', address: 'Velachery, Chennai' },
  { name: 'Divya R', phone: '+91 99400 55667', email: 'divya.r@gmail.com', address: 'Adyar, Chennai' },
  { name: 'Mohammed Irfan', phone: '+91 90250 88990', email: '', address: 'Mount Road, Chennai' },
  { name: 'Lakshmi Narayanan', phone: '+91 94450 11220', email: 'lakshmi.n@yahoo.com', address: 'Mylapore, Chennai' },
  { name: 'Sathish Enterprises', phone: '+91 97100 33445', email: 'accounts@sathishent.in', address: 'Ambattur Industrial Estate, Chennai', gstin: '33ABCDE1234F1Z5' },
  { name: 'Nisha P', phone: '+91 93600 77880', email: '', address: 'Tambaram, Chennai' },
  { name: 'Vignesh Traders', phone: '+91 98844 66778', email: 'vignesh.traders@gmail.com', address: 'Poonamallee, Chennai', gstin: '33PQRSX6789K1Z2' },
  { name: 'Keerthana S', phone: '+91 95000 12121', email: 'keerthana.s@outlook.com', address: 'Porur, Chennai' },
];

const randomInt = (min, max) => Math.floor(Math.random() * (max - min + 1)) + min;

const daysAgo = (days) => {
  const date = new Date();
  date.setDate(date.getDate() - days);
  date.setHours(randomInt(9, 19), randomInt(0, 59), 0, 0);
  const now = new Date();
  return date > now ? new Date(now.getTime() - randomInt(5, 120) * 60000) : date;
};

const seed = async () => {
  await connectDB();

  const existing = await User.findOne({ email: DEMO_EMAIL });
  if (existing) {
    await Promise.all([
      Supplier.deleteMany({ user: existing._id }),
      Product.deleteMany({ user: existing._id }),
      StockTransaction.deleteMany({ user: existing._id }),
      Sale.deleteMany({ user: existing._id }),
      Counter.deleteMany({ user: existing._id }),
      Customer.deleteMany({ user: existing._id }),
      PurchaseOrder.deleteMany({ user: existing._id }),
      existing.deleteOne(),
    ]);
    console.log('Removed old demo data');
  }

  const user = await User.create({
    name: 'Demo User',
    email: DEMO_EMAIL,
    password: DEMO_PASSWORD,
    businessName: 'StockFlow Demo Store',
    settings: {
      address: '12, Anna Salai, T. Nagar, Chennai - 600017',
      phone: '+91 44 2434 5678',
      gstin: '33AAACS1234A1Z9',
      invoicePrefix: 'INV',
      poPrefix: 'PO',
      defaultTaxRate: 18,
      invoiceFooter: 'Thank you for shopping with us! Goods once sold can be exchanged within 7 days.',
    },
  });

  const createdSuppliers = await Supplier.insertMany(suppliers.map((s) => ({ ...s, user: user._id })));
  const createdCustomers = await Customer.insertMany(CUSTOMER_PROFILES.map((c) => ({ ...c, user: user._id })));
  const purchaseOrders = [];

  const transactions = [];
  const sales = [];
  const opened = daysAgo(30);
  const ledger = (product, type, quantity, unitPrice, reason, note, at) =>
    transactions.push({
      user: user._id, product: product._id, type, quantity, balanceAfter: product.quantity,
      unitPrice, reason, note, createdAt: at, updatedAt: at,
    });

  // 1) Create every product with its opening stock.
  const createdProducts = products.map(([name, sku, category, supIdx, unit, costPrice, sellingPrice, reorderLevel, opening]) => {
    const product = new Product({
      user: user._id, name, sku, category, supplier: createdSuppliers[supIdx]._id, unit, costPrice, sellingPrice,
      reorderLevel, quantity: opening, description: `${name} supplied by ${createdSuppliers[supIdx].name}.`,
      createdAt: opened, updatedAt: opened,
    });
    product.opening = opening;
    ledger(product, 'IN', opening, costPrice, 'Opening Stock', 'Initial stock', opened);
    return product;
  });

  const atTime = (day, hour, minute) => {
    const date = new Date();
    date.setDate(date.getDate() - day);
    date.setHours(hour, minute, 0, 0);
    const now = new Date();
    return date > now ? new Date(now.getTime() - randomInt(5, 90) * 60000) : date;
  };

  // 2) Simulate 30 days: purchases in the morning, then sales grouped into invoices of 1-3 items.
  let invoiceSeq = 0;
  for (let day = 29; day >= 0; day -= 1) {
    createdProducts.forEach((product) => {
      if (day > 3 && Math.random() < 0.08) {
        const supplierName = createdSuppliers.find((sup) => sup._id.equals(product.supplier)).name;
        const bought = randomInt(Math.ceil(product.opening / 4), Math.ceil(product.opening / 2));
        product.quantity += bought;
        const at = atTime(day, 9, randomInt(0, 50));
        const ordered = new Date(at.getTime() - randomInt(2, 4) * 86400000);
        purchaseOrders.push({
          user: user._id, poNumber: '', supplier: product.supplier, supplierName, status: 'Received',
          items: [{ product: product._id, name: product.name, sku: product.sku, unit: product.unit, quantity: bought, unitCost: product.costPrice, total: bought * product.costPrice }],
          totalAmount: bought * product.costPrice, expectedDate: at, receivedAt: at, createdAt: ordered, updatedAt: at,
        });
        ledger(product, 'IN', bought, product.costPrice, 'Purchase', `PO-REF-${purchaseOrders.length} from ${supplierName}`, at);
      }
    });

    const lines = [];
    createdProducts.forEach((product) => {
      if (product.quantity > 0 && Math.random() < 0.4) {
        const qty = Math.min(product.quantity, randomInt(1, Math.max(2, Math.ceil(product.opening / 15))));
        if (Math.random() < 0.05) {
          product.quantity -= qty;
          ledger(product, 'OUT', qty, product.costPrice, 'Damaged', 'Damaged in storage', atTime(day, 18, randomInt(0, 59)));
        } else {
          lines.push({ product, qty });
        }
      }
    });

    lines.sort(() => Math.random() - 0.5);
    while (lines.length) {
      const chunk = lines.splice(0, randomInt(1, 3));
      const at = atTime(day, randomInt(10, 20), randomInt(0, 59));
      invoiceSeq += 1;
      const invoiceNumber = `INV-${String(invoiceSeq).padStart(4, '0')}`;
      const items = chunk.map(({ product, qty }) => {
        product.quantity -= qty;
        ledger(product, 'OUT', qty, product.sellingPrice, 'Sale', `Invoice ${invoiceNumber}`, at);
        return {
          product: product._id, name: product.name, sku: product.sku, category: product.category, unit: product.unit, quantity: qty,
          unitPrice: product.sellingPrice, costPrice: product.costPrice, total: product.sellingPrice * qty,
        };
      });
      const subtotal = items.reduce((sum, i) => sum + i.total, 0);
      const cost = items.reduce((sum, i) => sum + i.costPrice * i.quantity, 0);
      const discount = subtotal > 2000 && Math.random() < 0.3 ? 100 : 0;
      const taxRate = Math.random() < 0.5 ? 18 : 0;
      const taxAmount = Math.round(((subtotal - discount) * taxRate) / 100 * 100) / 100;
      // About 40% of bills are walk-in customers, the rest are saved customers.
      const customer = Math.random() < 0.4 ? null : createdCustomers[randomInt(0, createdCustomers.length - 1)];
      sales.push({
        user: user._id, invoiceNumber, customer: customer?._id || null, customerName: customer?.name || 'Walk-in Customer', customerPhone: customer?.phone || '', items, subtotal,
        discount, taxRate, taxAmount, grandTotal: subtotal - discount + taxAmount, profit: subtotal - discount - cost,
        paymentMethod: ['Cash', 'UPI', 'Card'][randomInt(0, 2)], status: 'Completed', createdAt: at, updatedAt: at,
      });
    }
  }

  // Number invoices in time order (INV-0001 is the oldest) and update the ledger notes to match.
  sales.sort((x, y) => x.createdAt - y.createdAt);
  const renamed = new Map();
  sales.forEach((sale, index) => {
    const finalNumber = `INV-${String(index + 1).padStart(4, '0')}`;
    renamed.set(`Invoice ${sale.invoiceNumber}`, `Invoice ${finalNumber}`);
    sale.invoiceNumber = finalNumber;
  });
  transactions.forEach((t) => {
    if (renamed.has(t.note)) t.note = renamed.get(t.note);
  });

  // Number purchase orders in time order and point the ledger notes at the real PO numbers.
  const poOrder = purchaseOrders.map((po, index) => ({ po, ref: `PO-REF-${index + 1}` })).sort((a, b) => a.po.createdAt - b.po.createdAt);
  const poRenamed = new Map();
  poOrder.forEach(({ po, ref }, index) => {
    po.poNumber = `PO-${String(index + 1).padStart(4, '0')}`;
    poRenamed.set(ref, po.poNumber);
  });
  transactions.forEach((t) => {
    const match = /^(PO-REF-\d+) from (.*)$/.exec(t.note);
    if (match) t.note = `${poRenamed.get(match[1])} from ${match[2]}`;
  });

  await Product.insertMany(createdProducts, { timestamps: false });
  await StockTransaction.insertMany(transactions, { timestamps: false });
  await Sale.insertMany(sales, { timestamps: false });
  await Counter.findOneAndUpdate({ user: user._id, name: 'invoice' }, { seq: invoiceSeq }, { upsert: true });
  await PurchaseOrder.insertMany(purchaseOrders, { timestamps: false });

  // Make sure the dashboard always shows a few low / out-of-stock alerts.
  const alertSkus = { 'ELE-005': 0, 'HRD-001': 2, 'HOM-003': 3 };
  for (const [sku, target] of Object.entries(alertSkus)) {
    const product = await Product.findOne({ user: user._id, sku });
    if (product.quantity > target) {
      const qty = product.quantity - target;
      product.quantity = target;
      await product.save();
      await StockTransaction.create({
        user: user._id, product: product._id, type: 'OUT', quantity: qty, balanceAfter: target,
        unitPrice: product.costPrice, reason: 'Adjustment', note: 'Stock count correction',
      });
      transactions.push(null);
    }
  }

  // A few pending orders for products that are running low (receive them from the Purchase Orders page).
  const lowProducts = await Product.find({ user: user._id, $expr: { $lte: ['$quantity', '$reorderLevel'] } }).limit(3);
  let poSeq = purchaseOrders.length;
  for (const product of lowProducts) {
    poSeq += 1;
    const supplier = createdSuppliers.find((sup) => sup._id.equals(product.supplier));
    const qty = product.reorderLevel * 2;
    await PurchaseOrder.create({
      user: user._id, poNumber: `PO-${String(poSeq).padStart(4, '0')}`, supplier: supplier._id, supplierName: supplier.name,
      items: [{ product: product._id, name: product.name, sku: product.sku, unit: product.unit, quantity: qty, unitCost: product.costPrice, total: qty * product.costPrice }],
      totalAmount: qty * product.costPrice, expectedDate: new Date(Date.now() + 3 * 86400000), note: 'Reorder for low stock',
    });
  }
  await Counter.findOneAndUpdate({ user: user._id, name: 'purchase' }, { seq: poSeq }, { upsert: true });

  console.log('\nSeed completed');
  console.log(`  Suppliers:    ${createdSuppliers.length}`);
  console.log(`  Products:     ${products.length}`);
  console.log(`  Transactions: ${transactions.length}`);
  console.log(`  Invoices:     ${sales.length}`);
  console.log(`  Customers:    ${createdCustomers.length}`);
  console.log(`  Purchase POs: ${poSeq}`);
  console.log(`\n  Login: ${DEMO_EMAIL} / ${DEMO_PASSWORD}\n`);
};

seed()
  .catch((err) => {
    console.error('Seed failed:', err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
