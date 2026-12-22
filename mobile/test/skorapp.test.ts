import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { IPL_TEAMS } from '../../src/data/iplSeedData.ts';
import { buildLeague, type SkorAppFeed } from '../../src/data/skorapp.ts';

const feed = JSON.parse(
  readFileSync(new URL('../../src/data/skorappSnapshot.json', import.meta.url), 'utf8')
) as SkorAppFeed;
const league = buildLeague(IPL_TEAMS, feed);

test('every SkorApp match is shown once, as a result or as part of a fixture', () => {
  assert.equal(league.results.length, feed.matches.filter((m) => m.finished).length);
  const open = new Set(feed.matches.filter((m) => !m.finished).map((m) => `${m.game}-${m.round}`));
  assert.equal(league.fixtures.length, open.size);
  const all = [...league.results, ...league.fixtures].map((x) => x.id);
  assert.equal(new Set(all).size, all.length);
});

test('all clubs are recognised and the table is SkorApp’s own, for both divisions', () => {
  assert.equal(league.teams.length, IPL_TEAMS.length);
  for (const [division, key] of [['IPL - Men', 'officialMen'], ['IPL - Women', 'officialWomen']] as const) {
    const ranked = [...league.teams].sort((a, b) => a[key].rank - b[key].rank);
    feed.standings[division].forEach((row, i) => {
      const own = ranked[i][key];
      assert.equal(ranked[i].name.toUpperCase(), row.squad_name.trim().toUpperCase());
      assert.deepEqual(
        [own.rank, own.totalPlay, own.wins, own.losses, own.points],
        [i + 1, row.battle_total, row.battle_win, row.battle_lose, row.battle_points]
      );
    });
  }
});

test('the winner agrees with the sets, and the newest round comes first', () => {
  const rounds = league.results.map((r) => Number(r.round.replace('ROUND ', '')));
  assert.deepEqual(rounds, [...rounds].sort((a, b) => b - a));
  for (const m of feed.matches.filter((x) => x.finished)) {
    const r = league.results.find((x) => x.id === `skor-${m.id}`)!;
    const homeWon = m.sets.filter(([h, a]) => h > a).length;
    const awayWon = m.sets.filter(([h, a]) => a > h).length;
    if (homeWon !== awayWon) assert.equal(r.winnerSide, homeWon > awayWon ? 'HOME' : 'AWAY', r.id);
  }
});

test('a match finished on SkorApp moves from the fixtures to the results', () => {
  const next = structuredClone(feed);
  const i = next.matches.findIndex((m) => !m.finished);
  const { game, round, id } = next.matches[i];
  for (const m of next.matches) if (m.game === game && m.round === round) Object.assign(m, { finished: true, homeSets: 2, sets: [[6, 1], [6, 2]] });
  const after = buildLeague(IPL_TEAMS, next);
  assert.ok(!after.fixtures.some((f) => f.id === `up-${game}-${round}`));
  assert.equal(after.results.find((r) => r.id === `skor-${id}`)?.setsScoreLabel, '6–1, 6–2');
});

test('a new club, a new player and untidy names do not break anything', () => {
  const next = structuredClone(feed);
  Object.assign(next.matches[0], { home: 'New  Club', homePair: ['Budi\u200b  Baru', 'Ani'] });
  const after = buildLeague(IPL_TEAMS, next);
  const club = after.teams.find((c) => c.id === 'new-club')!;
  assert.equal(club.name, 'New Club');
  assert.equal(club.monogram, 'NC');
  assert.deepEqual(club.menRoster, ['Budi Baru', 'Ani']);
  assert.ok(!IPL_TEAMS.some((c) => c.id === 'new-club'));
});
