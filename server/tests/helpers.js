const mongoose = require('mongoose');
const request = require('supertest');
const app = require('../src/app');

const api = request(app);

const connect = async () => {
  if (!process.env.MONGO_URI.includes('test')) throw new Error('Refusing to run tests on a non-test database');
  await mongoose.connect(process.env.MONGO_URI);
  await mongoose.connection.dropDatabase();
  // Unique indexes (e.g. SKU per user) must exist before tests rely on them.
  await Promise.all(Object.values(mongoose.models).map((model) => model.syncIndexes()));
};

const disconnect = async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
};

let counter = 0;

// Registers a new user and returns { token, user, auth } where auth is the header value.
const createUser = async (name = 'Test User') => {
  counter += 1;
  const res = await api.post('/api/auth/register').send({
    name,
    email: `user${counter}-${Date.now()}@test.com`,
    password: 'secret123',
  });
  return { token: res.body.token, user: res.body.user, auth: `Bearer ${res.body.token}` };
};

const createProduct = (auth, overrides = {}) => {
  counter += 1;
  return api
    .post('/api/products')
    .set('Authorization', auth)
    .send({
      name: `Product ${counter}`,
      sku: `SKU-${counter}`,
      category: 'General',
      costPrice: 50,
      sellingPrice: 80,
      quantity: 20,
      reorderLevel: 5,
      ...overrides,
    });
};

const createSupplier = (auth, name = `Supplier ${Date.now()}`) =>
  api.post('/api/suppliers').set('Authorization', auth).send({ name });

module.exports = { api, connect, disconnect, createUser, createProduct, createSupplier };
