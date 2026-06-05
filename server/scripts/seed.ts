import argon2 from 'argon2';
import type { Types } from 'mongoose';
import type { Emoji, Visibility } from '@appify/shared';
import { connectDB, disconnectDB } from '../src/config/db';
import User from '../src/models/User';
import Post from '../src/models/Post';
import Comment from '../src/models/Comment';
import Reaction from '../src/models/Reaction';
import RefreshToken from '../src/models/RefreshToken';
import { recomputeCounters } from '../src/services/recompute.service';

const PASSWORD = 'Password123';
const MIN = 60 * 1000;

const log = (...a: unknown[]) => console.log(...a);

interface SeedUser {
  firstName: string;
  lastName: string;
  email: string;
  avatarUrl: string;
}

const USERS: SeedUser[] = [
  { firstName: 'Karim', lastName: 'Saif', email: 'karim@demo.test', avatarUrl: '/assets/images/post_img.png' },
  { firstName: 'Radovan', lastName: 'SkillArena', email: 'radovan@demo.test', avatarUrl: '/assets/images/txt_img.png' },
  { firstName: 'Ryan', lastName: 'Roslansky', email: 'ryan@demo.test', avatarUrl: '/assets/images/card_ppl2.png' },
  { firstName: 'Dylan', lastName: 'Field', email: 'dylan@demo.test', avatarUrl: '/assets/images/profile.png' },
  { firstName: 'Sarah', lastName: 'Connor', email: 'sarah@demo.test', avatarUrl: '/assets/images/card_ppl3.png' },
];

interface SeedPost {
  a: number;
  text: string;
  image?: boolean;
  visibility: Visibility;
  agoMin: number;
}

const POSTS: SeedPost[] = [
  { a: 0, text: 'Kicking off a new healthy-tracking app this week. Excited!', image: true, visibility: 'public', agoMin: 6 * 24 * 60 },
  { a: 1, text: 'It is a long established fact that a reader will be distracted by the readable content of a page when looking at its layout.', visibility: 'public', agoMin: 5 * 24 * 60 },
  { a: 2, text: 'Private notes to self: ship the feed pagination before Friday.', visibility: 'private', agoMin: 4 * 24 * 60 },
  { a: 3, text: 'Design systems are just promises you make to your future self.', image: true, visibility: 'public', agoMin: 3 * 24 * 60 },
  { a: 4, text: 'My private mood board for the next launch 🤫', visibility: 'private', agoMin: 2 * 24 * 60 },
  { a: 1, text: 'Shipped a big refactor today. Keyset pagination all the way down.', visibility: 'public', agoMin: 28 * 60 },
  { a: 0, text: 'Anyone else think httpOnly cookies are underrated for SPA auth?', visibility: 'public', agoMin: 20 * 60 },
  { a: 2, text: 'Coffee, code, repeat. ☕', image: true, visibility: 'public', agoMin: 8 * 60 },
  { a: 3, text: 'Draft thread (private) — will publish once polished.', visibility: 'private', agoMin: 5 * 60 },
  { a: 4, text: 'Just joined Buddy Script. Hello everyone! 👋', visibility: 'public', agoMin: 90 },
  { a: 0, text: 'Healthy Tracking App is live for beta testers now.', image: true, visibility: 'public', agoMin: 12 },
];

const EMOJIS_POOL: Emoji[] = ['like', 'love', 'haha', 'wow', 'like', 'love'];

async function run(): Promise<void> {
  await connectDB();
  log('Clearing existing data…');
  await Promise.all([
    User.deleteMany({}),
    Post.deleteMany({}),
    Comment.deleteMany({}),
    Reaction.deleteMany({}),
    RefreshToken.deleteMany({}),
  ]);

  const passwordHash = await argon2.hash(PASSWORD, { type: argon2.argon2id });
  const users = await User.create(USERS.map((u) => ({ ...u, emailLower: u.email, passwordHash })));
  log(`Created ${users.length} users (password for all: "${PASSWORD}")`);

  const now = Date.now();
  const posts = [];
  for (const p of POSTS) {
    const doc = await Post.create({
      author: { userId: users[p.a]._id },
      text: p.text,
      image: p.image
        ? { publicId: null, url: '/assets/images/timeline_img.png', width: 1200, height: 800 }
        : null,
      visibility: p.visibility,
      shareCount: 20 + ((p.agoMin * 7) % 130),
    });
    await Post.collection.updateOne(
      { _id: doc._id },
      { $set: { createdAt: new Date(now - p.agoMin * MIN) } },
    );
    posts.push(doc);
  }
  log(`Created ${posts.length} posts (${POSTS.filter((p) => p.visibility === 'private').length} private)`);

  const publicPosts = posts.filter((_, i) => POSTS[i].visibility === 'public');
  const comments = [];
  const replies = [];
  for (let i = 0; i < Math.min(publicPosts.length, 5); i += 1) {
    const post = publicPosts[i];
    const c1 = await Comment.create({
      postId: post._id,
      parentId: null,
      author: { userId: users[(i + 1) % users.length]._id },
      text: 'This is great — exactly what I was looking for. 🙌',
    });
    const c2 = await Comment.create({
      postId: post._id,
      parentId: null,
      author: { userId: users[(i + 2) % users.length]._id },
      text: 'Following this. Curious how you handled the edge cases.',
    });
    comments.push(c1, c2);
    const r1 = await Comment.create({
      postId: post._id,
      parentId: c1._id,
      author: { userId: users[(i + 3) % users.length]._id },
      text: 'Agreed, the details really make the difference.',
    });
    replies.push(r1);
  }
  log(`Created ${comments.length} comments and ${replies.length} replies`);

  interface ReactionSeed {
    targetType: 'post' | 'comment';
    targetId: Types.ObjectId;
    userId: Types.ObjectId;
    emoji: Emoji;
  }
  const reactionDocs: ReactionSeed[] = [];
  posts.forEach((post, idx) => {
    const reactorCount = 1 + (idx % users.length);
    for (let u = 0; u < reactorCount; u += 1) {
      reactionDocs.push({
        targetType: 'post',
        targetId: post._id,
        userId: users[u]._id,
        emoji: EMOJIS_POOL[(idx + u) % EMOJIS_POOL.length],
      });
    }
  });
  [...comments, ...replies].forEach((c, idx) => {
    const reactorCount = 1 + (idx % 3);
    for (let u = 0; u < reactorCount; u += 1) {
      reactionDocs.push({
        targetType: 'comment',
        targetId: c._id,
        userId: users[u]._id,
        emoji: EMOJIS_POOL[(idx + u + 2) % EMOJIS_POOL.length],
      });
    }
  });
  await Reaction.insertMany(reactionDocs, { ordered: false });
  log(`Created ${reactionDocs.length} reactions`);

  const result = await recomputeCounters();
  log(`Recomputed counters on ${result.posts} posts, ${result.comments} comments`);

  log('\n✅ Seed complete. Log in with any of:');
  USERS.forEach((u) => log(`   ${u.email}  /  ${PASSWORD}`));
  log('\nTip: log in as karim@demo.test, then as another user in an incognito window');
  log("to see that Karim's private posts never appear in the other feed.\n");

  await disconnectDB();
}

run().catch((err) => {
  console.error(err);
  process.exit(1);
});
