import assert from 'node:assert/strict';
import { test } from 'node:test';
import type { CourtSlot, MatchRecord } from '../../src/types/padel';
import { advice, livePlayers, verdict } from '../../src/utils/livePlayers.ts';
import { undoPoint } from '../../src/utils/padelScoring.ts';
import { finishedMatch, newMatch, point } from './sampleMatch.ts';

const finished = finishedMatch();
const id = (text: string) => text;
const start = newMatch();
const of = (m: MatchRecord, slot: CourtSlot, set?: number) => livePlayers(m, set).find((p) => p.slot === slot)!;

test('a finished match gives every player their own winners and errors', () => {
  assert.equal(finished.status, 'FINISHED');
  const got = livePlayers(finished).map((p) => [p.slot, p.diff, p.winners, p.errors, p.leads]);
  assert.deepEqual(got, [
    ['HOME_LEFT', 24, 24, 0, true],
    ['HOME_RIGHT', 6, 12, 6, false],
    ['AWAY_LEFT', 12, 12, 0, false],
    ['AWAY_RIGHT', -6, 6, 12, false],
  ]);
});

test('the balance and the advice are put into words', () => {
  const [best, , , worst] = livePlayers(finished);
  assert.equal(verdict(best, id, true), 'Terbaik di laga ini, 24 lebih banyak winner');
  assert.equal(verdict(best, id, false), 'Terbaik sejauh ini, 24 lebih banyak winner');
  assert.equal(verdict(worst, id, true), '6 lebih banyak error');
  assert.equal(verdict(livePlayers(start)[0], id, false), '');
  assert.deepEqual(advice(worst, id, id), ['Andalan: Smash 6×', 'Sering salah: Bandeja 12×, Net 12×']);
  assert.deepEqual(advice(livePlayers(start)[0], id, id), []);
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
  for (const slot of ['HOME_LEFT', 'HOME_RIGHT'] as const) {
    const sets = [1, 2, 3].map((n) => of(finished, slot, n).winners);
    assert.ok(sets.every((n) => n < of(finished, slot).winners));
    assert.equal(sets.reduce((a, b) => a + b), of(finished, slot).winners);
  }
});
