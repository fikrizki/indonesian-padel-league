import type { CourtSlot, ErrorDirection, MatchRecord, ShotType } from '../types/padel.ts';
import { computePlayerMatchStats } from './analyticsEngine.ts';

export interface LivePlayer {
  slot: CourtSlot;
  name: string;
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

type T = (id: string, en: string) => string;

/** The balance in words, so nobody has to work out what a plus or minus stands for. */
export function verdict(p: LivePlayer, t: T, ended: boolean): string {
  if (p.leads) {
    return ended
      ? t(`Terbaik di laga ini, ${p.diff} lebih banyak winner`, `Best of the match, ${p.diff} more winners`)
      : t(`Terbaik sejauh ini, ${p.diff} lebih banyak winner`, `Best so far, ${p.diff} more winners`);
  }
  if (p.diff > 0) return t(`${p.diff} lebih banyak winner`, `${p.diff} more winners`);
  if (p.diff < 0) return t(`${-p.diff} lebih banyak error`, `${-p.diff} more errors`);
  return p.winners ? t('Seimbang', 'Even') : '';
}

/** What to tell the player: best shot, usual mistake, errors the opponents forced. */
export function advice(p: LivePlayer, t: T, errorName: (way: ErrorDirection) => string): string[] {
  const misses = [
    p.errorShot && `${p.errorShot[0]} ${p.errorShot[1]}×`,
    p.errorWay && `${errorName(p.errorWay[0])} ${p.errorWay[1]}×`,
  ].filter(Boolean).join(', ');
  return [
    p.bestShot && `${t('Andalan', 'Best shot')}: ${p.bestShot[0]} ${p.bestShot[1]}×`,
    misses && `${t('Sering salah', 'Often misses')}: ${misses}`,
    p.forced > 0 && `${t('Error dipaksa lawan', 'Forced by opponents')}: ${p.forced}`,
  ].filter((x): x is string => Boolean(x));
}

/** Longest bar on the board; every bar is drawn against it. */
export const longest = (players: LivePlayer[]) => Math.max(1, ...players.flatMap((p) => [p.winners, p.errors]));

export const signed = (n: number) => (n > 0 ? `+${n}` : String(n).replace('-', '−'));
