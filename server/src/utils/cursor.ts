import mongoose, { type Types, type FilterQuery } from 'mongoose';

export interface Cursor {
  createdAt: Date;
  id: Types.ObjectId;
}

interface Keyed {
  createdAt: Date | string;
  _id: Types.ObjectId | string;
}

export function encodeCursor(doc: Keyed | null | undefined): string | null {
  if (!doc) return null;
  const payload = JSON.stringify({ c: new Date(doc.createdAt).toISOString(), i: String(doc._id) });
  return Buffer.from(payload, 'utf8').toString('base64url');
}

export function decodeCursor(cursor?: string | null): Cursor | null {
  if (!cursor) return null;
  try {
    const { c, i } = JSON.parse(Buffer.from(cursor, 'base64url').toString('utf8')) as {
      c?: string;
      i?: string;
    };
    if (!c || !i || !mongoose.isValidObjectId(i)) return null;
    const createdAt = new Date(c);
    if (Number.isNaN(createdAt.getTime())) return null;
    return { createdAt, id: new mongoose.Types.ObjectId(i) };
  } catch {
    return null;
  }
}

export function keysetFilter(cursor: Cursor | null): FilterQuery<unknown> {
  if (!cursor) return {};
  return {
    $or: [
      { createdAt: { $lt: cursor.createdAt } },
      { createdAt: cursor.createdAt, _id: { $lt: cursor.id } },
    ],
  };
}

export function keysetFilterAsc(cursor: Cursor | null): FilterQuery<unknown> {
  if (!cursor) return {};
  return {
    $or: [
      { createdAt: { $gt: cursor.createdAt } },
      { createdAt: cursor.createdAt, _id: { $gt: cursor.id } },
    ],
  };
}
