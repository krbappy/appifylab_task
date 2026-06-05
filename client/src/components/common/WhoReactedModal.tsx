import { useEffect } from 'react';
import { useInfiniteQuery } from '@tanstack/react-query';
import type { TargetType } from '@appify/shared';
import { reactionsApi } from '../../api/reactions';
import { EMOJI_MAP } from '../../lib/constants';
import { fullName, avatarOf } from '../../lib/format';

interface Props {
  targetType: TargetType;
  targetId: string;
  onClose: () => void;
}

export default function WhoReactedModal({ targetType, targetId, onClose }: Props) {
  const query = useInfiniteQuery({
    queryKey: ['reactors', targetType, targetId],
    queryFn: ({ pageParam }) => reactionsApi.whoReacted(targetType, targetId, { cursor: pageParam }),
    initialPageParam: null as string | null,
    getNextPageParam: (last) => last.pageInfo.nextCursor ?? undefined,
  });

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [onClose]);

  const items = query.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <div className="_modal_overlay" onClick={onClose}>
      <div
        className="_modal_card"
        role="dialog"
        aria-modal="true"
        aria-label="People who reacted"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="_modal_head">
          <h4>Reactions</h4>
          <button type="button" className="_modal_close" onClick={onClose} aria-label="Close">
            ×
          </button>
        </div>
        <div className="_modal_body">
          {query.isLoading && <div className="_center_pad _muted">Loading…</div>}
          {!query.isLoading && items.length === 0 && (
            <div className="_center_pad _muted">No reactions yet.</div>
          )}
          {items.map((r, i) => (
            <div className="_reactor_row" key={`${r.user.id}-${i}`}>
              <img src={avatarOf(r.user)} alt="" />
              <span className="_reactor_name">{fullName(r.user)}</span>
              <span className="_reactor_emoji">{EMOJI_MAP[r.emoji]?.glyph ?? '👍'}</span>
            </div>
          ))}
          {query.hasNextPage && (
            <div className="_center_pad">
              <button
                type="button"
                className="_link_btn"
                onClick={() => void query.fetchNextPage()}
                disabled={query.isFetchingNextPage}
              >
                {query.isFetchingNextPage ? 'Loading…' : 'Show more'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
