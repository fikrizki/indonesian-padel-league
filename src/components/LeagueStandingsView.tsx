import React, { useMemo, useState } from 'react';
import { ArrowUpRight, Calendar, Plus, Users } from 'lucide-react';
import type { ClubTeam, MatchRecord, UpcomingLeagueFixture } from '../types/padel';
import { UPCOMING_IPL_FIXTURES } from '../data/iplSeedData';
import { computeLeagueStandings, computePeriodTeamComparison } from '../utils/analyticsEngine';
import { useLanguage } from '../i18n/LanguageContext';
import { CourtLinesPattern, TeamMonogram } from './Brand';

interface LeagueStandingsViewProps {
  teams: ClubTeam[];
  matches: MatchRecord[];
  onOpenMatch: (matchId: string) => void;
  onOpenTeamStudy: (teamId: string) => void;
  onRecordUpcomingFixture: (fixture: UpcomingLeagueFixture) => void;
}

export const LeagueStandingsView: React.FC<LeagueStandingsViewProps> = ({
  teams,
  matches,
  onOpenMatch,
  onOpenTeamStudy,
  onRecordUpcomingFixture,
}) => {
  const { lang, t } = useLanguage();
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

  const rosterClub = useMemo(
    () => teams.find((tm) => tm.id === selectedRosterClubId) || teams[0],
    [teams, selectedRosterClubId]
  );

  return (
    <div className="space-y-8">
      {/* Stadium Standings Hero */}
      <section className="hero-stadium rounded-[28px] p-6 sm:p-9">
        <CourtLinesPattern className="pointer-events-none absolute -right-16 -top-6 w-[580px] text-white/[0.08]" />
        <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-3">
            <div className="eyebrow text-[#ECC27A]">
              {t('Klasemen resmi · Musim 2026', 'Official standings · 2026 season')}
            </div>
            <h1 className="font-serif-display text-3xl sm:text-[42px] font-semibold leading-[1.06] text-[#F6F3E9]">
              {t('Peta kekuatan klub ', 'The club power map ')}
              <span className="italic text-[#ECC27A]">{t('musim ini.', 'this season.')}</span>
            </h1>
            <p className="text-sm text-[#DCE4DA]/75 leading-relaxed max-w-xl">
              {t(
                'Menggabungkan perolehan poin resmi SkorApp dengan data pukulan dari pertandingan yang telah direkam.',
                'Combines official SkorApp standings with stroke telemetry from recorded matches.'
              )}
            </p>
          </div>

          {standings[0] && (
            <div className="rounded-2xl border border-white/12 bg-white/[0.07] backdrop-blur-md p-4 min-w-[260px]">
              <div className="eyebrow text-[10px] text-[#ECC27A]">
                {division === 'MEN'
                  ? t('Pimpinan divisi Putra', 'Men’s division leader')
                  : t('Pimpinan divisi Putri', 'Women’s division leader')}
              </div>
              <div className="mt-2.5 flex items-center gap-3">
                <TeamMonogram team={standings[0].team} size="md" />
                <div className="min-w-0">
                  <div className="font-semibold text-sm text-[#F6F3E9] truncate">
                    {standings[0].team.name}
                  </div>
                  <div className="text-[11px] text-[#ECC27A] font-mono-num mt-0.5">
                    {standings[0].leaguePoints} {t('poin', 'pts')} · {standings[0].wins}W–{standings[0].losses}L
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>

        <div className="relative mt-8 border-t border-white/12 grid grid-cols-1 sm:grid-cols-3 gap-y-4">
          <div className="py-4 sm:pr-5 sm:border-r sm:border-white/10">
            <div className="eyebrow text-[10.5px] text-white/60">
              {t('Peserta resmi musim 2026', 'Official 2026 clubs')}
            </div>
            <div className="font-serif-display text-[26px] sm:text-[30px] font-semibold text-[#F6F3E9] leading-tight mt-1">
              {t('10 Klub', '10 Clubs')}
            </div>
            <div className="text-[11px] text-white/65 mt-0.5">
              {t('20 skuad Putra & Putri', '20 Men & Women squads')}
            </div>
          </div>
          <div className="py-4 sm:px-5 sm:border-r sm:border-white/10">
            <div className="eyebrow text-[10.5px] text-white/60">
              {t('Jadwal & lokasi utama', 'Season window & venue')}
            </div>
            <div className="font-serif-display text-[22px] sm:text-[26px] font-semibold text-[#F6F3E9] leading-tight mt-1">
              {t('Okt 2026 – Jan 2027', 'Oct 2026 – Jan 2027')}
            </div>
            <div className="text-[11px] text-white/65 mt-0.5">
              Bandeja Padel Arena &amp; Padelio Social Hub
            </div>
          </div>
          <div className="py-4 sm:pl-5">
            <div className="eyebrow text-[10.5px] text-white/60">
              {t('Poin yang sudah dipetakan', 'Mapped rally points')}
            </div>
            <div className="font-serif-display text-[26px] sm:text-[30px] font-semibold text-[#ECC27A] leading-tight mt-1">
              {totalPointsRecorded.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')}
            </div>
            <div className="text-[11px] text-white/65 mt-0.5">
              {t(`Dari ${matches.length} pertandingan penuh`, `Across ${matches.length} full matches`)}
            </div>
          </div>
        </div>
      </section>

      {/* Official Standings Table */}
      <section className="card-human rounded-3xl p-6 sm:p-7">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-6">
          <div>
            <div className="eyebrow text-[#216E4E]">{t('Klasemen Squad Battle', 'Squad Battle standings')}</div>
            <h2 className="font-serif-display text-2xl sm:text-3xl font-semibold text-[#17211B] mt-1">
              {t('Klasemen Squad Battle Indonesian Padel League', 'Indonesian Padel League Squad Battle Standings')}
            </h2>
            <p className="text-xs sm:text-sm text-[#68706A] mt-1">
              {t(
                'Menggabungkan perolehan poin resmi SkorApp dengan data pukulan dari pertandingan yang telah direkam.',
                'Combines official SkorApp standings with stroke telemetry from recorded matches.'
              )}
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
              {t('Divisi Putra (Men)', 'Men’s Division')}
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
              {t('Divisi Putri (Women)', 'Women’s Division')}
            </button>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#E8E2D8] text-[#7C847E] font-semibold uppercase text-[10px] tracking-wider">
                <th className="py-3 px-3 text-center w-10">#</th>
                <th className="py-3 px-4">{t('Klub', 'Club')}</th>
                <th className="py-3 px-3 text-center">{t('Main', 'Played')}</th>
                <th className="py-3 px-3 text-center">{t('Menang / Kalah', 'Win / Loss')}</th>
                <th className="py-3 px-3 text-center">{t('Selisih Laga', 'Match Diff')}</th>
                <th className="py-3 px-3 text-center">{t('Selisih Set', 'Set Diff')}</th>
                <th className="py-3 px-3 text-center">{t('Data Pukulan', 'Shot Log')}</th>
                <th className="py-3 px-3 text-center">{t('Servis %', 'Serve %')}</th>
                <th className="py-3 px-3 text-center font-bold text-[#17211B]">
                  {t('Poin', 'Points')}
                </th>
                <th className="py-3 px-4 text-right">{t('Taktik', 'Scouting')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EBE1]">
              {standings.map((row, idx) => (
                <tr
                  key={row.team.id}
                  className={`transition-colors ${
                    idx < 3 ? 'bg-[#FBF8F2]/70 hover:bg-[#F8F4EB]' : 'hover:bg-[#FAF8F4]'
                  }`}
                >
                  <td className="py-3.5 px-3 text-center">
                    <span
                      className={`inline-flex w-6 h-6 items-center justify-center rounded-full font-condensed text-xs font-bold ${
                        idx === 0
                          ? 'bg-[#1B4232] text-[#ECC27A]'
                          : idx < 3
                            ? 'bg-[#E9E1D3] text-[#17211B]'
                            : 'text-[#8A928C]'
                      }`}
                    >
                      {idx + 1}
                    </span>
                  </td>
                  <td className="py-3.5 px-4">
                    <div className="flex items-center gap-3">
                      <TeamMonogram team={row.team} size="sm" />
                      <div>
                        <div className="font-semibold text-sm text-[#17211B]">{row.team.name}</div>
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
                  <td className="py-3.5 px-3 text-center font-mono-num">
                    {row.totalWinners + row.totalUE > 0 ? (
                      <span>
                        <span className="text-[#216E4E]">{row.totalWinners}W</span> ·{' '}
                        <span className="text-[#B84A32]">{row.totalUE}UE</span>
                      </span>
                    ) : (
                      <span className="text-[#9A9F9B]">{t('Belum direkam', 'No log yet')}</span>
                    )}
                  </td>
                  <td className="py-3.5 px-3 text-center font-mono-num">
                    {row.avgServeWonPct > 0 ? `${row.avgServeWonPct}%` : '—'}
                  </td>
                  <td className="py-3.5 px-3 text-center">
                    <span
                      className={`inline-flex min-w-[34px] justify-center px-2.5 py-1 rounded-full font-mono-num text-xs font-semibold ${
                        idx === 0
                          ? 'bg-[#1B4232] text-[#F6F3E9]'
                          : 'bg-[#F2EEE4] text-[#17211B]'
                      }`}
                    >
                      {row.leaguePoints}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right">
                    <button
                      type="button"
                      onClick={() => onOpenTeamStudy(row.team.id)}
                      className="px-3 py-1.5 rounded-full border border-[#DCD5C7] hover:bg-[#214232] hover:text-white hover:border-[#214232] text-xs font-semibold transition-colors cursor-pointer"
                    >
                      {t('Pelajari klub', 'Study club')}
                    </button>
                  </td>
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
              <span>{t('Daftar pemain resmi tiap klub', 'Official club player rosters')}</span>
            </h2>
            <p className="text-xs text-[#68706A] mt-0.5">
              {t(
                'Komposisi pemain Putra dan Putri yang terdaftar pada musim 2026.',
                'Registered Men and Women players competing in the 2026 season.'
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

      {/* Upcoming Fixtures Ready to Record */}
      <section className="surface-warm rounded-3xl p-6 sm:p-7">
        <div className="mb-5">
          <h2 className="font-serif-display text-xl font-semibold text-[#1E2420] flex items-center gap-2">
            <Calendar className="w-4 h-4 text-[#214232]" />
            <span>
              {t(
                'Jadwal laga berikutnya (Round 67 – 90)',
                'Upcoming scheduled fixtures (Rounds 67 – 90)'
              )}
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-[#5B635D] mt-0.5">
            {t(
              'Klik catat skor untuk langsung membuka lembar input dengan nama klub dan daftar pemain yang sudah siap dipilih.',
              'Click record match to pre-fill the scorer sheet with both clubs and their official player rosters.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {UPCOMING_IPL_FIXTURES.map((fx) => {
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
                  <div className="text-xs text-[#68706A] mt-1.5">{fx.venue}</div>
                </div>

                <button
                  type="button"
                  onClick={() => onRecordUpcomingFixture(fx)}
                  className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-xl bg-[#214232] text-[#FAF8F4] hover:bg-[#183326] text-xs font-semibold cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>{t('Catat skor laga ini', 'Record this match')}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Recorded Match Archive */}
      <section className="card-human rounded-3xl p-6 sm:p-7">
        <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
          <div>
            <h2 className="font-serif-display text-xl font-semibold text-[#1E2420]">
              {t('Arsip pertandingan yang sudah direkam', 'Recorded match archive')} (
              {filteredMatches.length})
            </h2>
            <p className="text-xs text-[#68706A] mt-0.5">
              {t(
                'Setiap laga menyimpan catatan reli lengkap untuk dipelajari kembali kapan saja.',
                'Every fixture below stores a complete point-by-point rally log for post-match study.'
              )}
            </p>
          </div>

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
                      {m.round} · {m.fixture} · {m.category}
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
      </section>
    </div>
  );
};
