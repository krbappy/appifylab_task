import { useState, type SyntheticEvent } from 'react';
import type { FeedItem } from '@appify/shared';
import { fullName, avatarOf, timeAgo } from '../../lib/format';
import { DEFAULT_AVATAR } from '../../lib/constants';
import PostMenu from './PostMenu';
import ReactionSummary from './ReactionSummary';
import ReactionBar from './ReactionBar';
import CommentThread from '../comments/CommentThread';
import WhoReactedModal from '../common/WhoReactedModal';

export default function PostCard({ post }: { post: FeedItem }) {
  const [showComments, setShowComments] = useState(false);
  const [reactorsOpen, setReactorsOpen] = useState(false);

  return (
    <div className="_feed_inner_timeline_post_area _b_radious6 _padd_b24 _padd_t24 _mar_b16">
      <div className="_feed_inner_timeline_content _padd_r24 _padd_l24">
        <div className="_feed_inner_timeline_post_top">
          <div className="_feed_inner_timeline_post_box">
            <div className="_feed_inner_timeline_post_box_image">
              <img
                src={avatarOf(post.author)}
                alt=""
                className="_post_img"
                onError={(e: SyntheticEvent<HTMLImageElement>) => {
                  e.currentTarget.src = DEFAULT_AVATAR;
                }}
              />
            </div>
            <div className="_feed_inner_timeline_post_box_txt">
              <h4 className="_feed_inner_timeline_post_box_title">{fullName(post.author)}</h4>
              <p className="_feed_inner_timeline_post_box_para">
                {timeAgo(post.createdAt)} ·{' '}
                <span>{post.visibility === 'private' ? '🔒 Private' : 'Public'}</span>
              </p>
            </div>
          </div>
          <PostMenu post={post} />
        </div>

        {post.text && (
          <h4 className="_feed_inner_timeline_post_title" style={{ whiteSpace: 'pre-wrap' }}>
            {post.text}
          </h4>
        )}

        {post.image && (
          <div className="_feed_inner_timeline_image _post_user_image">
            <img
              src={post.image.url}
              srcSet={post.image.thumbUrl ? `${post.image.thumbUrl} 400w, ${post.image.url} 700w` : undefined}
              sizes="(max-width: 600px) 100vw, 600px"
              width={post.image.width || undefined}
              height={post.image.height || undefined}
              loading="lazy"
              decoding="async"
              alt=""
              className="_time_img"
              style={{ width: '100%', height: 'auto' }}
              onError={(e: SyntheticEvent<HTMLImageElement>) => {
                e.currentTarget.style.display = 'none';
              }}
            />
          </div>
        )}
      </div>

      <ReactionSummary
        reactionCounts={post.reactionCounts}
        activityCount={post.activityCount}
        shareCount={post.shareCount}
        onShowReactors={() => setReactorsOpen(true)}
        onToggleComments={() => setShowComments((s) => !s)}
      />

      <ReactionBar post={post} onToggleComments={() => setShowComments((s) => !s)} />

      {showComments && <CommentThread post={post} />}

      {reactorsOpen && (
        <WhoReactedModal targetType="post" targetId={post.id} onClose={() => setReactorsOpen(false)} />
      )}
    </div>
  );
}
