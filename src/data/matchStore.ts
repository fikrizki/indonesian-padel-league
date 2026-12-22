/**
 * Matches live in local storage first, so scoring never waits for a signal, and are copied to the
 * database when it can be reached. A match is either "dirty" (has changes the database lacks) or a
 * copy of the database row; copies are refreshed and dirty ones are never overwritten.
 */
import type { MatchRecord } from '../types/padel';

export interface MatchRow {
  id: string;
  updated_at: string;
}

export interface MatchRemote {
  /** Newest match first. */
  versions(): Promise<MatchRow[]>;
  fetch(ids: string[]): Promise<Array<MatchRow & { data: unknown }>>;
  /** Returns the new updated_at. */
  save(match: MatchRecord): Promise<string>;
  remove(id: string): Promise<void>;
  /** The signed-in account that may read and write matches, or null. */
  user(): string | null;
}

/** off: no database set up. denied: signed out by the server, or the account may not write. */
export type SyncStatus = 'off' | 'idle' | 'syncing' | 'synced' | 'offline' | 'denied' | 'rejected';

export class RemoteError extends Error {
  readonly kind: 'offline' | 'denied' | 'rejected';
  constructor(kind: RemoteError['kind'], message: string) {
    super(message);
    this.kind = kind;
  }
}

export interface MatchState {
  matches: MatchRecord[];
  /** Ids with changes that are only on this device. */
  dirty: ReadonlySet<string>;
  /** How many of those are ready to be sent; an undecided match is held back. */
  waiting: number;
  saveFailed: boolean;
  status: SyncStatus;
}

const SLOTS = ['HOME_LEFT', 'HOME_RIGHT', 'AWAY_LEFT', 'AWAY_RIGHT'] as const;

/** A sample match that shipped with earlier versions, dropped wherever a copy of it turns up. */
const RETIRED = new Set(['ab139ee9-da71-436d-8597-8f6bb97b278b']);

/** Whether this is a complete match that the apps may show. */
export function isMatchRecord(x: unknown): x is MatchRecord {
  const m = x as MatchRecord | null;
  return Boolean(
    m && typeof m === 'object' && typeof m.id === 'string' && m.id && !RETIRED.has(m.id) &&
      typeof m.homeTeamName === 'string' && typeof m.awayTeamName === 'string' &&
      Array.isArray(m.points) && Array.isArray(m.sets) && m.sets.length > 0 &&
      m.points.every((p) => p && p.actingSlot && p.pointWinnerSide && p.outcome) &&
      m.players && SLOTS.every((s) => typeof m.players[s]?.name === 'string')
  );
}

interface SyncMeta {
  dirty: string[];
  deleted: string[];
  versions: Record<string, string>;
}

const POLL_MS = 10_000;

export function createMatchStore({
  key, remote, storage,
}: {
  key: string;
  remote: MatchRemote | null;
  storage: Pick<Storage, 'getItem' | 'setItem'>;
}) {
  const metaKey = `${key}_sync`;
  const listeners = new Set<() => void>();
  let dirty = new Set<string>();
  let deleted = new Set<string>();
  let versions: Record<string, string> = {};
  let state: MatchState = {
    matches: [], dirty, waiting: 0, saveFailed: false, status: remote ? 'idle' : 'off',
  };
  let running = false;
  let again = false;

  const read = (k: string): unknown => {
    try {
      return JSON.parse(storage.getItem(k) ?? 'null');
    } catch {
      return null;
    }
  };

  const load = (): MatchRecord[] => {
    const raw = read(key);
    const saved = Array.isArray(raw) ? raw.filter(isMatchRecord) : [];
    const meta = read(metaKey) as SyncMeta | null;
    // Recordings from before the database existed have never been sent.
    dirty = new Set((meta?.dirty ?? saved.map((m) => m.id)).filter((id) => !RETIRED.has(id)));
    deleted = new Set(meta?.deleted ?? []);
    versions = { ...meta?.versions };
    return saved;
  };

  /** Waits for the scorer to choose between saving and discarding. */
  const held = (id: string) => Boolean(state.matches.find((m) => m.id === id)?.undecided);
  const sendable = () => [...dirty].filter((id) => !held(id));

  const set = (next: Partial<MatchState>) => {
    state = { ...state, ...next, dirty: new Set(dirty) };
    state.waiting = sendable().length;
    listeners.forEach((l) => l());
  };

  const persist = (matches: MatchRecord[]): boolean => {
    const write = (list: MatchRecord[]) => {
      const kept = new Set(list.map((m) => m.id));
      const meta: SyncMeta = {
        dirty: [...dirty],
        deleted: [...deleted],
        // Copies that did not fit are forgotten, so they are downloaded again next time.
        versions: Object.fromEntries(Object.entries(versions).filter(([id]) => kept.has(id))),
      };
      storage.setItem(key, JSON.stringify(list));
      storage.setItem(metaKey, JSON.stringify(meta));
    };
    try {
      write(matches);
      return true;
    } catch {
      try {
        write(matches.filter((m) => dirty.has(m.id)));
        return true;
      } catch {
        return false;
      }
    }
  };

  const update = (matches: MatchRecord[], rest: Partial<MatchState> = {}) =>
    set({ ...rest, matches, saveFailed: !persist(matches) });

  const put = (list: MatchRecord[], match: MatchRecord) =>
    list.some((m) => m.id === match.id)
      ? list.map((m) => (m.id === match.id ? match : m))
      : [match, ...list];

  const kindOf = (e: unknown) => (e instanceof RemoteError ? e.kind : 'offline');

  /** Sends local changes. Returns what stopped it, if anything. */
  const push = async (db: MatchRemote): Promise<SyncStatus | null> => {
    let problem: SyncStatus | null = null;
    for (const id of [...deleted, ...sendable()]) {
      if (held(id)) continue; // Finished while the ones before it were being sent.
      const match = state.matches.find((m) => m.id === id);
      try {
        if (deleted.has(id)) {
          await db.remove(id);
          deleted.delete(id);
          delete versions[id];
        } else if (match) {
          versions[id] = await db.save(match);
          // A point added while this was on its way still has to go.
          if (state.matches.find((m) => m.id === id) === match) dirty.delete(id);
        } else {
          dirty.delete(id);
        }
        update(state.matches);
      } catch (e) {
        problem = kindOf(e);
        if (problem !== 'rejected') return problem; // One bad match must not hold up the rest.
      }
    }
    return problem;
  };

  const pull = async (db: MatchRemote) => {
    const rows = await db.versions();
    // Removed from the database by the next push.
    for (const r of rows) if (RETIRED.has(r.id)) deleted.add(r.id);
    const mine = (id: string) => dirty.has(id) || deleted.has(id);
    const stale = rows.filter((r) => versions[r.id] !== r.updated_at && !mine(r.id));
    const fresh = stale.length ? await db.fetch(stale.map((r) => r.id)) : [];
    const inDb = new Set(rows.map((r) => r.id));
    let matches = state.matches.filter((m) => inDb.has(m.id) || mine(m.id));
    const gone = matches.length !== state.matches.length;
    let changed = false;
    // Oldest first, because put() places new matches at the top.
    for (const { id } of [...stale].reverse()) {
      const row = fresh.find((r) => r.id === id);
      if (!row || mine(id)) continue;
      versions[id] = row.updated_at;
      if (!isMatchRecord(row.data)) continue;
      matches = put(matches, row.data);
      changed = true;
    }
    if (changed || gone) update(matches);
  };

  const sync = async () => {
    if (!remote) return;
    if (running) {
      again = true;
      return;
    }
    running = true;
    try {
      do {
        again = false;
        if (!remote.user()) {
          // A guest keeps nothing from the database, only what was never sent from here.
          const mine = state.matches.filter((m) => dirty.has(m.id));
          if (mine.length !== state.matches.length) {
            versions = {};
            update(mine);
          }
          if (state.status !== 'idle') set({ status: 'idle' });
          continue;
        }
        let problem: SyncStatus | null = null;
        if (sendable().length + deleted.size > 0) {
          // Retries stay quiet, so a standing problem does not flicker on screen.
          if (state.status === 'idle' || state.status === 'synced') set({ status: 'syncing' });
          problem = await push(remote);
        }
        try {
          if (problem !== 'offline') await pull(remote);
        } catch {
          problem ??= 'offline';
        }
        const status = problem ?? 'synced';
        if (status !== state.status) set({ status });
      } while (again);
    } finally {
      running = false;
    }
  };

  state = { ...state, matches: load() };
  state.dirty = new Set(dirty);
  state.waiting = sendable().length;

  return {
    getState: () => state,
    subscribe(listener: () => void) {
      listeners.add(listener);
      return () => void listeners.delete(listener);
    },
    sync,
    /** Guests may not change matches, not even ones they recorded here before signing out. */
    canEdit: () => !remote || Boolean(remote.user()),
    save(match: MatchRecord) {
      dirty.add(match.id);
      update(put(state.matches, match));
      void sync();
    },
    addMany(incoming: MatchRecord[]) {
      let list = state.matches;
      for (const m of incoming) {
        dirty.add(m.id);
        list = put(list, m);
      }
      update(list);
      void sync();
    },
    remove(id: string) {
      dirty.delete(id);
      if (remote) deleted.add(id);
      update(state.matches.filter((m) => m.id !== id));
      void sync();
    },
    /** Drops everything on this device, including unsent recordings, and starts over. */
    reset() {
      dirty.clear();
      deleted.clear();
      versions = {};
      update([]);
      void sync();
    },
    /** Keeps in step with the database and with other tabs until the returned function is called. */
    start() {
      const visible = () => document.visibilityState === 'visible' && void sync();
      const otherTab = (e: StorageEvent) => {
        if (e.key !== metaKey) return;
        set({ matches: load() });
      };
      void sync();
      const timer = setInterval(visible, POLL_MS);
      addEventListener('online', visible);
      addEventListener('storage', otherTab);
      document.addEventListener('visibilitychange', visible);
      return () => {
        clearInterval(timer);
        removeEventListener('online', visible);
        removeEventListener('storage', otherTab);
        document.removeEventListener('visibilitychange', visible);
      };
    },
  };
}

export type MatchStore = ReturnType<typeof createMatchStore>;
