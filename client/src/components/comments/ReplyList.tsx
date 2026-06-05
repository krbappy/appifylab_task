import { useReplies, repliesKey } from '../../hooks/useComments';
import CommentItem from './CommentItem';

interface Props {
  commentId: string;
  postId: string;
  canModerate?: boolean;
}

export default function ReplyList({ commentId, postId, canModerate = false }: Props) {
  const query = useReplies(commentId, true);
  const replies = query.data?.pages.flatMap((p) => p.items) ?? [];

  return (
    <div style={{ marginLeft: 24, marginTop: 8 }}>
      {query.isLoading && <div className="_muted">Loading replies…</div>}
      {replies.map((reply) => (
        <CommentItem
          key={reply.id}
          comment={reply}
          postId={postId}
          queryKey={repliesKey(commentId)}
          isReply
          canModerate={canModerate}
        />
      ))}
      {query.hasNextPage && (
        <button
          type="button"
          className="_link_btn"
          onClick={() => void query.fetchNextPage()}
          disabled={query.isFetchingNextPage}
        >
          {query.isFetchingNextPage ? 'Loading…' : 'View more replies'}
        </button>
      )}
    </div>
  );
}
