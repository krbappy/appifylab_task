import { describe, it, expect, beforeAll, afterAll, afterEach } from 'vitest';
import type { Express } from 'express';
import { startTestServer, stopTestServer, clearDB, registerUser, mutate } from './helpers';

let app: Express;
beforeAll(async () => {
  app = await startTestServer();
});
afterAll(stopTestServer);
afterEach(clearDB);

type User = Awaited<ReturnType<typeof registerUser>>;

async function makePublicPost(user: User): Promise<string> {
  const res = await mutate(user.agent, 'post', '/api/v1/posts', user.csrf).send({
    text: 'react to me',
    visibility: 'public',
  });
  return res.body.post.id;
}

describe('reactions', () => {
  it('sets, switches and removes without stacking', async () => {
    const a = await registerUser(app);
    const b = await registerUser(app);
    const postId = await makePublicPost(a);

    let res = await mutate(b.agent, 'put', `/api/v1/reactions/post/${postId}`, b.csrf).send({ emoji: 'like' });
    expect(res.status).toBe(200);
    expect(res.body.viewerReaction).toBe('like');
    expect(res.body.reactionCounts.like).toBe(1);
    expect(res.body.reactionCounts.total).toBe(1);

    res = await mutate(b.agent, 'put', `/api/v1/reactions/post/${postId}`, b.csrf).send({ emoji: 'like' });
    expect(res.body.reactionCounts.like).toBe(1);
    expect(res.body.reactionCounts.total).toBe(1);

    res = await mutate(b.agent, 'put', `/api/v1/reactions/post/${postId}`, b.csrf).send({ emoji: 'love' });
    expect(res.body.viewerReaction).toBe('love');
    expect(res.body.reactionCounts.like).toBe(0);
    expect(res.body.reactionCounts.love).toBe(1);
    expect(res.body.reactionCounts.total).toBe(1);

    res = await mutate(b.agent, 'delete', `/api/v1/reactions/post/${postId}`, b.csrf).send();
    expect(res.body.viewerReaction).toBe(null);
    expect(res.body.reactionCounts.total).toBe(0);
  });

  it('lists who reacted', async () => {
    const a = await registerUser(app);
    const b = await registerUser(app);
    const postId = await makePublicPost(a);

    await mutate(b.agent, 'put', `/api/v1/reactions/post/${postId}`, b.csrf).send({ emoji: 'haha' });

    const who = await a.agent.get(`/api/v1/reactions/post/${postId}`);
    expect(who.status).toBe(200);
    expect(who.body.items).toHaveLength(1);
    expect(who.body.items[0].emoji).toBe('haha');
    expect(who.body.items[0].user.id).toBe(b.user.id);
  });

  it('reflects the viewer reaction in the feed', async () => {
    const a = await registerUser(app);
    const postId = await makePublicPost(a);
    await mutate(a.agent, 'put', `/api/v1/reactions/post/${postId}`, a.csrf).send({ emoji: 'wow' });

    const feed = await a.agent.get('/api/v1/posts/feed');
    const post = feed.body.items.find((p: { id: string }) => p.id === postId);
    expect(post.viewerReaction).toBe('wow');
    expect(post.reactionCounts.wow).toBe(1);
  });
});
