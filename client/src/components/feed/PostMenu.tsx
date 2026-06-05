import { useState, useRef, useEffect } from 'react';
import { useMutation, useQueryClient, type InfiniteData } from '@tanstack/react-query';
import type { FeedItem, Paginated, Visibility } from '@appify/shared';
import { postsApi } from '../../api/posts';
import { FEED_KEY } from '../../hooks/useFeed';
import { patchItemInInfinite } from '../../lib/cache';

export default function PostMenu({ post }: { post: FeedItem }) {
  const queryClient = useQueryClient();
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return undefined;
    const onClick = (e: MouseEvent) => {
      if (ref.current && !ref.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpen(false);
    };
    document.addEventListener('mousedown', onClick);
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('mousedown', onClick);
      document.removeEventListener('keydown', onKey);
    };
  }, [open]);

  const visibilityMutation = useMutation({
    mutationFn: (visibility: Visibility) => postsApi.setVisibility(post.id, visibility),
    onSuccess: (updated) =>
      patchItemInInfinite<FeedItem>(queryClient, FEED_KEY, post.id, (item) => ({
        ...item,
        visibility: updated.visibility,
      })),
  });

  const deleteMutation = useMutation({
    mutationFn: () => postsApi.remove(post.id),
    onSuccess: () =>
      queryClient.setQueryData<InfiniteData<Paginated<FeedItem>>>(FEED_KEY, (data) => {
        if (!data?.pages) return data;
        return {
          ...data,
          pages: data.pages.map((p) => ({ ...p, items: p.items.filter((i) => i.id !== post.id) })),
        };
      }),
  });

  return (
    <div className="_feed_inner_timeline_post_box_dropdown" ref={ref} style={{ position: 'relative' }}>
      <div className="_feed_timeline_post_dropdown">
        <button
          type="button"
          className="_feed_timeline_post_dropdown_link"
          onClick={() => setOpen((o) => !o)}
          aria-haspopup="true"
          aria-expanded={open}
          aria-label="Post options"
        >
          <svg xmlns="http://www.w3.org/2000/svg" width="4" height="17" fill="none" viewBox="0 0 4 17">
            <circle cx="2" cy="2" r="2" fill="#C4C4C4" />
            <circle cx="2" cy="8" r="2" fill="#C4C4C4" />
            <circle cx="2" cy="15" r="2" fill="#C4C4C4" />
          </svg>
        </button>
      </div>

      <div className={`_feed_timeline_dropdown ${open ? 'show' : ''}`}>
        <ul className="_feed_timeline_dropdown_list">
          {post.isOwner ? (
            <>
              <li className="_feed_timeline_dropdown_item">
                <button
                  type="button"
                  className="_feed_timeline_dropdown_link _link_btn"
                  onClick={() => {
                    visibilityMutation.mutate(post.visibility === 'public' ? 'private' : 'public');
                    setOpen(false);
                  }}
                >
                  {post.visibility === 'public' ? '🔒 Make Private' : '🌐 Make Public'}
                </button>
              </li>
              <li className="_feed_timeline_dropdown_item">
                <button
                  type="button"
                  className="_feed_timeline_dropdown_link _link_btn"
                  onClick={() => {
                    if (window.confirm('Delete this post?')) deleteMutation.mutate();
                    setOpen(false);
                  }}
                >
                  🗑️ Delete Post
                </button>
              </li>
            </>
          ) : (
            <li className="_feed_timeline_dropdown_item">
              <span className="_feed_timeline_dropdown_link">Save Post</span>
            </li>
          )}
        </ul>
      </div>
    </div>
  );
}
