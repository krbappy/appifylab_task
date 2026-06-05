import type { AxiosProgressEvent } from 'axios';
import type { FeedItem, Paginated, Visibility } from '@appify/shared';
import api from './client';

interface CreatePostArgs {
  text: string;
  visibility: Visibility;
  image: File | null;
}

export const postsApi = {
  feed: ({ cursor, limit = 10 }: { cursor?: string | null; limit?: number } = {}) =>
    api
      .get<Paginated<FeedItem>>('/posts/feed', { params: { cursor: cursor || undefined, limit } })
      .then((r) => r.data),

  create: (
    { text, visibility, image }: CreatePostArgs,
    onUploadProgress?: (e: AxiosProgressEvent) => void,
  ) => {
    const form = new FormData();
    form.append('text', text ?? '');
    form.append('visibility', visibility ?? 'public');
    if (image) form.append('image', image);
    return api
      .post<{ post: FeedItem }>('/posts', form, { onUploadProgress })
      .then((r) => r.data.post);
  },

  setVisibility: (id: string, visibility: Visibility) =>
    api.patch<{ post: FeedItem }>(`/posts/${id}/visibility`, { visibility }).then((r) => r.data.post),

  remove: (id: string) => api.delete<{ ok: boolean }>(`/posts/${id}`).then((r) => r.data),
};
