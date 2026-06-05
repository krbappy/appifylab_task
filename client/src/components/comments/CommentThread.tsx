import type { FeedItem } from '@appify/shared';
import { useComments, commentsKey } from '../../hooks/useComments';
import CommentComposer from './CommentComposer';
import CommentItem from './CommentItem';

export default function CommentThread({ post }: { post: FeedItem }) {
  const query = useComments(post.id, true);
  const comments = query.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <div className="_feed_inner_timeline_cooment_area" style={{ paddingLeft: 24, paddingRight: 24 }}>
      <CommentComposer postId={post.id} />

      {query.isLoading && <div className="_muted _center_pad">Loading comments…</div>}
      {!query.isLoading && comments.length === 0 && (
        <div className="_muted _center_pad">Be the first to comment.</div>
      )}

      <div className="_timline_comment_main">
        {comments.map((comment) => (
          <CommentItem
            key={comment.id}
            comment={comment}
            postId={post.id}
            queryKey={commentsKey(post.id)}
            canModerate={post.isOwner}
          />
        ))}

        {query.hasNextPage && (
          <div className="_previous_comment">
            <button
              type="button"
              className="_previous_comment_txt"
              onClick={() => void query.fetchNextPage()}
              disabled={query.isFetchingNextPage}
            >
              {query.isFetchingNextPage ? 'Loading…' : 'View previous comments'}
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
