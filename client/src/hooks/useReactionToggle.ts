import { useMutation, useQueryClient, type QueryKey } from '@tanstack/react-query';
import type { Emoji, TargetType } from '@appify/shared';
import { reactionsApi } from '../api/reactions';
import { reduceReaction, patchItemInInfinite, type Reactable } from '../lib/cache';

interface ToggleVars {
  id: string;
  action: 'set' | 'remove';
  emoji?: Emoji;
}

export function useReactionToggle(queryKey: QueryKey, targetType: TargetType) {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: ({ id, action, emoji }: ToggleVars) =>
      action === 'remove'
        ? reactionsApi.remove(targetType, id)
        : reactionsApi.set(targetType, id, emoji as Emoji),

    onMutate: async ({ id, action, emoji }: ToggleVars) => {
      await queryClient.cancelQueries({ queryKey });
      const previous = queryClient.getQueryData(queryKey);
      patchItemInInfinite<Reactable>(queryClient, queryKey, id, (item) => ({
        ...item,
        ...reduceReaction(item.viewerReaction, item.reactionCounts, action, emoji),
      }));
      return { previous };
    },

    onError: (_err, _vars, ctx) => {
      if (ctx?.previous) queryClient.setQueryData(queryKey, ctx.previous);
    },

    onSuccess: (data) => {
      patchItemInInfinite<Reactable>(queryClient, queryKey, data.target.id, (item) => ({
        ...item,
        viewerReaction: data.viewerReaction,
        reactionCounts: data.reactionCounts,
      }));
    },
  });
}
