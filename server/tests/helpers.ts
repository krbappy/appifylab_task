import { MongoMemoryServer } from 'mongodb-memory-server';
import mongoose from 'mongoose';
import request from 'supertest';
import type { Express } from 'express';
import { createApp } from '../src/app';
import { connectDB, disconnectDB } from '../src/config/db';

type Agent = ReturnType<typeof request.agent>;
type Method = 'post' | 'put' | 'patch' | 'delete';

let mongod: MongoMemoryServer | undefined;

export async function startTestServer(): Promise<Express> {
  mongod = await MongoMemoryServer.create();
  await connectDB(mongod.getUri());
  await Promise.all(mongoose.modelNames().map((n) => mongoose.model(n).init()));
  return createApp();
}

export async function stopTestServer(): Promise<void> {
  await disconnectDB();
  if (mongod) await mongod.stop();
}

export async function clearDB(): Promise<void> {
  const { collections } = mongoose.connection;
  await Promise.all(Object.values(collections).map((c) => c.deleteMany({})));
}

export function cookieValue(setCookie: string[] | undefined, name: string): string | null {
  for (const c of setCookie || []) {
    const [pair] = c.split(';');
    const idx = pair.indexOf('=');
    if (pair.slice(0, idx) === name) return decodeURIComponent(pair.slice(idx + 1));
  }
  return null;
}

let counter = 0;

export async function registerUser(app: Express, overrides: Record<string, unknown> = {}) {
  counter += 1;
  const agent = request.agent(app);
  const body = {
    firstName: 'Test',
    lastName: `User${counter}`,
    email: `user${counter}.${Date.now()}@test.dev`,
    password: 'Password123',
    ...overrides,
  };
  const res = await agent.post('/api/v1/auth/register').send(body);
  const csrf = cookieValue(res.headers['set-cookie'] as unknown as string[], 'csrf');
  return { agent, csrf: csrf as string, user: res.body.user, res };
}

export function mutate(agent: Agent, method: Method, url: string, csrf: string) {
  return agent[method](url).set('x-csrf-token', csrf);
}
