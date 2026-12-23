import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { CourtSlot, MatchRecord, TeamSide } from '../../src/types/padel';
import {
  addPoint, askServer, canSwapServer, gameScore, positionOf, replay, serverChoices, serverOf, serviceTurns, setServer,
  undoPoint, confirmResult, endEarly, reopen,
} from '../../src/utils/padelScoring.ts';

const H: TeamSide = 'HOME';
const A: TeamSide = 'AWAY';
const rep = (s: TeamSide, n: number) => Array<TeamSide>(n).fill(s);
const game = (s: TeamSide) => rep(s, 4);
const games = (...s: TeamSide[]) => s.flatMap(game);
const sixAll = () => games(H, A, H, A, H, A, H, A, H, A, H, A);

const match = (rule: MatchRecord['scoringRule'] = 'STAR_POINT') =>
  ({
    id: 'm', status: 'LIVE', scoringRule: rule, points: [],
    sets: [{ setNumber: 1, homeGames: 0, awayGames: 0 }],
    currentPointScore: { home: '0', away: '0' },
    currentServerSlot: 'HOME_LEFT', serviceOrder: ['HOME_LEFT', null, null, null],
  }) as unknown as MatchRecord;

const win = (m: MatchRecord, side: TeamSide) =>
  addPoint(m, {
    slot: `${side}_LEFT` as CourtSlot, outcome: 'WINNER', shot: 'Smash', serveAttempt: 1, elapsed: 0,
  });
const play = (m: MatchRecord, winners: TeamSide[]) => winners.reduce(win, m);

test('golden point: next point after 40-40 wins the game', () => {
  const deuce = [H, H, H, A, A, A];
  assert.equal(replay(deuce, 'GOLDEN_POINT').isDecider, true);
  assert.equal(replay([...deuce, A], 'GOLDEN_POINT').sets[0].awayGames, 1);
});

test('advantage: needs two clear points, forever', () => {
  const p = replay([H, H, H, A, A, A, H, A, H, A, H, A, H], 'ADVANTAGE');
  assert.equal(p.games, 0);
  assert.deepEqual(gameScore(p), { home: 'AD', away: '40' });
});

test('star point: two advantages, then the third deuce is sudden death', () => {
  const d1 = [H, H, H, A, A, A];
  assert.equal(replay(d1, 'STAR_POINT').isDecider, false);
  assert.equal(replay([...d1, H], 'STAR_POINT').games, 0);
  assert.equal(replay([...d1, H, A], 'STAR_POINT').isDecider, false);
  const d3 = [...d1, H, A, A, H];
  assert.equal(replay(d3, 'STAR_POINT').isDecider, true);
  assert.equal(replay([...d3, A], 'STAR_POINT').sets[0].awayGames, 1);
});

test('sets: 6-4 ends, 6-5 does not, 7-5 does', () => {
  assert.equal(replay(games(H, A, H, A, H, A, H, A, H, H), 'STAR_POINT').sets.length, 2);
  const p65 = games(H, A, H, A, H, A, H, A, H, A, H);
  assert.equal(replay(p65, 'STAR_POINT').sets.length, 1);
  assert.equal(replay([...p65, ...game(H)], 'STAR_POINT').sets.length, 2);
});

test('tie-break: first to seven, two clear, score kept', () => {
  const p = replay([...sixAll(), ...rep(H, 6), ...rep(A, 6), H], 'STAR_POINT');
  assert.equal(p.isTieBreak, true);
  assert.deepEqual(gameScore(p), { home: '7', away: '6' });
  const done = replay([...sixAll(), ...rep(H, 6), ...rep(A, 6), H, H], 'STAR_POINT');
  assert.deepEqual(done.sets[0], {
    setNumber: 1, homeGames: 7, awayGames: 6, tieBreakScore: { home: 8, away: 6 },
  });
});

test('match: two sets win it and later points are ignored', () => {
  const m = play(setServer(play(match(), game(H)), 'AWAY_LEFT'), games(...rep(H, 11)));
  assert.equal(m.status, 'FINISHED');
  assert.equal(m.sets.length, 2);
  assert.equal(win(m, A).points.length, m.points.length);
});

test('second pair must choose a server, then the four turns rotate', () => {
  let m = play(match(), game(H));
  assert.equal(serverOf(m), null);
  assert.equal(win(m, H), m);
  m = setServer(m, 'AWAY_RIGHT');
  const seen: Array<CourtSlot | null> = [];
  for (let i = 0; i < 4; i++) {
    seen.push(serverOf(m));
    m = play(m, game(i % 2 ? H : A));
  }
  assert.deepEqual(seen, ['AWAY_RIGHT', 'HOME_RIGHT', 'AWAY_LEFT', 'HOME_LEFT']);
});

test('tie-break serve goes 1-2-2-2 and the other pair opens the next set', () => {
  let m = setServer(play(match(), game(H)), 'AWAY_LEFT');
  m = play(m, sixAll().slice(4));
  const seen: Array<CourtSlot | null> = [];
  for (let i = 0; i < 7; i++) {
    seen.push(serverOf(m));
    m = win(m, H);
  }
  assert.deepEqual(seen, [
    'HOME_LEFT', 'AWAY_LEFT', 'AWAY_LEFT', 'HOME_RIGHT', 'HOME_RIGHT', 'AWAY_RIGHT', 'AWAY_RIGHT',
  ]);
  assert.equal(serverOf(m), 'AWAY_LEFT');
});

test('change of ends: odd games, and every six tie-break points', () => {
  assert.equal(replay(games(H), 'STAR_POINT').endChanges, 1);
  assert.equal(replay(games(H, H), 'STAR_POINT').endChanges, 1);
  const base = replay(sixAll(), 'STAR_POINT').endChanges;
  assert.equal(base, 6);
  assert.equal(replay([...sixAll(), H, A, H, A, H, A], 'STAR_POINT').endChanges, base + 1);
});

test('break point and decider flags', () => {
  let m = play(match(), rep(A, 3));
  m = win(m, H);
  assert.equal(m.points[3].isBreakPoint, true);
  assert.equal(m.points[2].isBreakPoint, false);
  let g = play(match('GOLDEN_POINT'), [H, H, H, A, A, A, A]);
  assert.equal(g.points[6].isGoldenPoint, true);
  assert.equal(g.points[6].isBreakPoint, true);
  assert.equal(g.points[6].isGameWinningPoint, true);
});

test('undo returns to the previous state across a game, a set and a server swap', () => {
  let m = setServer(play(match(), game(H)), 'AWAY_LEFT');
  m = play(m, games(...rep(H, 4)));
  m = play(m, rep(H, 3));
  const beforeSet = m;
  m = win(m, H);
  assert.equal(m.sets.length, 2);
  assert.equal(canSwapServer(positionOf(m)), true);
  const swapped = setServer(m, 'HOME_RIGHT');
  assert.equal(serverOf(swapped), 'HOME_RIGHT');
  assert.deepEqual(undoPoint(m), beforeSet);
  assert.equal(serverOf(undoPoint(win(swapped, H))), 'HOME_RIGHT');
  assert.equal(serverOf(undoPoint(swapped)), beforeSet.points.at(-1)!.serverSlot);
});

test('best of five: three sets win it', () => {
  const two = games(...rep(H, 12));
  assert.equal(replay(two, 'STAR_POINT').finished, true);
  const five = replay(two, 'STAR_POINT', 5);
  assert.equal(five.finished, false);
  assert.equal(five.sets.length, 3);
  assert.equal(replay([...two, ...games(...rep(H, 6))], 'STAR_POINT', 5).finished, true);
});

test('asking for the server again mid-game keeps the score and rebuilds the rotation', () => {
  let m = setServer(play(match(), game(H)), 'AWAY_LEFT');
  m = play(m, [H, A, H]);
  const asked = askServer(m);
  assert.equal(serverOf(asked), null);
  assert.deepEqual(asked.currentPointScore, m.currentPointScore);
  assert.equal(serverChoices(asked).length, 4);
  let fixed = setServer(asked, 'AWAY_RIGHT');
  assert.equal(serverOf(fixed), 'AWAY_RIGHT');
  fixed = play(fixed, [H, H]);
  assert.equal(serverOf(fixed), null);
  assert.deepEqual(serverChoices(fixed), ['HOME_LEFT', 'HOME_RIGHT']);
});

test('optional details are stored only when given, and never replace scored facts', () => {
  const plain = win(match(), H).points[0];
  assert.equal('rallyLength' in plain || 'coords' in plain || 'tacticalZone' in plain, false);
  const m = addPoint(match(), {
    slot: 'HOME_LEFT', outcome: 'WINNER', shot: 'Smash', serveAttempt: 1, elapsed: 5,
    details: { rallyLength: 9, letCount: 1 },
  });
  assert.equal(m.points[0].rallyLength, 9);
  assert.equal(m.points[0].pointWinnerSide, 'HOME');
});

const allServe = (): MatchRecord => ({ ...match(), serviceOrder: ['HOME_LEFT', 'AWAY_LEFT', 'HOME_RIGHT', 'AWAY_RIGHT'] });

test('the service rotation names all four servers once both pairs have chosen', () => {
  const started = match();
  assert.deepEqual(serviceTurns(started), ['HOME_LEFT', null, 'HOME_RIGHT', null]);
  const chosen = setServer(play(started, game(H)), 'AWAY_RIGHT');
  const turns = serviceTurns(chosen);
  assert.deepEqual(turns, ['HOME_LEFT', 'AWAY_RIGHT', 'HOME_RIGHT', 'AWAY_LEFT']);
  const served = play(chosen, games(H, H, H)).points.map((p) => p.serverSlot);
  assert.deepEqual([...new Set(served)], turns);
});

test('a decided match waits for save or discard, and taking back the last point reopens it', () => {
  const done = play(allServe(), rep(H, 48));
  assert.equal(done.status, 'FINISHED');
  assert.equal(done.undecided, true);
  const back = reopen(done);
  assert.equal(back.status, 'LIVE');
  assert.equal(back.points.length, 47);
  assert.ok(!('undecided' in back));
  const saved = confirmResult(done);
  assert.equal(saved.status, 'FINISHED');
  assert.ok(!('undecided' in saved));
});

test('a match ended early can go on without losing a point', () => {
  const early = endEarly(play(allServe(), rep(H, 5)));
  assert.deepEqual([early.status, early.undecided], ['FINISHED', true]);
  const back = reopen(early);
  assert.equal(back.status, 'LIVE');
  assert.equal(back.points.length, 5);
  assert.equal(back.currentPointScore.home, '15');
});
