import type { CourtSlot } from '../types/padel';

/** Home is gold and away is ivory; the left player has a solid line, the right player a dashed one. */
export const slotLine = (slot: CourtSlot) => ({
  stroke: slot.startsWith('HOME') ? 'var(--color-gold)' : 'var(--color-ivory)',
  strokeDasharray: slot.endsWith('RIGHT') ? '5 4' : undefined,
});

/** Shows which line in a chart belongs to a player. */
export const SlotKey = ({ slot }: { slot: CourtSlot }) => (
  <svg viewBox="0 0 24 6" className="shrink-0 w-6 h-1.5" aria-hidden="true">
    <line x1="0" y1="3" x2="24" y2="3" strokeWidth="3" {...slotLine(slot)} />
  </svg>
);
