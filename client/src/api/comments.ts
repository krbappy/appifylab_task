import type { CommentDTO, Paginated } from '@appify/shared';
import api from './client';

interface PageArgs {
  cursor?: string | null;
  limit?: number;
}

export const commentsApi = {
  list: (postId: string, { cursor, limit = 10 }: PageArgs = {}) =>
    api
      .get<Paginated<CommentDTO>>(`/posts/${postId}/comments`, {
        params: { cursor: cursor || undefined, limit },
      })
      .then((r) => r.data),

  create: (postId: string, text: string) =>
    api.post<{ comment: CommentDTO }>(`/posts/${postId}/comments`, { text }).then((r) => r.data.comment),

  listReplies: (commentId: string, { cursor, limit = 10 }: PageArgs = {}) =>
    api
      .get<Paginated<CommentDTO>>(`/comments/${commentId}/replies`, {
        params: { cursor: cursor || undefined, limit },
      })
      .then((r) => r.data),

  createReply: (commentId: string, text: string) =>
    api.post<{ comment: CommentDTO }>(`/comments/${commentId}/replies`, { text }).then((r) => r.data.comment),

  remove: (commentId: string) => api.delete<{ ok: boolean }>(`/comments/${commentId}`).then((r) => r.data),
};
