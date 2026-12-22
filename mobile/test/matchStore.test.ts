import { test } from 'node:test';
import assert from 'node:assert/strict';
import type { MatchRecord } from '../../src/types/padel';
import { createMatchStore, RemoteError, type MatchRemote } from '../../src/data/matchStore.ts';

const RETIRED = 'ab139ee9-da71-436d-8597-8f6bb97b278b';
const player = { name: 'P' };
const match = (id: string, venue = '') =>
  ({
    id, venue, homeTeamName: 'H', awayTeamName: 'A', points: [], sets: [{ setNumber: 1, homeGames: 0, awayGames: 0 }],
    players: { HOME_LEFT: player, HOME_RIGHT: player, AWAY_LEFT: player, AWAY_RIGHT: player },
  }) as unknown as MatchRecord;

function setup(saved: Record<string, string> = {}, limit = Infinity) {
  const disk = new Map(Object.entries(saved));
  const rows = new Map<string, { data: MatchRecord; at: string }>();
  const server = { rows, user: 'a@b.test' as string | null, fail: null as RemoteError | null, badId: '', onSave: () => {}, clock: 0, fetched: 0 };
  const check = () => { if (server.fail) throw server.fail; };
  const remote: MatchRemote = {
    user: () => server.user,
    versions: async () => { check(); return [...rows].map(([id, r]) => ({ id, updated_at: r.at })).reverse(); },
    fetch: async (ids) => { check(); server.fetched += ids.length; return ids.flatMap((id) => { const r = rows.get(id); return r ? [{ id, updated_at: r.at, data: r.data }] : []; }); },
    save: async (m) => {
      check();
      if (m.id === server.badId) throw new RemoteError('rejected', 'bad');
      server.onSave();
      const at = `t${++server.clock}`;
      rows.set(m.id, { data: m, at });
      return at;
    },
    remove: async (id) => { check(); rows.delete(id); },
  };
  const storage = {
    getItem: (k: string) => disk.get(k) ?? null,
    setItem: (k: string, v: string) => { if (v.length > limit) throw new Error('quota'); disk.set(k, v); },
  };
  const open = () => createMatchStore({ key: 'k', remote, storage });
  return { server, open, disk, put: (m: MatchRecord) => rows.set(m.id, { data: m, at: `t${++server.clock}` }) };
}
const settle = () => new Promise((r) => setTimeout(r, 5));
const ids = (s: { getState(): { matches: MatchRecord[] } }) => s.getState().matches.map((m) => m.id).sort();
const venue = (s: { getState(): { matches: MatchRecord[] } }, id: string) => s.getState().matches.find((m) => m.id === id)?.venue;

test('a saved match reaches the database and is no longer waiting', async () => {
  const { server, open } = setup();
  const s = open();
  s.save(match('a'));
  assert.equal(s.getState().dirty.size, 1);
  await settle();
  assert.ok(server.rows.has('a'));
  assert.equal(s.getState().dirty.size, 0);
  assert.equal(s.getState().status, 'synced');
});

test('offline changes survive a restart and go out later', async () => {
  const { server, open } = setup();
  server.fail = new RemoteError('offline', '');
  open().save(match('a', 'one'));
  await settle();
  const s = open();
  assert.equal(venue(s, 'a'), 'one');
  assert.equal(s.getState().dirty.size, 1);
  server.fail = null;
  await s.sync();
  assert.equal(server.rows.get('a')?.data.venue, 'one');
});

test('a point added while sending is sent as well', async () => {
  const { server, open } = setup();
  const s = open();
  let once = true;
  server.onSave = () => { if (once) { once = false; s.save(match('a', 'second')); } };
  s.save(match('a', 'first'));
  await settle();
  assert.equal(server.rows.get('a')?.data.venue, 'second');
  assert.equal(s.getState().dirty.size, 0);
});

test('downloads changes and removals, but never over unsent work', async () => {
  const { server, open, put } = setup();
  put(match('a', 'db')); put(match('b', 'db'));
  const s = open();
  await s.sync();
  assert.deepEqual(ids(s), ['a', 'b']);
  server.badId = 'a';
  s.save(match('a', 'mine'));
  put(match('a', 'newer')); put(match('b', 'newer'));
  await settle();
  await s.sync();
  assert.equal(venue(s, 'a'), 'mine');
  assert.equal(venue(s, 'b'), 'newer');
  server.rows.delete('b'); server.rows.delete('a');
  await s.sync();
  assert.deepEqual(ids(s), ['a']);
});

test('unchanged matches are not downloaded again, also after a restart', async () => {
  const { server, open, put } = setup();
  put(match('a'));
  await open().sync();
  const s = open();
  await s.sync(); await s.sync();
  assert.equal(server.fetched, 1);
});

test('recordings from before the database are kept and count as unsent', async () => {
  const { server, open } = setup({ k: JSON.stringify([match('old'), match(RETIRED)]) });
  server.user = null;
  const s = open();
  await s.sync();
  assert.deepEqual([...s.getState().dirty], ['old']);
  assert.equal(server.rows.size, 0);
  server.user = 'a@b.test';
  await s.sync();
  assert.deepEqual([...server.rows.keys()], ['old']);
});

test('signing out leaves nothing from the database behind, but keeps unsent work for the next sign-in', async () => {
  const { server, open, put } = setup();
  put(match('a'));
  server.badId = 'mine';
  const s = open();
  s.save(match('mine'));
  await settle();
  assert.deepEqual(ids(s), ['a', 'mine']);
  server.user = null;
  await s.sync();
  assert.deepEqual(ids(s), ['mine']);
  assert.equal(s.canEdit(), false);
  assert.deepEqual(ids(open()), ['mine']);
  server.user = 'a@b.test';
  server.badId = '';
  await s.sync();
  assert.equal(s.canEdit(), true);
  assert.deepEqual(ids(s), ['a', 'mine']);
  assert.ok(server.rows.has('mine'));
});

test('a guest asks the database for no matches', async () => {
  const { server, open, put } = setup();
  put(match('a'));
  server.user = null;
  const s = open();
  await s.sync();
  assert.equal(server.fetched, 0);
  assert.deepEqual(ids(s), []);
});

test('a delete made offline is carried out later and does not come back', async () => {
  const { server, open, put } = setup();
  put(match('a'));
  const s = open();
  await s.sync();
  server.fail = new RemoteError('offline', '');
  s.remove('a');
  await settle();
  server.fail = null;
  await open().sync();
  assert.equal(server.rows.size, 0);
});

test('one refused match does not hold up the others', async () => {
  const { server, open } = setup();
  server.badId = 'bad';
  const s = open();
  s.addMany([match('bad'), match('good')]);
  await settle();
  assert.ok(server.rows.has('good'));
  assert.equal(s.getState().status, 'rejected');
  assert.deepEqual([...s.getState().dirty], ['bad']);
});

test('full storage keeps unsent matches and drops copies of the database', async () => {
  const { server, open, put, disk } = setup({}, 1200);
  for (let i = 0; i < 10; i++) put(match(`db${i}`));
  server.badId = 'mine';
  const s = open();
  await s.sync();
  s.save(match('mine'));
  assert.equal(s.getState().saveFailed, false);
  assert.equal(s.getState().matches.length, 11);
  assert.deepEqual(JSON.parse(disk.get('k')!).map((m: MatchRecord) => m.id), ['mine']);
});

test('a finished match waits for Save, also after a restart', async () => {
  const { server, open } = setup();
  const s = open();
  s.save(match('a', 'playing'));
  await settle();
  s.save({ ...match('a', 'done'), undecided: true });
  await settle();
  assert.equal(server.rows.get('a')?.data.venue, 'playing');
  assert.equal(s.getState().waiting, 0);
  const later = open();
  await later.sync();
  assert.equal(venue(later, 'a'), 'done');
  assert.equal(server.rows.get('a')?.data.venue, 'playing');
  later.save(match('a', 'done'));
  await settle();
  assert.equal(server.rows.get('a')?.data.venue, 'done');
});

test('Discard also removes the points sent during play, even when offline at first', async () => {
  const { server, open } = setup();
  const s = open();
  s.save(match('a'));
  await settle();
  s.save({ ...match('a'), undecided: true });
  server.fail = new RemoteError('offline', '');
  s.remove('a');
  await settle();
  assert.ok(server.rows.has('a'));
  server.fail = null;
  await open().sync();
  assert.ok(!server.rows.has('a'));
  assert.deepEqual(ids(open()), []);
});

test('the sample match from earlier versions leaves this device and the database', async () => {
  const { server, open, put } = setup({
    k: JSON.stringify([match(RETIRED), match('a')]),
    k_sync: JSON.stringify({ dirty: [RETIRED], deleted: [], versions: { a: 't1' } }),
  });
  put(match('a')); put(match(RETIRED));
  server.user = null;
  const guest = open();
  await guest.sync();
  assert.deepEqual(ids(guest), []);
  assert.equal(guest.getState().dirty.size, 0);
  assert.ok(server.rows.has(RETIRED), 'a guest changes nothing in the database');
  server.user = 'a@b.test';
  const s = open();
  await s.sync(); await s.sync();
  assert.deepEqual(ids(s), ['a']);
  assert.deepEqual([...server.rows.keys()], ['a']);
  assert.equal(s.getState().status, 'synced');
});
