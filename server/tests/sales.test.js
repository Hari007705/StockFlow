const { api, connect, disconnect, createUser, createProduct } = require('./helpers');

beforeAll(connect);
afterAll(disconnect);

const getQty = async (auth, id) => (await api.get(`/api/products/${id}`).set('Authorization', auth)).body.data.quantity;

describe('Sales / invoices', () => {
  let auth;
  let pen;
  let book;

  beforeEach(async () => {
    ({ auth } = await createUser());
    pen = (await createProduct(auth, { name: 'Pen', costPrice: 6, sellingPrice: 10, quantity: 50 })).body.data;
    book = (await createProduct(auth, { name: 'Book', costPrice: 30, sellingPrice: 50, quantity: 5 })).body.data;
  });

  const sell = (body) => api.post('/api/sales').set('Authorization', auth).send(body);

  it('creates an invoice, calculates totals and reduces stock', async () => {
    const res = await sell({
      items: [
        { productId: pen._id, quantity: 3 },
        { productId: book._id, quantity: 2 },
      ],
      discount: 10,
      taxRate: 18,
      paymentMethod: 'UPI',
    });
    expect(res.status).toBe(201);
    // subtotal 3*10 + 2*50 = 130, after discount 120, GST 18% = 21.6
    expect(res.body.data).toMatchObject({ subtotal: 130, discount: 10, taxAmount: 21.6, grandTotal: 141.6, invoiceNumber: 'INV-0001' });
    // profit = 120 - (3*6 + 2*30) = 42
    expect(res.body.data.profit).toBe(42);

    expect(await getQty(auth, pen._id)).toBe(47);
    expect(await getQty(auth, book._id)).toBe(3);
  });

  it('uses prices from the database, ignoring any price sent by the browser', async () => {
    const res = await sell({ items: [{ productId: pen._id, quantity: 1, unitPrice: 0.01 }] });
    expect(res.body.data.items[0].unitPrice).toBe(10);
    expect(res.body.data.grandTotal).toBe(10);
  });

  it('merges the same product added twice into one line', async () => {
    const res = await sell({ items: [{ productId: pen._id, quantity: 2 }, { productId: pen._id, quantity: 3 }] });
    expect(res.body.data.items).toHaveLength(1);
    expect(res.body.data.items[0].quantity).toBe(5);
  });

  it('changes nothing when one item does not have enough stock', async () => {
    const res = await sell({ items: [{ productId: pen._id, quantity: 5 }, { productId: book._id, quantity: 6 }] });
    expect(res.status).toBe(400);
    expect(await getQty(auth, pen._id)).toBe(50);
    expect(await getQty(auth, book._id)).toBe(5);
  });

  it('gives invoices running numbers', async () => {
    const first = await sell({ items: [{ productId: pen._id, quantity: 1 }] });
    const second = await sell({ items: [{ productId: pen._id, quantity: 1 }] });
    expect(first.body.data.invoiceNumber).toBe('INV-0001');
    expect(second.body.data.invoiceNumber).toBe('INV-0002');
  });

  it('restores stock when an invoice is cancelled, and only once', async () => {
    const sale = (await sell({ items: [{ productId: book._id, quantity: 4 }] })).body.data;
    expect(await getQty(auth, book._id)).toBe(1);

    const cancel = await api.patch(`/api/sales/${sale._id}/cancel`).set('Authorization', auth);
    expect(cancel.status).toBe(200);
    expect(cancel.body.data.status).toBe('Cancelled');
    expect(await getQty(auth, book._id)).toBe(5);

    const again = await api.patch(`/api/sales/${sale._id}/cancel`).set('Authorization', auth);
    expect(again.status).toBe(400);
    expect(await getQty(auth, book._id)).toBe(5);
  });

  it("does not let another user see or cancel the invoice", async () => {
    const sale = (await sell({ items: [{ productId: pen._id, quantity: 1 }] })).body.data;
    const other = await createUser();
    expect((await api.get(`/api/sales/${sale._id}`).set('Authorization', other.auth)).status).toBe(404);
    expect((await api.patch(`/api/sales/${sale._id}/cancel`).set('Authorization', other.auth)).status).toBe(404);
  });
});
