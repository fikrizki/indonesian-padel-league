import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Calendar, CheckCircle2, Plus, Users } from 'lucide-react';
import type { ClubTeam, MatchRecord, UpcomingLeagueFixture } from '../types/padel';
import { useLeague } from '../data/db';
import { freshness } from '../data/skorapp';
import { computeLeagueStandings, computePeriodTeamComparison } from '../utils/analyticsEngine';
import { useLanguage } from '../i18n/LanguageContext';

const MORE =
  'min-h-10 px-5 rounded-full border border-[#DCD5C7] bg-white hover:bg-[#F3EFE7] text-xs font-semibold text-[#1E2420] cursor-pointer';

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

  const totalPointsRecorded = useMemo(
    () => matches.reduce((acc, m) => acc + m.points.length, 0),
    [matches]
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
    <div className="space-y-8">
      {/* Season Summary Strip */}
      <section className={`grid gap-4 ${guest ? 'sm:grid-cols-3' : 'grid-cols-2 lg:grid-cols-4'}`}>
        <div className="surface-warm rounded-3xl p-5">
          <div className="text-xs text-[#5B635D]">
            {t('Peserta resmi (SkorApp)', 'Official clubs (SkorApp)')}
          </div>
          <div className="font-serif-display text-3xl font-semibold text-[#1E2420] mt-1">
            {t('10 Klub', '10 Clubs')}
          </div>
          <div className="text-xs text-[#68706A] mt-1">
            {t('20 skuad Putra & Putri (158 pemain)', '20 Men & Women squads (158 players)')}
          </div>
        </div>

        <div className="card-human rounded-3xl p-5">
          <div className="text-xs text-[#68706A]">
            {t('Keterangan jadwal SkorApp', 'SkorApp event header')}
          </div>
          <div className="font-serif-display text-lg font-semibold text-[#1E2420] mt-1.5">
            {t('Okt 2026 – Jan 2027', 'Oct 2026 – Jan 2027')}
          </div>
          <div className="text-xs text-[#68706A] mt-1">
            Bandeja Padel Arena, Jakarta
          </div>
        </div>

        {!guest && <div className="card-human rounded-3xl p-5">
          <div className="text-xs text-[#68706A]">
            {t('Poin tercatat (PadlStats)', 'Logged points (PadlStats)')}
          </div>
          <div className="font-serif-display text-3xl font-semibold text-[#1E2420] mt-1">
            {totalPointsRecorded.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')}
          </div>
          <div className="text-xs text-[#68706A] mt-1">
            {t(
              `Dari ${matches.length} rekaman laga PadlStats`,
              `From ${matches.length} recorded PadlStats match(es)`
            )}
          </div>
        </div>}

        <div className="card-human rounded-3xl p-5">
          <div className="text-xs text-[#68706A]">
            {division === 'MEN'
              ? t('Peringkat #1 Putra (SkorApp)', 'Men’s #1 leader (SkorApp)')
              : t('Peringkat #1 Putri (SkorApp)', 'Women’s #1 leader (SkorApp)')}
          </div>
          <div className="font-semibold text-sm text-[#1E2420] mt-1.5 truncate">
            {standings[0]?.team.name}
          </div>
          <div className="text-xs text-[#216E4E] font-semibold mt-1">
            {standings[0]?.leaguePoints} {t('poin', 'pts')} · {standings[0]?.wins}W–
            {standings[0]?.losses}L
          </div>
        </div>
      </section>

      {/* Official Standings Table */}
      <section className="card-human rounded-3xl p-6 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <h1 className="font-serif-display text-2xl font-semibold text-[#1E2420]">
              {t(
                'Klasemen Resmi Squad Battle (Sumber: SkorApp)',
                'Official Squad Battle Standings (Source: SkorApp)'
              )}
            </h1>
            <p className="text-xs sm:text-sm text-[#68706A] mt-0.5">
              {t(
                'Angka klasemen diambil persis dari event.skorapp.id/squad-battle?id=ipl.',
                'Standings figures come verbatim from event.skorapp.id/squad-battle?id=ipl.'
              )}{' '}
              {!guest && t(
                'Kolom Data Pukulan hanya terisi untuk klub yang memiliki rekaman PadlStats. ',
                'Shot Log shows values strictly for clubs with recorded PadlStats data. '
              )}
              {freshness(t, lang, checkedAt)}
            </p>
          </div>

          <div className="inline-flex items-center bg-[#F2EDE4] p-1 rounded-full border border-[#E5DFD3]">
            <button
              type="button"
              onClick={() => setDivision('MEN')}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                division === 'MEN'
                  ? 'bg-white text-[#1E2420] shadow-xs'
                  : 'text-[#68706A] hover:text-[#1E2420]'
              }`}
            >
              {t('Divisi Putra (IPL - Men)', 'Men’s Division')}
            </button>
            <button
              type="button"
              onClick={() => setDivision('WOMEN')}
              className={`px-4 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                division === 'WOMEN'
                  ? 'bg-white text-[#1E2420] shadow-xs'
                  : 'text-[#68706A] hover:text-[#1E2420]'
              }`}
            >
              {t('Divisi Putri (IPL - Women)', 'Women’s Division')}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E8E2D8] text-[#68706A] font-semibold">
                <th className="py-3 px-3 text-center w-10">#</th>
                <th className="py-3 px-4">{t('Klub', 'Club')}</th>
                <th className="py-3 px-3 text-center">{t('Main', 'Played')}</th>
                <th className="py-3 px-3 text-center">{t('Menang / Kalah', 'Win / Loss')}</th>
                <th className="py-3 px-3 text-center">{t('Selisih Laga', 'Match Diff')}</th>
                <th className="py-3 px-3 text-center">{t('Selisih Set', 'Set Diff')}</th>
                {!guest && <th className="py-3 px-3 text-center">{t('Log PadlStats', 'PadlStats Log')}</th>}
                {!guest && <th className="py-3 px-3 text-center">{t('Servis %', 'Serve %')}</th>}
                <th className="py-3 px-3 text-center font-bold text-[#1E2420]">
                  {t('Poin', 'Points')}
                </th>
                {!guest && <th className="py-3 px-4 text-right">{t('Taktik', 'Scouting')}</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EBE1]">
              {standings.map((row, idx) => (
                <tr key={row.team.id} className="hover:bg-[#FAF8F4] transition-colors">
                  <td className="py-3.5 px-3 text-center font-serif-display text-sm font-semibold text-[#1E2420]">
                    {idx + 1}
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <span
                        style={{ backgroundColor: row.team.primaryColor }}
                        className="w-7 h-7 rounded-full text-white text-[10px] font-bold flex items-center justify-center shrink-0"
                      >
                        {row.team.monogram}
                      </span>
                      <div>
                        <div className="font-semibold text-sm text-[#1E2420]">{row.team.name}</div>
                        <div className="text-xs text-[#68706A]">
                          {row.team.menRoster.length} {t('Putra', 'Men')} ·{' '}
                          {row.team.womenRoster.length} {t('Putri', 'Women')}
                        </div>
                      </div>
                    </div>
                  </td>
                  <td className="py-3.5 px-3 text-center font-mono-num">{row.matchesPlayed}</td>
                  <td className="py-3.5 px-3 text-center font-mono-num">
                    <span className="text-[#216E4E] font-semibold">{row.wins}</span>
                    <span className="text-[#88908A]"> / </span>
                    <span className="text-[#B84A32]">{row.losses}</span>
                  </td>
                  <td className="py-3.5 px-3 text-center font-mono-num">
                    <span
                      className={
                        row.matchDiff > 0
                          ? 'text-[#216E4E] font-semibold'
                          : row.matchDiff < 0
                            ? 'text-[#B84A32]'
                            : 'text-[#68706A]'
                      }
                    >
                      {row.matchDiff > 0 ? `+${row.matchDiff}` : row.matchDiff}
                    </span>
                  </td>
                  <td className="py-3.5 px-3 text-center font-mono-num">
                    <span
                      className={
                        row.setDiff > 0
                          ? 'text-[#216E4E] font-semibold'
                          : row.setDiff < 0
                            ? 'text-[#B84A32]'
                            : 'text-[#68706A]'
                      }
                    >
                      {row.setDiff > 0 ? `+${row.setDiff}` : row.setDiff}
                    </span>
                  </td>
                  {!guest && <td className="py-3.5 px-3 text-center font-mono-num">
                    {row.recordedMatchesCount > 0 ? (
                      <span>
                        <span className="text-[#216E4E]">{row.totalWinners}W</span> ·{' '}
                        <span className="text-[#B84A32]">{row.totalUE}UE</span>
                      </span>
                    ) : (
                      <span className="text-[#9A9F9B]">{t('Belum ada', 'None yet')}</span>
                    )}
                  </td>}
                  {!guest && <td className="py-3.5 px-3 text-center font-mono-num">
                    {row.recordedMatchesCount > 0 ? `${row.avgServeWonPct}%` : '—'}
                  </td>}
                  <td className="py-3.5 px-3 text-center font-serif-display text-base font-semibold text-[#1E2420]">
                    {row.leaguePoints}
                  </td>
                  {!guest && <td className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => onOpenTeamStudy(row.team.id)}
                      className="px-3 py-1.5 rounded-full border border-[#DCD5C7] hover:bg-[#214232] hover:text-white hover:border-[#214232] text-xs font-semibold transition-colors cursor-pointer"
                    >
                      {t('Pelajari klub', 'Study club')}
                    </button>
                  </td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Club Rosters Directory */}
      <section className="card-human rounded-3xl p-6 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="font-serif-display text-xl font-semibold text-[#1E2420] flex items-center gap-2">
              <Users className="w-4 h-4 text-[#214232]" />
              <span>
                {t('Daftar pemain resmi tiap klub (SkorApp)', 'Official club player rosters (SkorApp)')}
              </span>
            </h2>
            <p className="text-xs text-[#68706A] mt-0.5">
              {t(
                'Nama pemain Putra dan Putri yang tercatat resmi pada kartu pertandingan SkorApp IPL.',
                'Men and Women players officially listed on SkorApp IPL match cards.'
              )}
            </p>
          </div>

          <select
            aria-label={t('Pilih klub', 'Choose club')}
            value={selectedRosterClubId}
            onChange={(e) => setSelectedRosterClubId(e.target.value)}
            className="bg-[#FAF8F4] border border-[#DCD5C7] rounded-full px-4 py-2 text-xs font-semibold text-[#1E2420]"
          >
            {teams.map((tm) => (
              <option key={tm.id} value={tm.id}>
                {tm.name} ({tm.menRoster.length + tm.womenRoster.length}{' '}
                {t('pemain', 'players')})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div className="bg-[#FAF8F4] border border-[#EAE4D9] rounded-2xl p-5">
            <div className="text-xs font-semibold text-[#214232] mb-3">
              {t('Skuad Putra', 'Men’s Roster')} ({rosterClub.menRoster.length})
            </div>
            <div className="flex flex-wrap gap-2">
              {rosterClub.menRoster.map((player) => (
                <span
                  key={player}
                  className="px-3 py-1.5 rounded-full bg-white border border-[#E6E0D4] text-xs font-medium text-[#1E2420]"
                >
                  {player}
                </span>
              ))}
            </div>
          </div>

          <div className="bg-[#FAF8F4] border border-[#EAE4D9] rounded-2xl p-5">
            <div className="text-xs font-semibold text-[#9E532F] mb-3">
              {t('Skuad Putri', 'Women’s Roster')} ({rosterClub.womenRoster.length})
            </div>
            <div className="flex flex-wrap gap-2">
              {rosterClub.womenRoster.map((player) => (
                <span
                  key={player}
                  className="px-3 py-1.5 rounded-full bg-white border border-[#E6E0D4] text-xs font-medium text-[#1E2420]"
                >
                  {player}
                </span>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Recorded PadlStats Match Archive + SkorApp Set Score Results */}
      <section className="card-human rounded-3xl p-6 sm:p-7 space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          {!guest && <div>
            <h2 className="font-serif-display text-xl font-semibold text-[#1E2420]">
              {t(
                `Arsip pertandingan dengan log poin PadlStats (${filteredMatches.length})`,
                `Matches with PadlStats point-by-point logs (${filteredMatches.length})`
              )}
            </h2>
            <p className="text-xs text-[#68706A] mt-0.5">
              {t(
                'Pertandingan yang memiliki rekaman penuh setiap pukulan dan error per poin.',
                'Fixtures with complete point-by-point stroke and error logs.'
              )}
            </p>
          </div>}

          <div className="inline-flex flex-wrap items-center gap-1 bg-[#F2EDE4] p-1 rounded-full border border-[#E5DFD3] text-xs">
            {[
              { k: 'ALL', l: t('Semua divisi', 'All divisions') },
              { k: 'IPL - Men', l: 'IPL - Men' },
              { k: 'IPL - Women', l: 'IPL - Women' },
            ].map((cat) => (
              <button
                key={cat.k}
                type="button"
                onClick={() => setCategoryFilter(cat.k)}
                className={`px-3.5 py-1 rounded-full font-semibold cursor-pointer ${
                  categoryFilter === cat.k
                    ? 'bg-white text-[#1E2420] shadow-xs'
                    : 'text-[#68706A] hover:text-[#1E2420]'
                }`}
              >
                {cat.l}
              </button>
            ))}
          </div>
        </div>

        {guest ? null : filteredMatches.length === 0 ? (
          <div className="bg-[#FAF8F4] border border-[#EAE4D9] rounded-2xl p-5 text-xs text-[#68706A]">
            {t(
              'Belum ada pertandingan dengan rekaman poin PadlStats pada divisi ini.',
              'No matches with PadlStats point-by-point logs in this division yet.'
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {filteredMatches.map((m) => {
              const comp = computePeriodTeamComparison(m, 'ALL');
              return (
                <div
                  key={m.id}
                  onClick={() => onOpenMatch(m.id)}
                  className="bg-[#FAF8F4] hover:bg-[#F3EFE6] border border-[#E8E2D8] rounded-2xl p-5 transition-colors cursor-pointer flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between text-xs text-[#68706A] mb-1.5">
                      <span>
                        {[m.round, m.fixture, m.category].filter(Boolean).join(' · ')}
                      </span>
                      <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#E5DFD3] text-[#1E2420] font-medium">
                        {m.points.length} {t('poin', 'pts')}
                      </span>
                    </div>

                    <div className="font-semibold text-base text-[#1E2420]">
                      {m.homeTeamName} vs {m.awayTeamName}
                    </div>
                    <div className="text-xs text-[#68706A] mt-0.5">
                      {m.players.HOME_LEFT.shortName} &amp; {m.players.HOME_RIGHT.shortName} vs{' '}
                      {m.players.AWAY_LEFT.shortName} &amp; {m.players.AWAY_RIGHT.shortName}
                    </div>
                  </div>

                  <div className="pt-3 border-t border-[#EAE4D9] flex items-center justify-between text-xs">
                    <div className="flex items-center gap-3 font-mono-num">
                      <span className="font-semibold text-[#1E2420]">
                        {m.sets.map((s) => `${s.homeGames}–${s.awayGames}`).join(' / ')}
                      </span>
                      <span className="text-[#68706A]">
                        Diff: {comp.diff.home >= 0 ? `+${comp.diff.home}` : comp.diff.home} vs{' '}
                        {comp.diff.away >= 0 ? `+${comp.diff.away}` : comp.diff.away}
                      </span>
                    </div>

                    <span className="inline-flex items-center gap-1 font-semibold text-[#214232]">
                      {t('Buka catatan', 'Open study')} <ArrowUpRight className="w-3.5 h-3.5" />
                    </span>
                  </div>
                </div>
              );
            })}
          </div>
        )}

        {/* SkorApp Verified Set-Score Results */}
        <div className={`space-y-4 ${guest ? '' : 'pt-5 border-t border-[#EFEAE0]'}`}>
          <div>
            <h3 className="font-serif-display text-lg font-semibold text-[#1E2420] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#216E4E]" />
              <span>
                {t(
                  `Hasil skor set resmi di SkorApp (${filteredSkorAppResults.length})`,
                  `Verified SkorApp set-score results (${filteredSkorAppResults.length})`
                )}
              </span>
            </h3>
            <p className="text-xs text-[#68706A] mt-0.5">
              {t(
                'Data pasangan pemain dan skor akhir set dari event.skorapp.id/matches?id=ipl (tanpa log pukulan per poin).',
                'Player pairs and final set scores from event.skorapp.id/matches?id=ipl (set scores only, no point-by-point stroke logs).'
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
            {(allResults ? filteredSkorAppResults : filteredSkorAppResults.slice(0, 12)).map((res) => (
              <div
                key={res.id}
                className="bg-[#FAF8F4] border border-[#EAE4D9] rounded-2xl p-4 text-xs space-y-1.5"
              >
                <div className="flex items-center justify-between text-[11px] text-[#68706A]">
                  <span>
                    {res.round} · {res.tieLabel} · {res.division}
                  </span>
                  <span className="px-2 py-0.5 rounded-full bg-white border border-[#E5DFD3] text-[10px] font-semibold text-[#525A54]">
                    SkorApp
                  </span>
                </div>
                <div className="font-semibold text-sm text-[#1E2420]">
                  {res.homeTeamName} vs {res.awayTeamName}
                </div>
                <div className="text-[11.5px] text-[#525A54]">
                  <div>Home: {res.homePair}</div>
                  <div>Away: {res.awayPair}</div>
                </div>
                <div className="pt-1.5 border-t border-[#EAE4D9] flex items-center justify-between font-mono-num">
                  <span className="font-semibold text-[#214232]">{res.setsScoreLabel}</span>
                  <span className="text-[11px] text-[#68706A]">
                    {t('Pemenang:', 'Winner:')}{' '}
                    <strong>
                      {res.winnerSide === 'HOME' ? res.homeTeamName : res.awayTeamName}
                    </strong>
                  </span>
                </div>
              </div>
            ))}
          </div>
          {!allResults && filteredSkorAppResults.length > 12 && (
            <button type="button" className={MORE} onClick={() => setAllResults(true)}>
              {t(`Tampilkan semua ${filteredSkorAppResults.length} hasil`, `Show all ${filteredSkorAppResults.length} results`)}
            </button>
          )}
        </div>
      </section>

      {/* Upcoming Fixtures Ready to Record */}
      <section className="surface-warm rounded-3xl p-6 sm:p-7">
        <div className="mb-5">
          <h2 className="font-serif-display text-xl font-semibold text-[#1E2420] flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#214232]" />
            <span>
              {t(
                `Pertemuan yang belum dimainkan di SkorApp (${fixtures.length})`,
                `Meetings not played yet on SkorApp (${fixtures.length})`
              )}
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-[#5B635D] mt-0.5">
            {t(
              'Sesuai SkorApp Timetable, jam & lapangan partai mendatang belum dipublikasikan penyelenggara.',
              'Per SkorApp Timetable, court times for upcoming ties are not published yet.'
            )}{' '}
            {!guest && t('Klik catat skor saat pertandingan dimulai.', 'Click record match when play begins.')}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {(allFixtures ? fixtures : fixtures.slice(0, 8)).map((fx) => {
            const hClub = teams.find((tm) => tm.id === fx.homeTeamId)!;
            const aClub = teams.find((tm) => tm.id === fx.awayTeamId)!;
            return (
              <div
                key={fx.id}
                className="bg-white border border-[#E5DFD3] rounded-2xl p-4 flex flex-col justify-between gap-3"
              >
                <div>
                  <div className="flex items-center justify-between text-[11px] font-medium text-[#68706A] mb-1.5">
                    <span>
                      {fx.round} · {fx.division}
                    </span>
                    <span>{fx.tieLabel}</span>
                  </div>
                  <div className="font-semibold text-xs sm:text-sm text-[#1E2420] leading-snug">
                    {hClub.name}
                    <div className="text-xs text-[#88908A] font-normal my-0.5">vs</div>
                    {aClub.name}
                  </div>
                  <div className="text-[11px] text-[#88908A] mt-1.5">
                    {t('Waktu belum dirilis di SkorApp', 'Timetable not published yet')}
                  </div>
                </div>

                {!guest && <button
                  type="button"
                  onClick={() => onRecordUpcomingFixture(fx)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#214232] text-[#FAF8F4] hover:bg-[#183326] text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t('Catat skor laga ini', 'Record this match')}</span>
                </button>}
              </div>
            );
          })}
        </div>
        {!allFixtures && fixtures.length > 8 && (
          <button type="button" className={`${MORE} mt-4`} onClick={() => setAllFixtures(true)}>
            {t(`Tampilkan semua ${fixtures.length} jadwal`, `Show all ${fixtures.length} meetings`)}
          </button>
        )}
      </section>
    </div>
  );
};
