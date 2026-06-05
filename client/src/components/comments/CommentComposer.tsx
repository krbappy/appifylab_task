import { useState, type SyntheticEvent } from 'react';
import { useMutation, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import type { AxiosError } from 'axios';
import type { ApiErrorBody, CommentDTO, FeedItem, Paginated } from '@appify/shared';
import { commentsApi } from '../../api/comments';
import { commentsKey, repliesKey } from '../../hooks/useComments';
import { FEED_KEY } from '../../hooks/useFeed';
import { patchItemInInfinite } from '../../lib/cache';
import { useAuth } from '../../auth/AuthProvider';
import { avatarOf } from '../../lib/format';

interface Props {
  postId: string;
  parentId?: string | null;
  autoFocus?: boolean;
  onDone?: () => void;
}

export default function CommentComposer({ postId, parentId = null, autoFocus = false, onDone }: Props) {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const [text, setText] = useState('');

  const mutation = useMutation({
    mutationFn: () =>
      parentId ? commentsApi.createReply(parentId, text.trim()) : commentsApi.create(postId, text.trim()),
    onSuccess: (created) => {
      if (parentId) {
        void queryClient.invalidateQueries({ queryKey: repliesKey(parentId) });
        patchItemInInfinite<CommentDTO>(queryClient, commentsKey(postId), parentId, (c) => ({
          ...c,
          replyCount: (c.replyCount || 0) + 1,
        }));
        patchItemInInfinite<FeedItem>(queryClient, FEED_KEY, postId, (p) => ({
          ...p,
          activityCount: (p.activityCount || 0) + 1,
        }));
      } else {
        queryClient.setQueryData<InfiniteData<Paginated<CommentDTO>>>(commentsKey(postId), (data) => {
          if (!data?.pages?.length) return data;
          const pages = [...data.pages];
          pages[0] = { ...pages[0], items: [created, ...pages[0].items] };
          return { ...data, pages };
        });
        patchItemInInfinite<FeedItem>(queryClient, FEED_KEY, postId, (p) => ({
          ...p,
          commentCount: (p.commentCount || 0) + 1,
          activityCount: (p.activityCount || 0) + 1,
        }));
      }
      setText('');
      onDone?.();
    },
  });

  const onSubmit = (e: SyntheticEvent) => {
    e.preventDefault();
    if (text.trim() && !mutation.isPending) mutation.mutate();
  };

  const errorMessage = (mutation.error as AxiosError<ApiErrorBody> | null)?.response?.data?.error?.message;

  return (
    <div className={`_feed_inner_comment_box ${parentId ? '_reply_composer' : ''}`}>
      <form className="_feed_inner_comment_box_form" onSubmit={onSubmit}>
        <div className="_feed_inner_comment_box_content">
          <div className="_feed_inner_comment_box_content_image">
            <img src={avatarOf(user)} alt="" className="_comment_img" />
          </div>
          <div className="_feed_inner_comment_box_content_txt" style={{ flex: 1 }}>
            <textarea
              className="form-control _comment_textarea"
              placeholder={parentId ? 'Write a reply' : 'Write a comment'}
              value={text}
              onChange={(e) => setText(e.target.value)}
              // eslint-disable-next-line jsx-a11y/no-autofocus
              autoFocus={autoFocus}
              rows={1}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && !e.shiftKey) onSubmit(e);
              }}
              style={{ width: '100%' }}
            />
          </div>
        </div>
        <div className="_feed_inner_comment_box_icon">
          <button
            type="submit"
            className="_feed_inner_comment_box_icon_btn _link_btn"
            disabled={!text.trim() || mutation.isPending}
            aria-label="Send"
          >
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" fill="none" viewBox="0 0 14 13">
              <path fill="#377DFF" fillRule="evenodd" d="M6.37 7.879l2.438 3.955a.335.335 0 00.34.162c.068-.01.23-.05.289-.247l3.049-10.297a.348.348 0 00-.09-.35.341.341 0 00-.34-.088L1.75 4.03a.34.34 0 00-.247.289.343.343 0 00.16.347L5.666 7.17 9.2 3.597a.5.5 0 01.712.703L6.37 7.88z" clipRule="evenodd" />
            </svg>
          </button>
        </div>
      </form>
      {mutation.isError && <span className="_field_error">{errorMessage || 'Could not post.'}</span>}
    </div>
  );
}
