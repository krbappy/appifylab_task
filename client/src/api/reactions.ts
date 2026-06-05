import type { Emoji, Paginated, ReactionResult, ReactorDTO, TargetType } from '@appify/shared';
import api from './client';

export const reactionsApi = {
  set: (targetType: TargetType, targetId: string, emoji: Emoji) =>
    api.put<ReactionResult>(`/reactions/${targetType}/${targetId}`, { emoji }).then((r) => r.data),

  remove: (targetType: TargetType, targetId: string) =>
    api.delete<ReactionResult>(`/reactions/${targetType}/${targetId}`).then((r) => r.data),

  whoReacted: (
    targetType: TargetType,
    targetId: string,
    { cursor, emoji }: { cursor?: string | null; emoji?: Emoji } = {},
  ) =>
    api
      .get<Paginated<ReactorDTO>>(`/reactions/${targetType}/${targetId}`, {
        params: { cursor: cursor || undefined, emoji: emoji || undefined },
      })
      .then((r) => r.data),
};
