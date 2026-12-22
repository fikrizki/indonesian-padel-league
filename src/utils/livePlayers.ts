import type { CourtSlot, ErrorDirection, MatchRecord, ShotType } from '../types/padel.ts';
import { computePlayerMatchStats } from './analyticsEngine.ts';

export interface LivePlayer {
  slot: CourtSlot;
  name: string;
  color: string;
  winners: number;
  /** Unforced errors and faults; errors the opponents forced are counted apart. */
  errors: number;
  forced: number;
  diff: number;
  /** Ahead of the other three on winners minus errors. */
  leads: boolean;
  /** Patterns worth telling the player: only what happened at least twice. */
  bestShot: [ShotType, number] | null;
  errorShot: [ShotType, number] | null;
  errorWay: [ErrorDirection, number] | null;
}

const ORDER: CourtSlot[] = ['HOME_LEFT', 'HOME_RIGHT', 'AWAY_LEFT', 'AWAY_RIGHT'];

function mostOften<T extends string>(items: T[]): [T, number] | null {
  const counts = new Map<T, number>();
  for (const i of items) counts.set(i, (counts.get(i) ?? 0) + 1);
  const [top] = [...counts].sort((a, b) => b[1] - a[1]);
  return top && top[1] >= 2 ? top : null;
}

/** What each player has done so far, in the whole match or in one set. */
export function livePlayers(match: MatchRecord, setNumber?: number): LivePlayer[] {
  const points = setNumber ? match.points.filter((p) => p.setNumber === setNumber) : match.points;
  const stats = computePlayerMatchStats({ ...match, points });
  return ORDER.map((slot) => {
    const s = stats[slot];
    const own = points.filter((p) => p.actingSlot === slot);
    const errors = own.filter((p) => p.outcome === 'UNFORCED_ERROR' || p.outcome === 'RULE_FAULT');
    return {
      slot,
      name: s.name,
      color: s.color,
      winners: s.winners,
      errors: s.unforcedErrors,
      forced: s.forcedErrorsCommitted,
      diff: s.diff,
      leads: s.isMvp && s.diff > 0,
      bestShot: mostOften(own.filter((p) => p.outcome === 'WINNER').map((p) => p.shotType)),
      errorShot: mostOften(errors.map((p) => p.shotType).filter((x) => x !== 'Serve Fault / Technical')),
      errorWay: mostOften(errors.flatMap((p) => p.errorDirection ?? [])),
    };
  });
}

export const signed = (n: number) => (n > 0 ? `+${n}` : String(n).replace('-', '−'));
