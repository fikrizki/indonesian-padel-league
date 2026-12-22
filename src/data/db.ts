import { useSyncExternalStore } from 'react';
import { createClient, type PostgrestError } from '@supabase/supabase-js';
import type { ClubTeam, MatchRecord } from '../types/padel';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from './dbConfig';
import { IPL_TEAMS } from './iplSeedData';
import { RemoteError, type MatchRemote, type MatchRow } from './matchStore';
import { buildLeague, type SkorAppFeed } from './skorapp';
// Used until the database has been reached once. It is the `data` column of its skorapp table.
import snapshot from './skorappSnapshot.json';

const SESSION_KEY = 'ipl_db_session';

const client = SUPABASE_PUBLISHABLE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: { storageKey: SESSION_KEY, detectSessionInUrl: false },
    })
  : null;

export const hasDatabase = client !== null;

/* ---------- Account ---------- */

/** guest: not signed in, or an account without access. The database enforces the same roles. */
export type Role = 'guest' | 'admin' | 'superadmin';
export interface Account {
  email: string | null;
  role: Role;
}

/**
 * A saved recording is deleted by a superadmin only. Any scorer may drop one that is not saved yet.
 * Without a database everything is on this device, and belongs to whoever holds it.
 */
export const mayDelete = (role: Role, match: MatchRecord): boolean =>
  !hasDatabase || role === 'superadmin' || (role === 'admin' && (match.status === 'LIVE' || Boolean(match.undecided)));

const ROLE_KEY = 'ipl_db_role';
const isRole = (x: unknown): x is Role => x === 'guest' || x === 'admin' || x === 'superadmin';
const read = (key: string) => {
  try {
    return JSON.parse(localStorage.getItem(key) ?? 'null');
  } catch {
    return null;
  }
};

/** Both come from storage, so a scorer keeps access while there is no signal. */
const readAccount = (): Account => {
  if (!client) return { email: null, role: 'admin' }; // No database: everything stays on this device.
  const user = read(SESSION_KEY)?.user;
  const known = read(ROLE_KEY);
  const role = user && known?.id === user.id && isRole(known.role) ? known.role : 'guest';
  return { email: user?.email ?? null, role };
};

let account = readAccount();
const accountListeners = new Set<() => void>();
/** Set while a new sign-in is being checked, so nothing is sent or shown before it is allowed. */
let checking = false;
const refreshAccount = () => {
  if (checking) return;
  const next = readAccount();
  if (next.email === account.email && next.role === account.role) return;
  account = next;
  accountListeners.forEach((l) => l());
};

/** Asks the database for this account's role. Returns null, and changes nothing, if it cannot tell. */
const loadRole = async (): Promise<Role | null> => {
  const id = read(SESSION_KEY)?.user?.id;
  if (!client || !id) return null;
  const { data, error } = await client.rpc('my_role');
  let role: unknown = data;
  if (error?.code === 'PGRST202') {
    // The database has not been updated with roles yet; everyone on its list was a scorer.
    const old = await client.rpc('is_scorer');
    role = old.error ? null : old.data === true ? 'admin' : 'guest';
  }
  if (!isRole(role) || read(SESSION_KEY)?.user?.id !== id) return null;
  localStorage.setItem(ROLE_KEY, JSON.stringify({ id, role }));
  refreshAccount();
  return role;
};

client?.auth.onAuthStateChange(() => {
  // The new session is in storage by the time this runs; leave the auth lock first.
  setTimeout(refreshAccount, 0);
});

export const onAccountChange = (l: () => void) => {
  accountListeners.add(l);
  return () => void accountListeners.delete(l);
};
export const useAccount = () => useSyncExternalStore(onAccountChange, () => account);

export type SignInResult = 'ok' | 'wrong' | 'no-access' | 'offline';

export async function signIn(email: string, password: string): Promise<SignInResult> {
  if (!client) return 'offline';
  checking = true;
  try {
    const { error } = await client.auth.signInWithPassword({ email, password });
    if (error) return error.status && error.status < 500 && error.status !== 429 ? 'wrong' : 'offline';
    const role = await loadRole();
    if (role && role !== 'guest') return 'ok';
    await signOut();
    return role ? 'no-access' : 'offline';
  } finally {
    checking = false;
    refreshAccount();
  }
}

export async function signOut() {
  await client?.auth.signOut({ scope: 'local' });
  // Without a signal the library keeps the session; leaving must still work.
  localStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(ROLE_KEY);
  refreshAccount();
}

/* ---------- Users (superadmin) ---------- */

export interface Member {
  user_id: string;
  email: string;
  role: Exclude<Role, 'guest'>;
  last_sign_in_at: string | null;
}

export type MemberProblem = 'last-superadmin' | 'bad-email' | 'bad-password' | 'denied' | 'offline';
const memberProblem = (error: PostgrestError): MemberProblem =>
  (['last-superadmin', 'bad-email', 'bad-password'] as const).find((p) => error.message.includes(p)) ??
  (error.code === '42501' ? 'denied' : 'offline');

export async function listMembers(): Promise<Member[] | MemberProblem> {
  const { data, error } = await client!.rpc('list_members');
  return error ? memberProblem(error) : (data as Member[]);
}

/** Creates the account, or gives an existing one this password and role. */
export async function saveMember(email: string, password: string, role: Member['role']) {
  const { error } = await client!.rpc('save_member', { new_email: email, new_password: password, new_role: role });
  return error ? memberProblem(error) : null;
}

/** 'guest' takes the access away. */
export async function setMemberRole(id: string, role: Role) {
  const { error } = await client!.rpc('set_member_role', { member: id, new_role: role });
  if (error) return memberProblem(error);
  if (read(SESSION_KEY)?.user?.id === id) await loadRole();
  return null;
}

/* ---------- Matches ---------- */

const fail = (error: PostgrestError, status: number): never => {
  const kind =
    status === 401 || status === 403 || error.code === '42501'
      ? 'denied'
      : status >= 400 && status < 500 && status !== 408 && status !== 429
        ? 'rejected'
        : 'offline';
  throw new RemoteError(kind, error.message);
};

/** Writing with an expired session would look like "not allowed" when it is only a lost signal. */
const requireSession = async () => {
  const { data } = await client!.auth.getSession();
  if (!data.session) throw new RemoteError(read(SESSION_KEY) ? 'offline' : 'denied', 'no session');
};

export const matchRemote: MatchRemote | null = client && {
  user: () => (account.role === 'guest' ? null : account.email),
  async versions() {
    const { data, error, status } = await client
      .from('matches').select('id, updated_at').order('created_at', { ascending: false });
    if (error) return fail(error, status);
    return data as MatchRow[];
  },
  async fetch(ids) {
    const { data, error, status } = await client
      .from('matches').select('id, updated_at, data').in('id', ids);
    if (error) return fail(error, status);
    return data as Array<MatchRow & { data: unknown }>;
  },
  async save(match) {
    await requireSession();
    const { data, error, status } = await client
      .from('matches').upsert({ id: match.id, data: match }).select('updated_at').single();
    if (error) return fail(error, status);
    return (data as MatchRow).updated_at;
  },
  async remove(id) {
    await requireSession();
    const { error, status } = await client.from('matches').delete().eq('id', id);
    if (error) fail(error, status);
  },
};

/* ---------- League data ---------- */

const LEAGUE_KEY = 'ipl_db_league_v2';
const POLL_MS = 60_000;

/** What was last downloaded: the clubs, SkorApp's data, and which version of it. */
interface Saved {
  clubs: ClubTeam[];
  feed: SkorAppFeed;
  changedAt: string;
  checkedAt: string;
}

const readSaved = (): Saved => {
  try {
    const s = JSON.parse(localStorage.getItem(LEAGUE_KEY) ?? 'null') as Saved | null;
    if (client && s?.clubs?.length && s.feed?.matches?.length && s.feed.standings) return s;
  } catch {
    // Fall through to the bundled copy.
  }
  return { clubs: IPL_TEAMS, feed: snapshot as SkorAppFeed, changedAt: '', checkedAt: '' };
};

let saved = readSaved();
let league = buildLeague(saved.clubs, saved.feed, saved.checkedAt);
const leagueListeners = new Set<() => void>();

export const getLeague = () => league;
export const useLeague = () =>
  useSyncExternalStore(
    (l) => {
      leagueListeners.add(l);
      return () => void leagueListeners.delete(l);
    },
    getLeague
  );

const keep = (next: Saved) => {
  const same = next.changedAt === saved.changedAt && JSON.stringify(next.clubs) === JSON.stringify(saved.clubs);
  if (same && next.checkedAt === saved.checkedAt) return;
  saved = next;
  league = same
    ? { ...league, checkedAt: next.checkedAt }
    : buildLeague(next.clubs, next.feed, next.checkedAt);
  leagueListeners.forEach((l) => l());
  try {
    localStorage.setItem(LEAGUE_KEY, JSON.stringify(next));
  } catch {
    // Only a cache; it is loaded again next time.
  }
};

const loadClubs = async () => {
  const { data, error } = await client!.from('teams').select(
    'id, name, monogram, primaryColor:primary_color, menRoster:men_roster, womenRoster:women_roster, officialMen:official_men, officialWomen:official_women'
  ).order('sort');
  if (!error && data.length) keep({ ...saved, clubs: data as unknown as ClubTeam[] });
};

/** Asks which version the database has, and downloads it only when it is a new one. */
const loadSkorApp = async () => {
  const table = () => client!.from('skorapp');
  const { data: now, error } = await table().select('changed_at, checked_at').eq('id', 'ipl').maybeSingle();
  if (error || !now) return;
  if (now.changed_at === saved.changedAt) return keep({ ...saved, checkedAt: now.checked_at });
  const { data: row, error: e } = await table().select('data, changed_at, checked_at').eq('id', 'ipl').maybeSingle();
  if (e || !row) return;
  const feed = row.data as SkorAppFeed;
  if (feed?.matches?.length && feed.standings) {
    keep({ ...saved, feed, changedAt: row.changed_at, checkedAt: row.checked_at });
  }
};

/** Follows SkorApp and this account's role while the app is on screen. On any problem both stay as they are. */
export function followLeague(): () => void {
  if (!client) return () => {};
  localStorage.removeItem('ipl_db_league_v1');
  let busy = false;
  const check = async () => {
    if (busy || document.visibilityState !== 'visible') return;
    busy = true;
    try {
      await Promise.all([loadSkorApp(), loadRole()]);
    } catch {
      // Tried again at the next check.
    } finally {
      busy = false;
    }
  };
  void loadClubs().catch(() => {});
  void check();
  const timer = setInterval(check, POLL_MS);
  addEventListener('online', check);
  document.addEventListener('visibilitychange', check);
  return () => {
    clearInterval(timer);
    removeEventListener('online', check);
    document.removeEventListener('visibilitychange', check);
  };
}
