import type { ReactionCounts } from '@appify/shared';
import { EMOJIS, EMOJI_MAP } from '../../lib/constants';

interface Props {
  reactionCounts: ReactionCounts;
  activityCount: number;
  shareCount: number;
  onShowReactors: () => void;
  onToggleComments: () => void;
}

export default function ReactionSummary({
  reactionCounts,
  activityCount,
  shareCount,
  onShowReactors,
  onToggleComments,
}: Props) {
  const total = reactionCounts?.total ?? 0;
  const topGlyphs = EMOJIS.filter((e) => (reactionCounts?.[e.key] ?? 0) > 0)
    .sort((a, b) => (reactionCounts[b.key] ?? 0) - (reactionCounts[a.key] ?? 0))
    .slice(0, 3)
    .map((e) => EMOJI_MAP[e.key].glyph);

  return (
    <div className="_feed_inner_timeline_total_reacts _padd_r24 _padd_l24 _mar_b26">
      <div
        className="_feed_inner_timeline_total_reacts_image"
        style={{ cursor: total ? 'pointer' : 'default', display: 'flex', alignItems: 'center', gap: 4 }}
        onClick={total ? onShowReactors : undefined}
        role={total ? 'button' : undefined}
        title={total ? 'See who reacted' : undefined}
      >
        {topGlyphs.map((g, i) => (
          <span key={i} style={{ fontSize: 16 }}>
            {g}
          </span>
        ))}
        {total > 0 && (
          <p className="_feed_inner_timeline_total_reacts_para" style={{ margin: 0 }}>
            {total}
          </p>
        )}
      </div>
      <div className="_feed_inner_timeline_total_reacts_txt">
        <p className="_feed_inner_timeline_total_reacts_para1">
          <button type="button" className="_link_btn" onClick={onToggleComments}>
            <span>{activityCount ?? 0}</span> Comment
          </button>
        </p>
        <p className="_feed_inner_timeline_total_reacts_para2">
          <span>{shareCount ?? 0}</span> Share
        </p>
      </div>
    </div>
  );
}
