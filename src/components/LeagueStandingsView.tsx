import React, { useMemo, useState } from 'react';
import type { ClubTeam, MatchRecord, UpcomingLeagueFixture } from '../types/padel';
import { useLeague } from '../data/db';
import { freshness } from '../data/skorapp';
import { computeLeagueStandings } from '../utils/analyticsEngine';
import { useLanguage } from '../i18n/LanguageContext';
import { MatchCard, OfficialResults } from './Scoreboard';

const MORE =
  'min-h-11 px-5 rounded-md border border-edge hover:border-gold font-semibold text-ivory cursor-pointer';

interface LeagueStandingsViewProps {
  /** Guests see SkorApp's data only: no recorded matches, study or scoring. */
  guest: boolean;
  teams: ClubTeam[];
  matches: MatchRecord[];
  onOpenMatch: (matchId: string) => void;
  onOpenTeamStudy: (teamId: string) => void;
  onRecordUpcomingFixture: (fixture: UpcomingLeagueFixture) => void;
}

export const LeagueStandingsView: React.FC<LeagueStandingsViewProps> = ({
  guest,
  teams,
  matches,
  onOpenMatch,
  onOpenTeamStudy,
  onRecordUpcomingFixture,
}) => {
  const { lang, t } = useLanguage();
  const { results, fixtures, checkedAt } = useLeague();
  const [allResults, setAllResults] = useState(false);
  const [allFixtures, setAllFixtures] = useState(false);
  const [division, setDivision] = useState<'MEN' | 'WOMEN'>('MEN');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [selectedRosterClubId, setSelectedRosterClubId] = useState<string>('aubry');

  const standings = useMemo(
    () => computeLeagueStandings(teams, matches, division),
    [teams, matches, division]
  );

  const filteredMatches = useMemo(() => {
    if (categoryFilter === 'ALL') return matches;
    if (categoryFilter === 'IPL - Men') {
      return matches.filter(
        (m) =>
          m.category === 'IPL - Men' ||
          m.category === "Men's Local" ||
          m.category === "Men's Pro"
      );
    }
    if (categoryFilter === 'IPL - Women') {
      return matches.filter(
        (m) => m.category === 'IPL - Women' || m.category === "Women's Open"
      );
    }
    return matches.filter((m) => m.category === categoryFilter);
  }, [matches, categoryFilter]);

  const filteredSkorAppResults = useMemo(() => {
    if (categoryFilter === 'ALL') return results;
    return results.filter((r) => r.division === categoryFilter);
  }, [categoryFilter, results]);

  const rosterClub = useMemo(
    () => teams.find((tm) => tm.id === selectedRosterClubId) || teams[0],
    [teams, selectedRosterClubId]
  );

  return (
    <div className="space-y-14">
      <section>
        <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-5 mb-6">
          <h1 className="font-display text-6xl sm:text-8xl">
            {t('Klasemen', 'Standings')}{' '}
            <span className="outlined block sm:inline">
              {division === 'MEN' ? t('Putra', 'Men') : t('Putri', 'Women')}
            </span>
          </h1>
          <div role="group" aria-label={t('Divisi', 'Division')} className="flex p-1 rounded-md border border-line">
            {([['MEN', t('Putra', 'Men')], ['WOMEN', t('Putri', 'Women')]] as const).map(([key, label]) => (
              <button
                key={key}
                type="button"
                aria-pressed={division === key}
                onClick={() => setDivision(key)}
                className={`min-h-11 px-5 rounded-md font-semibold cursor-pointer ${
                  division === key ? 'bg-ivory text-midnight' : 'text-stone hover:text-ivory'
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
        <p className="max-w-2xl mb-6 text-sand">
          {t(
            `Klasemen resmi Squad Battle dari SkorApp. ${teams.length} klub, Oktober 2026 sampai Januari 2027.`,
            `Official Squad Battle standings from SkorApp. ${teams.length} clubs, October 2026 to January 2027.`
          )}{' '}
          <span className="text-stone">{freshness(t, lang, checkedAt)}</span>
        </p>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-line text-stone font-semibold">
                <th className="py-3 px-3 text-center w-10">#</th>
                <th className="py-3 px-4">{t('Klub', 'Club')}</th>
                <th className="hidden sm:table-cell py-3 px-3 text-center">{t('Main', 'Played')}</th>
                <th className="py-3 px-3 text-center">{t('Menang / Kalah', 'Win / Loss')}</th>
                <th className="hidden md:table-cell py-3 px-3 text-center">{t('Selisih Laga', 'Match Diff')}</th>
                <th className="hidden md:table-cell py-3 px-3 text-center">{t('Selisih Set', 'Set Diff')}</th>
                {!guest && <th className="hidden sm:table-cell py-3 px-3 text-center">{t('Data Pukulan', 'Shot Log')}</th>}
                {!guest && <th className="hidden sm:table-cell py-3 px-3 text-center">{t('Servis %', 'Serve %')}</th>}
                <th className="py-3 px-3 text-center font-bold text-ivory">
                  {t('Poin', 'Points')}
                </th>
                {!guest && <th className="hidden sm:table-cell py-3 px-4 text-right">{t('Taktik', 'Scouting')}</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {standings.map((row, idx) => (
                <tr key={row.team.id} className="hover:bg-line transition-colors">
                  <td className="py-3.5 px-3 text-center font-display text-3xl text-stone">
                    {idx + 1}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <span
                        className="hidden sm:flex w-9 h-9 rounded-full bg-line text-sand text-xs font-bold items-center justify-center shrink-0"
                      >
                        {row.team.monogram}
                      </span>
                      <div>
                        <div className="font-semibold text-ivory">{row.team.name}</div>
                        <div className="text-xs text-stone">
                          {(division === 'MEN' ? row.team.menRoster : row.team.womenRoster).length} {t('pemain', 'players')}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="hidden sm:table-cell py-3.5 px-3 text-center font-num">{row.matchesPlayed}</td>
                  <td className="py-3.5 px-3 text-center font-num">
                    <span className="text-win font-semibold">{row.wins}</span>
                    <span className="text-stone"> / </span>
                    <span className="text-loss">{row.losses}</span>
                  </td>
                  <td className="hidden md:table-cell py-3.5 px-3 text-center font-num">
                    <span
                      className={
                        row.matchDiff > 0
                          ? 'text-win font-semibold'
                          : row.matchDiff < 0
                            ? 'text-loss'
                            : 'text-stone'
                      }
                    >
                      {row.matchDiff > 0 ? `+${row.matchDiff}` : row.matchDiff}
                    </span>
                  </td>
                  <td className="hidden md:table-cell py-3.5 px-3 text-center font-num">
                    <span
                      className={
                        row.setDiff > 0
                          ? 'text-win font-semibold'
                          : row.setDiff < 0
                            ? 'text-loss'
                            : 'text-stone'
                      }
                    >
                      {row.setDiff > 0 ? `+${row.setDiff}` : row.setDiff}
                    </span>
                  </td>
                  {!guest && <td className="hidden sm:table-cell py-3.5 px-3 text-center font-num">
                    {row.recordedMatchesCount > 0 ? (
                      <span>
                        <span className="text-win">{row.totalWinners} winner</span>,{' '}
                        <span className="text-loss">{row.totalUE} error</span>
                      </span>
                    ) : (
                      <span className="text-stone">{t('Belum ada', 'None yet')}</span>
                    )}
                  </td>}
                  {!guest && <td className="hidden sm:table-cell py-3.5 px-3 text-center font-num">
                    {row.recordedMatchesCount > 0 ? `${row.avgServeWonPct}%` : '-'}
                  </td>}
                  <td className="py-3.5 px-3 text-center font-display text-4xl text-ivory">
                    {row.leaguePoints}
                  </td>
                  {!guest && <td className="hidden sm:table-cell py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => onOpenTeamStudy(row.team.id)}
                      aria-label={t(`Pelajari ${row.team.name}`, `Study ${row.team.name}`)}
                      className="min-h-11 min-w-11 text-gold font-semibold hover:underline underline-offset-4 cursor-pointer"
                    >
                      {t('Pelajari', 'Study')}
                    </button>
                  </td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className="space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <h2 className="font-display text-4xl">{t('Laga', 'Matches')}</h2>
          <div role="group" aria-label={t('Saring divisi', 'Filter by division')} className="flex p-1 rounded-md border border-line">
            {[
              { k: 'ALL', l: t('Semua', 'All') },
              { k: 'IPL - Men', l: t('Putra', 'Men') },
              { k: 'IPL - Women', l: t('Putri', 'Women') },
            ].map((cat) => (
              <button
                key={cat.k}
                type="button"
                aria-pressed={categoryFilter === cat.k}
                onClick={() => setCategoryFilter(cat.k)}
                className={`min-h-11 px-4 rounded-md font-semibold cursor-pointer ${
                  categoryFilter === cat.k ? 'bg-ivory text-midnight' : 'text-stone hover:text-ivory'
                }`}
              >
                {cat.l}
              </button>
            ))}
          </div>
        </div>

        {!guest && (
          <h3 className="font-display text-2xl">
            {t(`Dicatat poin per poin (${filteredMatches.length})`, `Recorded point by point (${filteredMatches.length})`)}
          </h3>
        )}
        {guest ? null : filteredMatches.length === 0 ? (
          <p className="text-sand">
            {t(
              'Belum ada laga yang dicatat di divisi ini. Mulai dari Input Skor.',
              'No match recorded in this division yet. Start in the Scorer.'
            )}
          </p>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredMatches.map((m) => (
              <MatchCard key={m.id} match={m} onOpen={() => onOpenMatch(m.id)} />
            ))}
          </div>
        )}

        <div className="space-y-4">
          <h3 className="font-display text-2xl">
            {t(`Hasil resmi SkorApp (${filteredSkorAppResults.length})`, `Official SkorApp results (${filteredSkorAppResults.length})`)}
          </h3>
          {filteredSkorAppResults.length === 0 && (
            <p className="text-sand">{t('Belum ada hasil di SkorApp.', 'No results on SkorApp yet.')}</p>
          )}
          <OfficialResults results={allResults ? filteredSkorAppResults : filteredSkorAppResults.slice(0, 12)} />
          {!allResults && filteredSkorAppResults.length > 12 && (
            <button type="button" className={MORE} onClick={() => setAllResults(true)}>
              {t(`Tampilkan semua ${filteredSkorAppResults.length} hasil`, `Show all ${filteredSkorAppResults.length} results`)}
            </button>
          )}
        </div>
      </section>

      <section>
        <h2 className="font-display text-4xl">
          {t(`Belum dimainkan (${fixtures.length})`, `Still to play (${fixtures.length})`)}
        </h2>
        <p className="mt-2 mb-5 text-sand">
          {t(
            'Jam dan lapangan belum dipublikasikan di SkorApp.',
            'Times and courts are not on SkorApp yet.'
          )}
        </p>
        <ul className="grid md:grid-cols-2 gap-x-10">
          {(allFixtures ? fixtures : fixtures.slice(0, 8)).map((fx) => (
            <li key={fx.id} className="py-4 border-t border-line flex items-center justify-between gap-4">
              <span className="min-w-0">
                <span className="block text-sm text-stone">{[fx.division, fx.round, fx.tieLabel].join(', ')}</span>
                <span className="block font-display text-2xl">
                  {teams.find((tm) => tm.id === fx.homeTeamId)!.name} <span className="vs">vs</span>{' '}
                  {teams.find((tm) => tm.id === fx.awayTeamId)!.name}
                </span>
              </span>
              {!guest && (
                <button
                  type="button"
                  onClick={() => onRecordUpcomingFixture(fx)}
                  className="shrink-0 min-h-11 px-4 rounded-md border border-edge font-semibold hover:border-gold hover:text-gold cursor-pointer"
                >
                  {t('Catat skor', 'Record')}
                </button>
              )}
            </li>
          ))}
        </ul>
        {!allFixtures && fixtures.length > 8 && (
          <button type="button" className={`${MORE} mt-4`} onClick={() => setAllFixtures(true)}>
            {t(`Tampilkan semua ${fixtures.length} jadwal`, `Show all ${fixtures.length} meetings`)}
          </button>
        )}
      </section>

      <section>
        <div className="flex flex-wrap items-end justify-between gap-4 mb-5">
          <h2 className="font-display text-4xl">{t('Daftar pemain', 'Squads')}</h2>
          <select
            aria-label={t('Pilih klub', 'Choose club')}
            value={rosterClub.id}
            onChange={(e) => setSelectedRosterClubId(e.target.value)}
            className="min-h-11 px-3 rounded-md border border-edge bg-night text-ivory"
          >
            {teams.map((tm) => (
              <option key={tm.id} value={tm.id}>
                {tm.name}
              </option>
            ))}
          </select>
        </div>
        <div className="grid md:grid-cols-2 gap-x-10 gap-y-6">
          {([
            [t('Putra', 'Men'), rosterClub.menRoster],
            [t('Putri', 'Women'), rosterClub.womenRoster],
          ] as const).map(([label, players]) => (
            <div key={label} className="border-t border-line pt-4">
              <h3 className="mb-2 text-stone">{label}, {players.length} {t('pemain', 'players')}</h3>
              <ul className="columns-2 gap-6 space-y-1">
                {players.map((p) => <li key={p}>{p}</li>)}
              </ul>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
