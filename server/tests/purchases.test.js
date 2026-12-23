const { api, connect, disconnect, createUser, createProduct, createSupplier } = require('./helpers');

beforeAll(connect);
afterAll(disconnect);

describe('Purchase orders', () => {
  let auth;
  let product;
  let supplier;

  beforeEach(async () => {
    ({ auth } = await createUser());
    supplier = (await createSupplier(auth)).body.data;
    product = (await createProduct(auth, { quantity: 2, costPrice: 40 })).body.data;
  });

  const createOrder = () =>
    api
      .post('/api/purchases')
      .set('Authorization', auth)
      .send({ supplierId: supplier._id, items: [{ productId: product._id, quantity: 25, unitCost: 38 }] });

  const getQty = async () => (await api.get(`/api/products/${product._id}`).set('Authorization', auth)).body.data.quantity;

  it('creates a pending order without changing stock', async () => {
    const res = await createOrder();
    expect(res.status).toBe(201);
    expect(res.body.data).toMatchObject({ status: 'Pending', totalAmount: 950, poNumber: 'PO-0001' });
    expect(await getQty()).toBe(2);
  });

  it('adds the stock when the order is received', async () => {
    const order = (await createOrder()).body.data;
    const res = await api.patch(`/api/purchases/${order._id}/receive`).set('Authorization', auth);
    expect(res.status).toBe(200);
    expect(await getQty()).toBe(27);

    const ledger = await api.get(`/api/stock/transactions?productId=${product._id}&type=IN`).set('Authorization', auth);
    expect(ledger.body.data[0]).toMatchObject({ reason: 'Purchase', quantity: 25, balanceAfter: 27 });
  });

  it('never receives the same order twice, even with parallel clicks', async () => {
    const order = (await createOrder()).body.data;
    const results = await Promise.all(
      Array.from({ length: 5 }, () => api.patch(`/api/purchases/${order._id}/receive`).set('Authorization', auth))
    );
    expect(results.filter((r) => r.status === 200)).toHaveLength(1);
    expect(await getQty()).toBe(27);
  });

  it('cannot cancel an order after it is received', async () => {
    const order = (await createOrder()).body.data;
    await api.patch(`/api/purchases/${order._id}/receive`).set('Authorization', auth);
    const res = await api.patch(`/api/purchases/${order._id}/cancel`).set('Authorization', auth);
    expect(res.status).toBe(400);
  });

  it("rejects another user's supplier", async () => {
    const other = await createUser();
    const res = await api
      .post('/api/purchases')
      .set('Authorization', other.auth)
      .send({ supplierId: supplier._id, items: [{ productId: product._id, quantity: 1, unitCost: 1 }] });
    expect(res.status).toBe(400);
  });
});
