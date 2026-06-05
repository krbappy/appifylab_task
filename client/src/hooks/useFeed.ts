import { useInfiniteQuery } from '@tanstack/react-query';
import { postsApi } from '../api/posts';

export const FEED_KEY = ['feed'];

export function useFeed() {
  return useInfiniteQuery({
    queryKey: FEED_KEY,
    queryFn: ({ pageParam }) => postsApi.feed({ cursor: pageParam, limit: 10 }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.pageInfo.nextCursor ?? undefined,
  });
}
