const { api, connect, disconnect, createUser } = require('./helpers');

beforeAll(connect);
afterAll(disconnect);

describe('Authentication', () => {
  const credentials = { name: 'Asha', email: 'asha@test.com', password: 'secret123' };

  it('registers a new user and returns a token without the password', async () => {
    const res = await api.post('/api/auth/register').send(credentials);
    expect(res.status).toBe(201);
    expect(res.body.token).toBeDefined();
    expect(res.body.user.email).toBe('asha@test.com');
    expect(res.body.user.password).toBeUndefined();
  });

  it('rejects a duplicate email', async () => {
    const res = await api.post('/api/auth/register').send(credentials);
    expect(res.status).toBe(409);
    expect(res.body.success).toBe(false);
  });

  it('validates register input and returns field errors', async () => {
    const res = await api.post('/api/auth/register').send({ name: '', email: 'not-an-email', password: '123' });
    expect(res.status).toBe(400);
    expect(Object.keys(res.body.errors)).toEqual(expect.arrayContaining(['name', 'email', 'password']));
  });

  it('logs in with the correct password', async () => {
    const res = await api.post('/api/auth/login').send({ email: credentials.email, password: credentials.password });
    expect(res.status).toBe(200);
    expect(res.body.token).toBeDefined();
  });

  it('rejects a wrong password', async () => {
    const res = await api.post('/api/auth/login').send({ email: credentials.email, password: 'wrong-pass' });
    expect(res.status).toBe(401);
    expect(res.body.message).toBe('Invalid email or password');
  });

  it('blocks protected routes without a token', async () => {
    const res = await api.get('/api/products');
    expect(res.status).toBe(401);
  });

  it('blocks protected routes with a fake token', async () => {
    const res = await api.get('/api/auth/me').set('Authorization', 'Bearer fake.token.value');
    expect(res.status).toBe(401);
  });

  it('returns the current user with a valid token', async () => {
    const { auth, user } = await createUser('Ravi');
    const res = await api.get('/api/auth/me').set('Authorization', auth);
    expect(res.status).toBe(200);
    expect(res.body.user._id).toBe(user._id);
  });

  it('changes the password only when the current password is correct', async () => {
    const { auth } = await createUser();
    const wrong = await api.put('/api/auth/password').set('Authorization', auth).send({ currentPassword: 'nope', newPassword: 'newpass1' });
    expect(wrong.status).toBe(400);

    const ok = await api.put('/api/auth/password').set('Authorization', auth).send({ currentPassword: 'secret123', newPassword: 'newpass1' });
    expect(ok.status).toBe(200);
  });
});
