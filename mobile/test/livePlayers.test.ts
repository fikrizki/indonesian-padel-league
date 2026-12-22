import assert from 'node:assert/strict';
import { test } from 'node:test';
import { INITIAL_IPL_MATCHES } from '../../src/data/iplSeedData.ts';
import type { CourtSlot, MatchRecord, PointOutcome, ShotType } from '../../src/types/padel';
import { livePlayers } from '../../src/utils/livePlayers.ts';
import { addPoint, undoPoint } from '../../src/utils/padelScoring.ts';

const official = INITIAL_IPL_MATCHES[0];
const start = {
  ...official, id: 'live-1', status: 'LIVE', points: [], bestOf: 3,
  sets: [{ setNumber: 1, homeGames: 0, awayGames: 0 }],
  serviceOrder: ['HOME_LEFT', 'AWAY_LEFT', 'HOME_RIGHT', 'AWAY_RIGHT'], currentServerSlot: 'HOME_LEFT',
} as MatchRecord;
const point = (m: MatchRecord, slot: CourtSlot, outcome: PointOutcome, shot: ShotType = 'Smash', error?: 'Net') =>
  addPoint(m, { slot, outcome, shot, error, serveAttempt: 1, elapsed: 0 });
const of = (m: MatchRecord, slot: CourtSlot, set?: number) => livePlayers(m, set).find((p) => p.slot === slot)!;

test('a finished match gives the numbers from the official player cards', () => {
  const got = livePlayers(official).map((p) => [p.slot, p.diff, p.winners, p.errors, p.leads]);
  assert.deepEqual(got, [
    ['HOME_LEFT', 0, 27, 27, false],
    ['HOME_RIGHT', -10, 16, 26, false],
    ['AWAY_LEFT', 6, 28, 22, true],
    ['AWAY_RIGHT', 5, 24, 19, false],
  ]);
});

test('every point and every undo moves the numbers at once', () => {
  assert.ok(livePlayers(start).every((p) => !p.winners && !p.errors && !p.leads && !p.bestShot));
  const one = point(start, 'HOME_LEFT', 'WINNER');
  assert.equal(of(one, 'HOME_LEFT').winners, 1);
  assert.equal(of(one, 'HOME_LEFT').bestShot, null, 'one winner is not a pattern');
  const two = point(point(one, 'HOME_LEFT', 'UNFORCED_ERROR', 'Smash', 'Net'), 'HOME_LEFT', 'UNFORCED_ERROR', 'Smash', 'Net');
  assert.equal(of(two, 'HOME_LEFT').diff, -1);
  assert.deepEqual(of(two, 'HOME_LEFT').errorShot, ['Smash', 2]);
  assert.deepEqual(of(two, 'HOME_LEFT').errorWay, ['Net', 2]);
  assert.equal(of(undoPoint(two), 'HOME_LEFT').errors, 1);
  const forced = of(point(start, 'AWAY_LEFT', 'FORCED_ERROR', 'Smash', 'Net'), 'AWAY_LEFT');
  assert.deepEqual([forced.errors, forced.forced, forced.diff], [0, 1, 0]);
});

test('counting one set leaves the other sets out, and the sets add up', () => {
  for (const slot of ['HOME_LEFT', 'AWAY_RIGHT'] as const) {
    const sets = [1, 2, 3].map((n) => of(official, slot, n).winners);
    assert.ok(sets.every((n) => n < of(official, slot).winners));
    assert.equal(sets.reduce((a, b) => a + b), of(official, slot).winners);
  }
});
