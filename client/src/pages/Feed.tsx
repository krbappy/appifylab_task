import { useEffect, useRef } from 'react';
import type { AxiosError } from 'axios';
import type { ApiErrorBody } from '@appify/shared';
import AppLayout from '../components/layout/AppLayout';
import CreatePost from '../components/feed/CreatePost';
import PostCard from '../components/feed/PostCard';
import { useFeed } from '../hooks/useFeed';

export default function Feed() {
  const {
    data,
    isLoading,
    isError,
    error,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch,
  } = useFeed();

  const sentinelRef = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const el = sentinelRef.current;
    if (!el || !hasNextPage) return undefined;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries[0].isIntersecting && !isFetchingNextPage) void fetchNextPage();
      },
      { rootMargin: '300px' },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [hasNextPage, isFetchingNextPage, fetchNextPage]);

  const posts = data?.pages.flatMap((p) => p.items) ?? [];
  const errorMessage = (error as AxiosError<ApiErrorBody>)?.response?.data?.error?.message;

  return (
    <AppLayout>
      <CreatePost />

      {isLoading && (
        <div className="_b_radious6 _center_pad _mar_b16" style={{ background: '#fff' }}>
          <span className="_spinner" /> <span className="_muted">Loading your feed…</span>
        </div>
      )}

      {isError && (
        <div className="_form_alert">
          {errorMessage || 'Could not load the feed.'}{' '}
          <button type="button" className="_link_btn" onClick={() => void refetch()}>
            Retry
          </button>
        </div>
      )}

      {!isLoading && !isError && posts.length === 0 && (
        <div className="_b_radious6 _center_pad _mar_b16" style={{ background: '#fff' }}>
          <p className="_muted">No posts yet — be the first to share something!</p>
        </div>
      )}

      {posts.map((post) => (
        <PostCard key={post.id} post={post} />
      ))}

      <div ref={sentinelRef} />
      {isFetchingNextPage && (
        <div className="_center_pad">
          <span className="_spinner" />
        </div>
      )}
    </AppLayout>
  );
}
