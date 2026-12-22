import { useSyncExternalStore } from 'react';
import { createClient, type PostgrestError } from '@supabase/supabase-js';
import type { ClubTeam, SkorAppMatchResult, UpcomingLeagueFixture } from '../types/padel';
import { SUPABASE_PUBLISHABLE_KEY, SUPABASE_URL } from './dbConfig';
import { IPL_TEAMS, SKORAPP_VERIFIED_RESULTS, UPCOMING_IPL_FIXTURES } from './iplSeedData';
import { RemoteError, type MatchRemote, type MatchRow } from './matchStore';

const SESSION_KEY = 'ipl_db_session';

const client = SUPABASE_PUBLISHABLE_KEY
  ? createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY, {
      auth: { storageKey: SESSION_KEY, detectSessionInUrl: false },
    })
  : null;

export const hasDatabase = client !== null;

/* ---------- Account ---------- */

/** Read from storage so a signed-in scorer stays signed in while there is no signal. */
const readUser = (): string | null => {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) ?? 'null')?.user?.email ?? null;
  } catch {
    return null;
  }
};

let user = client ? readUser() : null;
const userListeners = new Set<() => void>();
/** Set while a new sign-in is being checked, so nothing is sent or shown before it is allowed. */
let checking = false;
const refreshUser = () => {
  if (checking) return;
  const next = readUser();
  if (next === user) return;
  user = next;
  userListeners.forEach((l) => l());
};
client?.auth.onAuthStateChange(() => {
  // The new session is in storage by the time this runs; leave the auth lock first.
  setTimeout(refreshUser, 0);
});

const subscribeUser = (l: () => void) => {
  userListeners.add(l);
  return () => void userListeners.delete(l);
};
export const onUserChange = subscribeUser;
export const useDbUser = () => useSyncExternalStore(subscribeUser, () => user);

export type SignInResult = 'ok' | 'wrong' | 'not-scorer' | 'offline';

export async function signIn(email: string, password: string): Promise<SignInResult> {
  if (!client) return 'offline';
  checking = true;
  try {
    const { error } = await client.auth.signInWithPassword({ email, password });
    if (error) return error.status && error.status < 500 && error.status !== 429 ? 'wrong' : 'offline';
    const { data, error: rpcError } = await client.rpc('is_scorer');
    // If the check itself failed, sending a match will tell.
    if (rpcError || data === true) return 'ok';
    await signOut();
    return 'not-scorer';
  } finally {
    checking = false;
    refreshUser();
  }
}

export async function signOut() {
  await client?.auth.signOut({ scope: 'local' });
  // Without a signal the library keeps the session; leaving must still work.
  localStorage.removeItem(SESSION_KEY);
  refreshUser();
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
  if (!data.session) throw new RemoteError(readUser() ? 'offline' : 'denied', 'no session');
};

export const matchRemote: MatchRemote | null = client && {
  user: () => user,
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

export interface League {
  teams: ClubTeam[];
  results: SkorAppMatchResult[];
  fixtures: UpcomingLeagueFixture[];
}

const LEAGUE_KEY = 'ipl_db_league_v1';
const bundled: League = {
  teams: IPL_TEAMS, results: SKORAPP_VERIFIED_RESULTS, fixtures: UPCOMING_IPL_FIXTURES,
};

const readLeague = (): League => {
  if (!client) return bundled;
  try {
    const saved = JSON.parse(localStorage.getItem(LEAGUE_KEY) ?? 'null') as League | null;
    if (saved?.teams?.length && saved.results && saved.fixtures) return saved;
  } catch {
    // Fall through to the bundled copy.
  }
  return bundled;
};

let league = readLeague();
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

const FIXTURE = 'id, round, division, tieLabel:tie_label, homeTeamId:home_team_id, awayTeamId:away_team_id';

/** Replaces the league data with the database's. On any problem the current copy stays in use. */
export async function loadLeague() {
  if (!client) return;
  const [t, f, r] = await Promise.all([
    client.from('teams').select(
      'id, name, monogram, primaryColor:primary_color, menRoster:men_roster, womenRoster:women_roster, officialMen:official_men, officialWomen:official_women'
    ).order('sort'),
    client.from('fixtures').select(FIXTURE).order('sort'),
    client.from('results').select(
      `${FIXTURE}, homePair:home_pair, awayPair:away_pair, setsScoreLabel:sets_score_label, winnerSide:winner_side`
    ).order('sort'),
  ]);
  if (t.error || f.error || r.error || !t.data.length) return;
  const teams = t.data as unknown as ClubTeam[];
  const name = new Map(teams.map((x) => [x.id, x.name]));
  const next: League = {
    teams,
    fixtures: f.data as unknown as UpcomingLeagueFixture[],
    results: (r.data as unknown as SkorAppMatchResult[]).map((x) => ({
      ...x,
      homeTeamName: name.get(x.homeTeamId) ?? x.homeTeamId,
      awayTeamName: name.get(x.awayTeamId) ?? x.awayTeamId,
    })),
  };
  const text = JSON.stringify(next);
  if (text === JSON.stringify(league)) return;
  league = next;
  leagueListeners.forEach((l) => l());
  try {
    localStorage.setItem(LEAGUE_KEY, text);
  } catch {
    // Only a cache; it is loaded again next time.
  }
}
