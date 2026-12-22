import assert from 'node:assert/strict';
import { test } from 'node:test';
import { INITIAL_IPL_MATCHES } from '../../src/data/iplSeedData.ts';
import type { MatchRecord } from '../../src/types/padel';
import { addPoint, endEarly } from '../../src/utils/padelScoring.ts';
import { statCard } from '../../src/utils/statCard.ts';

const id = (a: string) => a;
const official = INITIAL_IPL_MATCHES[0];
const play = (n: number) => {
  let m = {
    ...official, id: 'live-1', status: 'LIVE', points: [], bestOf: 3,
    sets: [{ setNumber: 1, homeGames: 0, awayGames: 0 }],
    serviceOrder: ['HOME_LEFT', 'AWAY_LEFT', 'HOME_RIGHT', 'AWAY_RIGHT'], currentServerSlot: 'HOME_LEFT',
  } as MatchRecord;
  for (let i = 0; i < n; i++) {
    m = addPoint(m, { slot: 'HOME_LEFT', outcome: 'WINNER', shot: 'Smash', serveAttempt: 1, elapsed: i });
  }
  return m;
};

test('the card repeats what was recorded, and nothing else', () => {
  const card = statCard(official, id);
  assert.deepEqual(card.sets.map((s) => `${s.home}-${s.away}`), ['5-7', '7-5', '1-5']);
  const [points, winners, errors] = card.rows;
  assert.equal(Number(points.home) + Number(points.away), official.points.length);
  const by = (side: string, test: (o: string) => boolean) =>
    official.points.filter((p) => p.actingSide === side && test(p.outcome)).length;
  assert.equal(Number(winners.home), by('HOME', (o) => o === 'WINNER'));
  assert.equal(Number(errors.away), by('AWAY', (o) => o !== 'WINNER' && o !== 'FORCED_ERROR'));
  assert.equal([...card.players.home, ...card.players.away].filter((p) => p.mvp).length, 1);
  for (const r of card.rows) for (const b of [r.homeBar, r.awayBar]) assert.ok(b >= 0 && b <= 1, r.label);
  assert.match(card.fileName, /^ipl-[a-z0-9-]+-vs-[a-z0-9-]+\.png$/);
});

test('a running match is marked as such, and gets no MVP yet', () => {
  assert.equal(statCard(play(48), id).live, null);
  assert.equal(statCard(endEarly(play(30)), id).live, null);
  const live = statCard(play(30), id);
  assert.equal(live.live, 'Sedang berlangsung');
  assert.equal(live.sets.at(-1)?.wonBy, null);
  assert.ok([...live.players.home, ...live.players.away].every((p) => !p.mvp));
});
