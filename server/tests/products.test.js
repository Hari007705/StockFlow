const { api, connect, disconnect, createUser, createProduct } = require('./helpers');

beforeAll(connect);
afterAll(disconnect);

describe('Products', () => {
  let owner;

  beforeAll(async () => {
    owner = await createUser('Owner');
  });

  it('creates a product and records the opening stock in the ledger', async () => {
    const res = await createProduct(owner.auth, { quantity: 15 });
    expect(res.status).toBe(201);
    expect(res.body.data.quantity).toBe(15);

    const ledger = await api.get(`/api/stock/transactions?productId=${res.body.data._id}`).set('Authorization', owner.auth);
    expect(ledger.body.data).toHaveLength(1);
    expect(ledger.body.data[0]).toMatchObject({ type: 'IN', quantity: 15, reason: 'Opening Stock', balanceAfter: 15 });
  });

  it('rejects invalid product data', async () => {
    const res = await api.post('/api/products').set('Authorization', owner.auth).send({ name: '', costPrice: -5 });
    expect(res.status).toBe(400);
    expect(res.body.errors).toHaveProperty('name');
    expect(res.body.errors).toHaveProperty('costPrice');
  });

  it('rejects a duplicate SKU for the same user (case-insensitive)', async () => {
    await createProduct(owner.auth, { sku: 'DUP-1' });
    const res = await createProduct(owner.auth, { sku: 'dup-1' });
    expect(res.status).toBe(409);
    expect(res.body.message).toBe('SKU already exists');
  });

  it('does not allow quantity to be changed through a normal update', async () => {
    const created = await createProduct(owner.auth, { quantity: 10 });
    const { _id, name, sku, category, costPrice, sellingPrice, reorderLevel } = created.body.data;
    const res = await api
      .put(`/api/products/${_id}`)
      .set('Authorization', owner.auth)
      .send({ name: `${name} v2`, sku, category, costPrice, sellingPrice, reorderLevel, quantity: 9999 });
    expect(res.status).toBe(200);
    expect(res.body.data.name).toBe(`${name} v2`);
    expect(res.body.data.quantity).toBe(10);
  });

  it('supports server-side search, status filter and pagination', async () => {
    await createProduct(owner.auth, { name: 'Zebra Pen', sku: 'ZP-1', quantity: 0 });
    const search = await api.get('/api/products?search=zebra').set('Authorization', owner.auth);
    expect(search.body.data.map((p) => p.name)).toEqual(['Zebra Pen']);

    const outOfStock = await api.get('/api/products?status=out').set('Authorization', owner.auth);
    expect(outOfStock.body.data.every((p) => p.quantity === 0)).toBe(true);

    const page = await api.get('/api/products?page=1&limit=2').set('Authorization', owner.auth);
    expect(page.body.data).toHaveLength(2);
    expect(page.body.meta).toMatchObject({ page: 1, limit: 2 });
    expect(page.body.meta.total).toBeGreaterThan(2);
  });

  it('returns 400 for a malformed id', async () => {
    const res = await api.get('/api/products/not-an-id').set('Authorization', owner.auth);
    expect(res.status).toBe(400);
  });
});

describe('Data isolation between users', () => {
  it("never lets user B read, update or delete user A's product", async () => {
    const userA = await createUser('User A');
    const userB = await createUser('User B');
    const product = (await createProduct(userA.auth)).body.data;

    const list = await api.get('/api/products').set('Authorization', userB.auth);
    expect(list.body.meta.total).toBe(0);

    const read = await api.get(`/api/products/${product._id}`).set('Authorization', userB.auth);
    expect(read.status).toBe(404);

    const update = await api
      .put(`/api/products/${product._id}`)
      .set('Authorization', userB.auth)
      .send({ name: 'Hacked', sku: 'X', category: 'X', costPrice: 1, sellingPrice: 1 });
    expect(update.status).toBe(404);

    const stock = await api.post('/api/stock/out').set('Authorization', userB.auth).send({ productId: product._id, quantity: 1, reason: 'Sale' });
    expect(stock.status).toBe(404);

    const remove = await api.delete(`/api/products/${product._id}`).set('Authorization', userB.auth);
    expect(remove.status).toBe(404);

    // User A's product is untouched.
    const check = await api.get(`/api/products/${product._id}`).set('Authorization', userA.auth);
    expect(check.body.data).toMatchObject({ name: product.name, quantity: product.quantity });
  });

  it('allows two different users to use the same SKU', async () => {
    const userA = await createUser();
    const userB = await createUser();
    expect((await createProduct(userA.auth, { sku: 'SHARED-1' })).status).toBe(201);
    expect((await createProduct(userB.auth, { sku: 'SHARED-1' })).status).toBe(201);
  });
});
