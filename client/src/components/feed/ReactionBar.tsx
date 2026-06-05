import { useState } from 'react';
import type { Emoji, FeedItem } from '@appify/shared';
import { useReactionToggle } from '../../hooks/useReactionToggle';
import { FEED_KEY } from '../../hooks/useFeed';
import { EMOJI_MAP } from '../../lib/constants';
import ReactionPicker from './ReactionPicker';

interface Props {
  post: FeedItem;
  onToggleComments: () => void;
}

export default function ReactionBar({ post, onToggleComments }: Props) {
  const toggle = useReactionToggle(FEED_KEY, 'post');
  const [pickerOpen, setPickerOpen] = useState(false);
  const current = post.viewerReaction;
  const reaction = current ? EMOJI_MAP[current] : null;

  const onMain = () => {
    if (current) toggle.mutate({ id: post.id, action: 'remove' });
    else toggle.mutate({ id: post.id, action: 'set', emoji: 'like' });
  };
  const onPick = (emoji: Emoji) => {
    toggle.mutate({ id: post.id, action: 'set', emoji });
    setPickerOpen(false);
  };

  return (
    <div className="_feed_inner_timeline_reaction">
      <div
        className="_reaction_wrap"
        onMouseEnter={() => setPickerOpen(true)}
        onMouseLeave={() => setPickerOpen(false)}
      >
        {pickerOpen && <ReactionPicker onPick={onPick} />}
        <button
          type="button"
          className={`_feed_inner_timeline_reaction_emoji _feed_reaction ${current ? '_feed_reaction_active' : ''}`}
          onClick={onMain}
          aria-pressed={!!current}
        >
          <span className="_feed_inner_timeline_reaction_link">
            <span>
              {reaction ? (
                <span className="_react_glyph">{reaction.glyph}</span>
              ) : (
                <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" style={{ marginRight: 6 }}>
                  <path d="M14 9V5a3 3 0 0 0-3-3l-4 9v11h11.28a2 2 0 0 0 2-1.7l1.38-9a2 2 0 0 0-2-2.3zM7 22H4a2 2 0 0 1-2-2v-7a2 2 0 0 1 2-2h3" />
                </svg>
              )}
              {reaction ? reaction.label : 'Like'}
            </span>
          </span>
        </button>
      </div>

      <button type="button" className="_feed_inner_timeline_reaction_comment _feed_reaction" onClick={onToggleComments}>
        <span className="_feed_inner_timeline_reaction_link">
          <span>
            <svg className="_reaction_svg" xmlns="http://www.w3.org/2000/svg" width="21" height="21" fill="none" viewBox="0 0 21 21">
              <path stroke="#000" d="M1 10.5c0-.464 0-.696.009-.893A9 9 0 019.607 1.01C9.804 1 10.036 1 10.5 1c.464 0 .696 0 .893.009a9 9 0 018.598 8.598c.009.197.009.429.009.893v6.046c0 1.36 0 2.041-.317 2.535a2 2 0 01-.602.602c-.494.317-1.174.317-2.535.317H10.5c-.464 0-.696 0-.893-.009a9 9 0 01-8.598-8.598C1 11.196 1 10.964 1 10.5z" />
              <path stroke="#000" strokeLinecap="round" strokeLinejoin="round" d="M6.938 9.313h7.125M10.5 14.063h3.563" />
            </svg>
            Comment
          </span>
        </span>
      </button>

      <button type="button" className="_feed_inner_timeline_reaction_share _feed_reaction" disabled title="Sharing is out of scope">
        <span className="_feed_inner_timeline_reaction_link">
          <span>
            <svg className="_reaction_svg" xmlns="http://www.w3.org/2000/svg" width="24" height="21" fill="none" viewBox="0 0 24 21">
              <path stroke="#000" strokeLinejoin="round" d="M23 10.5L12.917 1v5.429C3.267 6.429 1 13.258 1 20c2.785-3.52 5.248-5.429 11.917-5.429V20L23 10.5z" />
            </svg>
            Share
          </span>
        </span>
      </button>
    </div>
  );
}
