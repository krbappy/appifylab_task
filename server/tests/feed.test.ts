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

async function createPosts(user: User, n: number): Promise<string[]> {
  const ids: string[] = [];
  for (let i = 0; i < n; i += 1) {
    // eslint-disable-next-line no-await-in-loop
    const res = await mutate(user.agent, 'post', '/api/v1/posts', user.csrf).send({
      text: `post ${i}`,
      visibility: 'public',
    });
    ids.push(res.body.post.id);
  }
  return ids;
}

describe('feed ordering & pagination', () => {
  it('returns newest first', async () => {
    const a = await registerUser(app);
    const ids = await createPosts(a, 4);

    const feed = await a.agent.get('/api/v1/posts/feed');
    const feedIds = feed.body.items.map((p: { id: string }) => p.id);
    expect(feedIds).toEqual([...ids].reverse());
  });

  it('paginates with a stable, non-overlapping cursor', async () => {
    const a = await registerUser(app);
    await createPosts(a, 5);

    const page1 = await a.agent.get('/api/v1/posts/feed?limit=2');
    expect(page1.body.items).toHaveLength(2);
    expect(page1.body.pageInfo.hasMore).toBe(true);

    const cursor = encodeURIComponent(page1.body.pageInfo.nextCursor);
    const page2 = await a.agent.get(`/api/v1/posts/feed?limit=2&cursor=${cursor}`);
    expect(page2.body.items).toHaveLength(2);

    const p1 = page1.body.items.map((p: { id: string }) => p.id);
    const p2 = page2.body.items.map((p: { id: string }) => p.id);
    expect(p1.some((id: string) => p2.includes(id))).toBe(false);
  });
});
