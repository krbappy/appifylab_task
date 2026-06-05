import type { Emoji } from '@appify/shared';
import { EMOJIS } from '../../lib/constants';

export default function ReactionPicker({ onPick }: { onPick: (emoji: Emoji) => void }) {
  return (
    <div className="_reaction_picker" role="menu">
      {EMOJIS.map((e) => (
        <button key={e.key} type="button" title={e.label} aria-label={e.label} onClick={() => onPick(e.key)}>
          {e.glyph}
        </button>
      ))}
    </div>
  );
}
