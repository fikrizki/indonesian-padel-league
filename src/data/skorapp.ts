/** Turns SkorApp's own data (copied by the database, see supabase/schema.sql) into what the apps show. */
import type {
  ClubTeam, OfficialDivisionStanding, SkorAppMatchResult, UpcomingLeagueFixture,
} from '../types/padel';

interface FeedMatch {
  id: number;
  game: number;
  division: string;
  round: number;
  roundName: string | null;
  tie: string;
  finished: boolean;
  home: string;
  away: string;
  homePair: string[];
  awayPair: string[];
  homeSets: number;
  awaySets: number;
  sets: number[][];
}

interface FeedStanding {
  squad_name: string;
  battle_total: number;
  battle_win: number;
  battle_lose: number;
  battle_points: number;
  match_win: number;
  match_lose: number;
  match_score_diff: number;
}

export interface SkorAppFeed {
  standings: Record<string, FeedStanding[]>;
  matches: FeedMatch[];
}

export interface League {
  teams: ClubTeam[];
  /** Newest round first. */
  results: SkorAppMatchResult[];
  /** Next round first. */
  fixtures: UpcomingLeagueFixture[];
  /** When the database last looked at SkorApp; empty while the copy inside the app is shown. */
  checkedAt: string;
}

/** Some names on SkorApp carry invisible characters or double spaces. */
const clean = (s: string) => s.replace(/[\u200b-\u200d\u2060\ufeff]/g, '').replace(/\s+/g, ' ').trim();
const divisionOf = (name: string): 'IPL - Men' | 'IPL - Women' => (/women/i.test(name) ? 'IPL - Women' : 'IPL - Men');
const pair = (names: string[]) => names.map(clean).join(' / ') || '—';

const NO_STANDING: OfficialDivisionStanding = {
  rank: 0, totalPlay: 0, wins: 0, losses: 0, points: 0, matchDiff: 0, setDiff: 0,
};

/** `clubs` supplies what SkorApp lacks (short id, monogram, colour) and players without a match yet. */
export function buildLeague(clubs: ClubTeam[], feed: SkorAppFeed, checkedAt = ''): League {
  const known = new Map(clubs.map((c) => [clean(c.name).toUpperCase(), c]));
  const found = new Map<string, ClubTeam>();
  const club = (name: string): ClubTeam => {
    const key = clean(name).toUpperCase();
    let team = found.get(key);
    if (!team) {
      const base = known.get(key);
      team = {
        id: base?.id ?? key.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
        name: base?.name ?? clean(name),
        monogram: base?.monogram ?? key.split(' ').slice(0, 2).map((w) => w[0]).join(''),
        primaryColor: base?.primaryColor ?? '#525A54',
        menRoster: [...(base?.menRoster ?? [])],
        womenRoster: [...(base?.womenRoster ?? [])],
        officialMen: NO_STANDING,
        officialWomen: NO_STANDING,
      };
      found.set(key, team);
    }
    return team;
  };

  for (const c of clubs) club(c.name);
  for (const [name, rows] of Object.entries(feed.standings)) {
    rows.forEach((r, i) => {
      club(r.squad_name)[divisionOf(name) === 'IPL - Women' ? 'officialWomen' : 'officialMen'] = {
        rank: i + 1,
        totalPlay: r.battle_total,
        wins: r.battle_win,
        losses: r.battle_lose,
        points: r.battle_points,
        matchDiff: r.match_win - r.match_lose,
        setDiff: r.match_score_diff,
      };
    });
  }

  const results: SkorAppMatchResult[] = [];
  const fixtures = new Map<string, UpcomingLeagueFixture>();
  for (const m of feed.matches) {
    const division = divisionOf(m.division);
    const home = club(m.home);
    const away = club(m.away);
    const about = {
      round: m.roundName ? clean(m.roundName) : `ROUND ${m.round}`,
      division,
      tieLabel: clean(m.tie).replace(/^tie/i, 'TIE'),
      homeTeamId: home.id,
      awayTeamId: away.id,
    };
    for (const [team, names] of [[home, m.homePair], [away, m.awayPair]] as const) {
      const roster = division === 'IPL - Women' ? team.womenRoster : team.menRoster;
      for (const n of names.map(clean)) if (n && !roster.includes(n)) roster.push(n);
    }
    if (m.finished) {
      results.push({
        ...about,
        id: `skor-${m.id}`,
        homeTeamName: home.name,
        homePair: pair(m.homePair),
        awayTeamName: away.name,
        awayPair: pair(m.awayPair),
        setsScoreLabel: m.sets.map((s) => s.join('–')).join(', '),
        winnerSide: m.homeSets > m.awaySets ? 'HOME' : 'AWAY',
      });
    } else {
      // One line per meeting, not one for each of its three ties.
      const id = `up-${m.game}-${m.round}`;
      if (!fixtures.has(id)) fixtures.set(id, { ...about, id });
    }
  }
  return { teams: [...found.values()], results: results.reverse(), fixtures: [...fixtures.values()], checkedAt };
}

/** One sentence on how recent the SkorApp data is. */
export function freshness(t: (id: string, en: string) => string, lang: string, checkedAt: string): string {
  if (!checkedAt) {
    return t(
      'Menampilkan salinan data SkorApp di aplikasi, belum tersambung ke pembaruan otomatis.',
      'Showing the copy of SkorApp data inside the app, not connected to automatic updates yet.'
    );
  }
  const at = new Date(checkedAt);
  const today = at.toDateString() === new Date().toDateString();
  const when = at.toLocaleString(lang === 'id' ? 'id-ID' : 'en-GB', {
    hour: '2-digit', minute: '2-digit', ...(today ? {} : { day: 'numeric', month: 'short' }),
  });
  return t(`Otomatis dari SkorApp, terakhir dicek ${when}.`, `Automatic from SkorApp, last checked ${when}.`);
}
