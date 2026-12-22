import { useLanguage } from '../i18n/LanguageContext';
import type { MatchRecord, SkorAppMatchResult } from '../types/padel';
import { ClubLogo } from './ClubLogo';

interface Side {
  id: string;
  name: string;
  pair: string;
}

/** Two pairs above each other with their games per set, as on a court scoreboard. */
export function Scoreboard({ home, away, sets, large }: {
  home: Side;
  away: Side;
  sets: Array<[string | number, string | number]>;
  large?: boolean;
}) {
  const { t } = useLanguage();
  return (
    <table className="w-full border-collapse">
      <thead className="sr-only">
        <tr>
          <th scope="col">{t('Klub', 'Club')}</th>
          {sets.map((_, i) => <th key={i} scope="col">Set {i + 1}</th>)}
        </tr>
      </thead>
      <tbody>
        {([home, away]).map((side, row) => (
          <tr key={row} className={row === 0 ? 'border-b border-line' : ''}>
            <th scope="row" className={`${large ? 'py-3' : 'py-1.5'} pr-3 text-left font-normal`}>
              <span className="flex items-center gap-3">
                <ClubLogo teamId={side.id} name={side.name} large={large} className={large ? 'w-16 sm:w-20' : 'w-12'} />
                <span className="min-w-0">
                  <span className={`block font-display ${large ? 'text-3xl sm:text-4xl' : 'text-xl'}`}>{side.name}</span>
                  <span className="block text-sm text-stone">{side.pair}</span>
                </span>
              </span>
            </th>
            {sets.map((set, i) => (
              <td
                key={i}
                className={`text-center font-display ${large ? 'w-12 text-5xl sm:text-6xl' : 'w-8 text-3xl'} ${
                  Number(set[row]) > Number(set[1 - row]) ? 'text-ivory' : 'text-stone'
                }`}
              >
                {set[row]}
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export const officialScore = (r: SkorAppMatchResult) => ({
  home: { id: r.homeTeamId, name: r.homeTeamName, pair: r.homePair },
  away: { id: r.awayTeamId, name: r.awayTeamName, pair: r.awayPair },
  sets: r.setsScoreLabel.split(', ').filter(Boolean).map((s) => s.split('–') as [string, string]),
});

const pairOf = (m: MatchRecord, side: 'HOME' | 'AWAY') =>
  `${m.players[`${side}_LEFT`].shortName} / ${m.players[`${side}_RIGHT`].shortName}`;

/** A recorded match that opens its analysis. */
export function MatchCard({ match, onOpen }: { match: MatchRecord; onOpen: () => void }) {
  const { t } = useLanguage();
  const about = [match.category, match.round, match.fixture].filter(Boolean).join(', ');
  return (
    <button
      type="button"
      onClick={onOpen}
      className="flex flex-col gap-3 w-full p-4 sm:p-5 rounded-lg border border-line bg-dusk hover:border-gold text-left cursor-pointer"
    >
      <span className="text-sm text-stone">{about}</span>
      <Scoreboard
        home={{ id: match.homeTeamId, name: match.homeTeamName, pair: pairOf(match, 'HOME') }}
        away={{ id: match.awayTeamId, name: match.awayTeamName, pair: pairOf(match, 'AWAY') }}
        sets={match.sets.map((s) => [s.homeGames, s.awayGames])}
      />
      <span className="mt-auto pt-1 flex w-full items-baseline justify-between gap-3 text-sm">
        <span className="font-semibold text-gold">{t('Baca analisa', 'Read analysis')}</span>
        <span className={match.status === 'LIVE' ? 'font-semibold text-loss' : 'text-stone'}>
          {match.status === 'LIVE' ? t('Sedang berlangsung', 'Live') : `${match.points.length} ${t('poin', 'points')}`}
        </span>
      </span>
    </button>
  );
}

/** SkorApp results as a list: set scores and pairs only. */
export function OfficialResults({ results }: { results: SkorAppMatchResult[] }) {
  return (
    <ul className="grid md:grid-cols-2 gap-x-10">
      {results.map((r) => (
        <li key={r.id} className="py-4 border-t border-line">
          <p className="text-sm text-stone">{[r.division, r.round, r.tieLabel].join(', ')}</p>
          <Scoreboard {...officialScore(r)} />
        </li>
      ))}
    </ul>
  );
}
