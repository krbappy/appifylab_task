import { useState } from 'react';
import { useMutation, useQueryClient, type InfiniteData, type QueryKey } from '@tanstack/react-query';
import type { CommentDTO, Emoji, Paginated } from '@appify/shared';
import { commentsApi } from '../../api/comments';
import { useReactionToggle } from '../../hooks/useReactionToggle';
import { FEED_KEY } from '../../hooks/useFeed';
import { commentsKey } from '../../hooks/useComments';
import { patchItemInInfinite } from '../../lib/cache';
import { EMOJIS, EMOJI_MAP } from '../../lib/constants';
import { fullName, avatarOf, timeAgo } from '../../lib/format';
import ReactionPicker from '../feed/ReactionPicker';
import WhoReactedModal from '../common/WhoReactedModal';
import CommentComposer from './CommentComposer';
import ReplyList from './ReplyList';

function InlineReaction({ item, queryKey }: { item: CommentDTO; queryKey: QueryKey }) {
  const toggle = useReactionToggle(queryKey, 'comment');
  const [open, setOpen] = useState(false);
  const current = item.viewerReaction;
  const label = current ? EMOJI_MAP[current].label : 'Like';

  return (
    <span className="_reaction_wrap" onMouseEnter={() => setOpen(true)} onMouseLeave={() => setOpen(false)}>
      {open && (
        <ReactionPicker
          onPick={(emoji: Emoji) => {
            toggle.mutate({ id: item.id, action: 'set', emoji });
            setOpen(false);
          }}
        />
      )}
      <button
        type="button"
        className="_link_btn"
        style={{ fontWeight: current ? 600 : 400, color: current ? '#377DFF' : 'inherit' }}
        onClick={() =>
          current
            ? toggle.mutate({ id: item.id, action: 'remove' })
            : toggle.mutate({ id: item.id, action: 'set', emoji: 'like' })
        }
      >
        {label}
      </button>
    </span>
  );
}

interface Props {
  comment: CommentDTO;
  postId: string;
  queryKey: QueryKey;
  isReply?: boolean;
  canModerate?: boolean;
}

export default function CommentItem({ comment, postId, queryKey, isReply = false, canModerate = false }: Props) {
  const queryClient = useQueryClient();
  const [showReplyBox, setShowReplyBox] = useState(false);
  const [showReplies, setShowReplies] = useState(false);
  const [reactorsOpen, setReactorsOpen] = useState(false);

  const deleteMutation = useMutation({
    mutationFn: () => commentsApi.remove(comment.id),
    onSuccess: () => {
      queryClient.setQueryData<InfiniteData<Paginated<CommentDTO>>>(queryKey, (data) => {
        if (!data?.pages) return data;
        return {
          ...data,
          pages: data.pages.map((p) => ({ ...p, items: p.items.filter((i) => i.id !== comment.id) })),
        };
      });
      if (comment.parentId) {
        patchItemInInfinite<CommentDTO>(queryClient, commentsKey(postId), comment.parentId, (c) => ({
          ...c,
          replyCount: Math.max(0, (c.replyCount || 0) - 1),
        }));
      }
      void queryClient.invalidateQueries({ queryKey: FEED_KEY });
    },
  });

  const canDelete = comment.isOwner || canModerate;
  const total = comment.reactionCounts?.total ?? 0;
  const topGlyphs = EMOJIS.filter((e) => (comment.reactionCounts?.[e.key] ?? 0) > 0)
    .slice(0, 2)
    .map((e) => EMOJI_MAP[e.key].glyph);

  return (
    <div className="_comment_main">
      <div className="_comment_image">
        <span className="_comment_image_link">
          <img src={avatarOf(comment.author)} alt="" className="_comment_img1" />
        </span>
      </div>
      <div className="_comment_area">
        <div className="_comment_details">
          <div className="_comment_details_top">
            <div className="_comment_name">
              <h4 className="_comment_name_title">{fullName(comment.author)}</h4>
            </div>
          </div>
          <div className="_comment_status">
            <p className="_comment_status_text">
              <span style={{ whiteSpace: 'pre-wrap' }}>{comment.text}</span>
            </p>
          </div>

          {total > 0 && (
            <div
              className="_total_reactions"
              role="button"
              title="See who reacted"
              style={{ cursor: 'pointer' }}
              onClick={() => setReactorsOpen(true)}
            >
              <div className="_total_react">
                {topGlyphs.map((g, i) => (
                  <span key={i} style={{ fontSize: 14 }}>
                    {g}
                  </span>
                ))}
              </div>
              <span className="_total">{total}</span>
            </div>
          )}

          <div className="_comment_reply">
            <div className="_comment_reply_num">
              <ul className="_comment_reply_list">
                <li>
                  <InlineReaction item={comment} queryKey={queryKey} />.
                </li>
                {!isReply && (
                  <li>
                    <button type="button" className="_link_btn" onClick={() => setShowReplyBox((s) => !s)}>
                      Reply
                    </button>
                    .
                  </li>
                )}
                {canDelete && (
                  <li>
                    <button
                      type="button"
                      className="_link_btn"
                      onClick={() => deleteMutation.mutate()}
                      disabled={deleteMutation.isPending}
                    >
                      Delete
                    </button>
                    .
                  </li>
                )}
                <li>
                  <span className="_time_link">{timeAgo(comment.createdAt)}</span>
                </li>
              </ul>
            </div>
          </div>

          {!isReply && comment.replyCount > 0 && (
            <button
              type="button"
              className="_link_btn"
              style={{ marginTop: 6 }}
              onClick={() => setShowReplies((s) => !s)}
            >
              {showReplies
                ? 'Hide replies'
                : `View ${comment.replyCount} ${comment.replyCount === 1 ? 'reply' : 'replies'}`}
            </button>
          )}
        </div>

        {!isReply && showReplies && (
          <ReplyList commentId={comment.id} postId={postId} canModerate={canModerate} />
        )}

        {showReplyBox && !isReply && (
          <CommentComposer
            postId={postId}
            parentId={comment.id}
            autoFocus
            onDone={() => {
              setShowReplyBox(false);
              setShowReplies(true);
            }}
          />
        )}
      </div>

      {reactorsOpen && (
        <WhoReactedModal targetType="comment" targetId={comment.id} onClose={() => setReactorsOpen(false)} />
      )}
    </div>
  );
}
