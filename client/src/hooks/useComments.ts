import { useInfiniteQuery } from '@tanstack/react-query';
import { commentsApi } from '../api/comments';

export const commentsKey = (postId: string) => ['comments', postId];
export const repliesKey = (commentId: string) => ['replies', commentId];

export function useComments(postId: string, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: commentsKey(postId),
    queryFn: ({ pageParam }) => commentsApi.list(postId, { cursor: pageParam, limit: 5 }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.pageInfo.nextCursor ?? undefined,
    enabled,
  });
}

export function useReplies(commentId: string, enabled: boolean) {
  return useInfiniteQuery({
    queryKey: repliesKey(commentId),
    queryFn: ({ pageParam }) => commentsApi.listReplies(commentId, { cursor: pageParam, limit: 5 }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.pageInfo.nextCursor ?? undefined,
    enabled,
  });
}
