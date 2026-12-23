const { api, connect, disconnect, createUser, createProduct } = require('./helpers');

beforeAll(connect);
afterAll(disconnect);

describe('Stock movements', () => {
  let auth;
  let product;

  beforeEach(async () => {
    ({ auth } = await createUser());
    product = (await createProduct(auth, { quantity: 10 })).body.data;
  });

  const stockIn = (quantity) => api.post('/api/stock/in').set('Authorization', auth).send({ productId: product._id, quantity, reason: 'Purchase' });
  const stockOut = (quantity) => api.post('/api/stock/out').set('Authorization', auth).send({ productId: product._id, quantity, reason: 'Sale' });

  it('adds stock and writes a ledger entry with the new balance', async () => {
    const res = await stockIn(5);
    expect(res.status).toBe(201);
    expect(res.body.data.product.quantity).toBe(15);
    expect(res.body.data.transaction).toMatchObject({ type: 'IN', quantity: 5, balanceAfter: 15 });
  });

  it('removes stock', async () => {
    const res = await stockOut(4);
    expect(res.status).toBe(201);
    expect(res.body.data.product.quantity).toBe(6);
  });

  it('never lets stock go below zero', async () => {
    const res = await stockOut(11);
    expect(res.status).toBe(400);
    expect(res.body.message).toMatch(/Insufficient stock/);

    const check = await api.get(`/api/products/${product._id}`).set('Authorization', auth);
    expect(check.body.data.quantity).toBe(10);
  });

  it('rejects zero, negative and invalid reasons', async () => {
    expect((await stockOut(0)).status).toBe(400);
    expect((await stockIn(-3)).status).toBe(400);
    const badReason = await api.post('/api/stock/in').set('Authorization', auth).send({ productId: product._id, quantity: 1, reason: 'Sale' });
    expect(badReason.status).toBe(400);
  });

  it('stays correct when many stock-out requests arrive at the same time', async () => {
    // 10 parallel requests for 3 units each, but only 10 units exist: at most 3 can succeed.
    const results = await Promise.all(Array.from({ length: 10 }, () => stockOut(3)));
    const succeeded = results.filter((r) => r.status === 201).length;
    expect(succeeded).toBe(3);

    const check = await api.get(`/api/products/${product._id}`).set('Authorization', auth);
    expect(check.body.data.quantity).toBe(1);

    // The ledger must explain the final quantity exactly.
    const ledger = await api.get(`/api/stock/transactions?productId=${product._id}&limit=100`).set('Authorization', auth);
    const net = ledger.body.data.reduce((sum, t) => sum + (t.type === 'IN' ? t.quantity : -t.quantity), 0);
    expect(net).toBe(1);
  });
});
