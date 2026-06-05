import type { InfiniteData, QueryClient, QueryKey } from '@tanstack/react-query';
import type { Emoji, Paginated, ReactionCounts } from '@appify/shared';

export interface Reactable {
  id: string;
  viewerReaction: Emoji | null;
  reactionCounts: ReactionCounts;
}

export function reduceReaction(
  viewerReaction: Emoji | null,
  counts: ReactionCounts,
  action: 'set' | 'remove',
  emoji?: Emoji,
): { viewerReaction: Emoji | null; reactionCounts: ReactionCounts } {
  const next: ReactionCounts = { ...counts };
  const dec = (k: Emoji) => {
    next[k] = Math.max(0, (next[k] || 0) - 1);
  };
  const inc = (k: Emoji) => {
    next[k] = (next[k] || 0) + 1;
  };

  let viewer = viewerReaction;
  if (action === 'remove') {
    if (viewerReaction) {
      dec(viewerReaction);
      next.total = Math.max(0, (next.total || 0) - 1);
    }
    viewer = null;
  } else if (emoji) {
    if (!viewerReaction) {
      inc(emoji);
      next.total = (next.total || 0) + 1;
    } else if (viewerReaction !== emoji) {
      dec(viewerReaction);
      inc(emoji);
    }
    viewer = emoji;
  }
  return { viewerReaction: viewer, reactionCounts: next };
}

export function patchItemInInfinite<T extends { id: string }>(
  queryClient: QueryClient,
  queryKey: QueryKey,
  id: string,
  patch: (item: T) => T,
): void {
  queryClient.setQueryData<InfiniteData<Paginated<T>>>(queryKey, (data) => {
    if (!data?.pages) return data;
    return {
      ...data,
      pages: data.pages.map((page) => ({
        ...page,
        items: page.items.map((item) => (item.id === id ? patch(item) : item)),
      })),
    };
  });
}
