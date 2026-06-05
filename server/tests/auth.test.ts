import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import request from 'supertest';
import type { Express } from 'express';
import { startTestServer, stopTestServer, clearDB, registerUser, mutate } from './helpers';

let app: Express;
beforeAll(async () => {
  app = await startTestServer();
});
afterAll(stopTestServer);
afterEach(clearDB);

describe('auth flow', () => {
  it('register sets httpOnly access + refresh cookies', async () => {
    const { res } = await registerUser(app);
    const setCookie = res.headers['set-cookie'] as unknown as string[];
    expect(res.status).toBe(201);
    expect(setCookie.join(';')).toMatch(/at=/);
    expect(setCookie.join(';')).toMatch(/rt=/);
    const at = setCookie.find((c) => c.startsWith('at='))!;
    const csrf = setCookie.find((c) => c.startsWith('csrf='))!;
    expect(at.toLowerCase()).toContain('httponly');
    expect(csrf.toLowerCase()).not.toContain('httponly');
  });

  it('rejects a second registration with the same email', async () => {
    const { user } = await registerUser(app, { email: 'dupe@test.dev' });
    expect(user.email).toBe('dupe@test.dev');
    const res = await request(app)
      .post('/api/v1/auth/register')
      .send({ firstName: 'A', lastName: 'B', email: 'dupe@test.dev', password: 'Password123' });
    expect(res.status).toBe(409);
  });

  it('GET /me returns the current user, then 401 after logout', async () => {
    const { agent, csrf, user } = await registerUser(app);

    const me = await agent.get('/api/v1/auth/me');
    expect(me.status).toBe(200);
    expect(me.body.user.email).toBe(user.email);

    const out = await mutate(agent, 'post', '/api/v1/auth/logout', csrf);
    expect(out.status).toBe(200);

    const after = await agent.get('/api/v1/auth/me');
    expect(after.status).toBe(401);
  });

  it('protected route is 401 without a session', async () => {
    const res = await request(app).get('/api/v1/posts/feed');
    expect(res.status).toBe(401);
    expect(res.body.error.code).toBe('unauthenticated');
  });

  it('login rejects a wrong password with a generic 401', async () => {
    const { user } = await registerUser(app, { email: 'login@test.dev' });
    const res = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: user.email, password: 'WrongPass123' });
    expect(res.status).toBe(401);
    expect(res.body.error.message).toBe('Invalid email or password');
  });

  it('blocks a mutation that is missing the CSRF token', async () => {
    const { agent } = await registerUser(app);
    const res = await agent.post('/api/v1/posts').send({ text: 'no csrf', visibility: 'public' });
    expect(res.status).toBe(403);
    expect(res.body.error.code).toBe('csrf_failed');
  });
});
