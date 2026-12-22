import assert from 'node:assert/strict';
import { test } from 'node:test';
import { endEarly } from '../../src/utils/padelScoring.ts';
import { statCard } from '../../src/utils/statCard.ts';
import { finishedMatch, newMatch, point } from './sampleMatch.ts';

const id = (a: string) => a;
const finished = finishedMatch();
const play = (n: number) => {
  let m = newMatch();
  for (let i = 0; i < n; i++) m = point(m, 'HOME_LEFT', 'WINNER');
  return m;
};

test('the card repeats what was recorded, and nothing else', () => {
  const card = statCard(finished, id);
  assert.deepEqual(card.sets.map((s) => `${s.home}-${s.away}`), ['6-0', '0-6', '6-0']);
  const [points, winners, errors] = card.rows;
  assert.equal(Number(points.home) + Number(points.away), finished.points.length);
  const by = (side: string, test: (o: string) => boolean) =>
    finished.points.filter((p) => p.actingSide === side && test(p.outcome)).length;
  assert.equal(Number(winners.home), by('HOME', (o) => o === 'WINNER'));
  assert.equal(Number(errors.away), by('AWAY', (o) => o !== 'WINNER' && o !== 'FORCED_ERROR'));
  assert.equal([...card.players.home, ...card.players.away].filter((p) => p.mvp).length, 1);
  for (const r of card.rows) for (const b of [r.homeBar, r.awayBar]) assert.ok(b >= 0 && b <= 1, r.label);
  assert.match(card.fileName, /^midnightstats-[a-z0-9-]+-vs-[a-z0-9-]+\.png$/);
});

test('a running match is marked as such, and gets no MVP yet', () => {
  assert.equal(statCard(play(48), id).live, null);
  assert.equal(statCard(endEarly(play(30)), id).live, null);
  const live = statCard(play(30), id);
  assert.equal(live.live, 'Sedang berlangsung');
  assert.equal(live.sets.at(-1)?.wonBy, null);
  assert.ok([...live.players.home, ...live.players.away].every((p) => !p.mvp));
});
