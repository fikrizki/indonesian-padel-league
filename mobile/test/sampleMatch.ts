import type { CourtSlot, MatchRecord, PointOutcome, ShotType } from '../../src/types/padel';
import { addPoint } from '../../src/utils/padelScoring.ts';

const player = (slot: CourtSlot) => ({
  id: slot, name: `Pemain ${slot}`, shortName: slot, slot, side: slot.slice(0, 4), courtSideLabel: slot, color: '#214232',
});

/** A match with made-up players, before its first point. */
export const newMatch = () => ({
  id: 'live-1', competition: 'IPL', round: 'ROUND 1', matchLabel: 'TIE 1', category: 'IPL - Men', venue: 'Lapangan 1',
  officialScorer: 'Uji', status: 'LIVE', scoringRule: 'STAR_POINT', bestOf: 3,
  homeTeamId: 'aubry', awayTeamId: 'onic', homeTeamName: 'AUBRY PADEL INDONESIA', awayTeamName: 'ONIC PADEL',
  players: {
    HOME_LEFT: player('HOME_LEFT'), HOME_RIGHT: player('HOME_RIGHT'),
    AWAY_LEFT: player('AWAY_LEFT'), AWAY_RIGHT: player('AWAY_RIGHT'),
  },
  sets: [{ setNumber: 1, homeGames: 0, awayGames: 0 }], currentPointScore: { home: '0', away: '0' },
  serviceOrder: ['HOME_LEFT', 'AWAY_LEFT', 'HOME_RIGHT', 'AWAY_RIGHT'], currentServerSlot: 'HOME_LEFT', points: [],
}) as unknown as MatchRecord;

export const point = (m: MatchRecord, slot: CourtSlot, outcome: PointOutcome, shot: ShotType = 'Smash', error?: 'Net') =>
  addPoint(m, { slot, outcome, shot, error, serveAttempt: 1, elapsed: m.points.length * 20 });

/** Home takes sets one and three 6-0, away takes set two 6-0; the losers' errors are mixed in. */
export function finishedMatch(): MatchRecord {
  let m = newMatch();
  for (let i = 0; i < 72; i++) {
    const [won, lost] = i >= 24 && i < 48 ? (['AWAY', 'HOME'] as const) : (['HOME', 'AWAY'] as const);
    m = i % 4 === 3
      ? point(m, `${lost}_RIGHT`, 'UNFORCED_ERROR', 'Bandeja', 'Net')
      : point(m, i % 4 === 2 ? `${won}_RIGHT` : `${won}_LEFT`, 'WINNER');
  }
  return m;
}
