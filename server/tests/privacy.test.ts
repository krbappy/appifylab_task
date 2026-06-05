import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import type { Express } from 'express';
import { startTestServer, stopTestServer, clearDB, registerUser, mutate } from './helpers';

let app: Express;
beforeAll(async () => {
  app = await startTestServer();
});
afterAll(stopTestServer);
afterEach(clearDB);

describe('private post leakage', () => {
  it('hides a private post from every other-user read path', async () => {
    const a = await registerUser(app, { email: 'author@test.dev' });
    const b = await registerUser(app, { email: 'other@test.dev' });

    const created = await mutate(a.agent, 'post', '/api/v1/posts', a.csrf).send({
      text: 'top secret',
      visibility: 'private',
    });
    expect(created.status).toBe(201);
    const id = created.body.post.id;

    await mutate(a.agent, 'post', '/api/v1/posts', a.csrf).send({
      text: 'hello world',
      visibility: 'public',
    });

    const feed = await b.agent.get('/api/v1/posts/feed');
    expect(feed.status).toBe(200);
    const ids = feed.body.items.map((p: { id: string }) => p.id);
    expect(ids).not.toContain(id);
    expect(feed.body.items.some((p: { text: string }) => p.text === 'hello world')).toBe(true);

    expect((await b.agent.get(`/api/v1/posts/${id}`)).status).toBe(404);
    expect((await b.agent.get(`/api/v1/reactions/post/${id}`)).status).toBe(404);
    expect((await b.agent.get(`/api/v1/posts/${id}/comments`)).status).toBe(404);

    const react = await mutate(b.agent, 'put', `/api/v1/reactions/post/${id}`, b.csrf).send({ emoji: 'like' });
    expect(react.status).toBe(404);
    const comment = await mutate(b.agent, 'post', `/api/v1/posts/${id}/comments`, b.csrf).send({ text: 'sneaky' });
    expect(comment.status).toBe(404);

    const ownerView = await a.agent.get(`/api/v1/posts/${id}`);
    expect(ownerView.status).toBe(200);
    expect(ownerView.body.post.visibility).toBe('private');
  });
});
