import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  BookOpen,
  Plus,
  Star,
  Tv,
} from 'lucide-react';
import {
  ERROR_DIRECTIONS,
  SHOT_TYPES,
  type ClubTeam,
  type CoachStudyBookmark,
  type ErrorDirection,
  type MatchRecord,
  type ShotType,
} from '../types/padel';
import {
  computeLeaguePlayerLeaderboard,
  computeLeagueStandings,
  computePeriodTeamComparison,
} from '../utils/analyticsEngine';
import { useLanguage } from '../i18n/LanguageContext';
import { CourtLinesPattern, TeamMonogram } from './Brand';

interface DashboardViewProps {
  teams: ClubTeam[];
  matches: MatchRecord[];
  bookmarks: CoachStudyBookmark[];
  onOpenMatchAnalysis: (matchId: string) => void;
  onStartLiveRecorder: () => void;
  onOpenTeamScouting: (myTeamId: string, oppTeamId: string) => void;
  onOpenStandings: () => void;
  onOpenPlayersData: () => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  teams,
  matches,
  bookmarks,
  onOpenMatchAnalysis,
  onStartLiveRecorder,
  onOpenTeamScouting,
  onOpenStandings,
  onOpenPlayersData,
}) => {
  const { lang, t, formatErrorReason } = useLanguage();
  const [selectedClubView, setSelectedClubView] = useState<string>('ALL');

  const standings = useMemo(() => computeLeagueStandings(teams, matches), [teams, matches]);
  const playerLeaderboard = useMemo(
    () => computeLeaguePlayerLeaderboard(matches, teams),
    [matches, teams]
  );

  const scopedMatches = useMemo(() => {
    if (selectedClubView === 'ALL') return matches;
    return matches.filter(
      (m) => m.homeTeamId === selectedClubView || m.awayTeamId === selectedClubView
    );
  }, [matches, selectedClubView]);

  const activeClub = useMemo(
    () => teams.find((t) => t.id === selectedClubView) || null,
    [teams, selectedClubView]
  );

  const telemetry = useMemo(() => {
    let totalPoints = 0;
    let winners = 0;
    let unforcedErrors = 0;
    let servePtsTotal = 0;
    let servePtsWon = 0;
    let breakChances = 0;
    let breakConverted = 0;

    const winnerShots: Record<ShotType, number> = SHOT_TYPES.reduce(
      (a, s) => ({ ...a, [s]: 0 }),
      {} as Record<ShotType, number>
    );
    const errorShots: Record<ShotType, number> = SHOT_TYPES.reduce(
      (a, s) => ({ ...a, [s]: 0 }),
      {} as Record<ShotType, number>
    );
    const errorDirs: Record<ErrorDirection, number> = ERROR_DIRECTIONS.reduce(
      (a, d) => ({ ...a, [d]: 0 }),
      {} as Record<ErrorDirection, number>
    );

    for (const m of scopedMatches) {
      const targetSide: 'HOME' | 'AWAY' | 'BOTH' =
        selectedClubView === 'ALL'
          ? 'BOTH'
          : m.homeTeamId === selectedClubView
            ? 'HOME'
            : 'AWAY';

      for (const pt of m.points) {
        totalPoints++;

        if (targetSide === 'BOTH' || pt.actingSide === targetSide) {
          if (pt.outcome === 'WINNER') {
            winners++;
            winnerShots[pt.shotType] = (winnerShots[pt.shotType] || 0) + 1;
          } else if (pt.outcome === 'UNFORCED_ERROR' || pt.outcome === 'RULE_FAULT') {
            unforcedErrors++;
            errorShots[pt.shotType] = (errorShots[pt.shotType] || 0) + 1;
            if (pt.errorDirection) {
              errorDirs[pt.errorDirection] = (errorDirs[pt.errorDirection] || 0) + 1;
            }
          }
        }

        if (targetSide === 'BOTH') {
          servePtsTotal++;
          if (pt.pointWinnerSide === pt.servingSide) servePtsWon++;
          if (pt.isBreakPoint) {
            breakChances++;
            if (pt.isGameWinningPoint && pt.pointWinnerSide !== pt.servingSide) {
              breakConverted++;
            }
          }
        } else {
          if (pt.servingSide === targetSide) {
            servePtsTotal++;
            if (pt.pointWinnerSide === targetSide) servePtsWon++;
          } else if (pt.isBreakPoint) {
            breakChances++;
            if (pt.isGameWinningPoint && pt.pointWinnerSide === targetSide) {
              breakConverted++;
            }
          }
        }
      }
    }

    const topWinnerShots = SHOT_TYPES.map((shot) => ({ shot, count: winnerShots[shot] }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const topErrorShots = SHOT_TYPES.map((shot) => ({ shot, count: errorShots[shot] }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);

    const serveWinPct = servePtsTotal > 0 ? Math.round((servePtsWon / servePtsTotal) * 100) : 0;
    const bpPct = breakChances > 0 ? Math.round((breakConverted / breakChances) * 100) : 0;

    return {
      totalPoints,
      winners,
      unforcedErrors,
      diff: winners - unforcedErrors,
      serveWinPct,
      bpPct,
      breakLabel: `${breakConverted}/${breakChances}`,
      topWinnerShots,
      topErrorShots,
      errorDirs,
    };
  }, [scopedMatches, selectedClubView]);

  const scopedPlayers = useMemo(() => {
    if (selectedClubView === 'ALL') return playerLeaderboard.slice(0, 5);
    return playerLeaderboard.filter((p) => p.clubId === selectedClubView);
  }, [playerLeaderboard, selectedClubView]);

  const clubStandingRow = useMemo(
    () =>
      selectedClubView === 'ALL'
        ? null
        : standings.find((s) => s.team.id === selectedClubView) || null,
    [standings, selectedClubView]
  );

  const teamById = useMemo(() => new Map(teams.map((tm) => [tm.id, tm])), [teams]);
  const featuredMatch = scopedMatches[0] || null;
  const featuredComparison = featuredMatch
    ? computePeriodTeamComparison(featuredMatch, 'ALL')
    : null;

  const seasonStats = [
    {
      label: activeClub ? t('Rekor musim ini', 'Season record') : t('Laga tercatat', 'Matches logged'),
      value: clubStandingRow
        ? `${clubStandingRow.wins}–${clubStandingRow.losses}`
        : scopedMatches.length,
      note: clubStandingRow
        ? `${clubStandingRow.leaguePoints} ${t('poin liga', 'league pts')}`
        : t('Dari 10 klub peserta', 'Across 10 official clubs'),
      accent: 'text-[#F6F3E9]',
    },
    {
      label: t('Reli dipelajari', 'Rallies studied'),
      value: telemetry.totalPoints.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US'),
      note: t('Lengkap arah & waktu', 'With placement & time'),
      accent: 'text-[#F6F3E9]',
    },
    {
      label: t('Pukulan winner', 'Clean winners'),
      value: telemetry.winners,
      note: `${t('Terbanyak:', 'Top:')} ${telemetry.topWinnerShots[0]?.shot || 'Smash'}`,
      accent: 'text-[#ECC27A]',
    },
    {
      label: t('Kesalahan sendiri', 'Unforced errors'),
      value: telemetry.unforcedErrors,
      note: `${t('Selisih bersih', 'Net diff')} ${telemetry.diff > 0 ? `+${telemetry.diff}` : telemetry.diff}`,
      accent: 'text-[#F0A087]',
    },
    {
      label: t('Menang saat servis', 'Won on serve'),
      value: `${telemetry.serveWinPct}%`,
      note: t('Penguasaan servis', 'Service control'),
      accent: 'text-[#F6F3E9]',
    },
    {
      label: t('Peluang break', 'Break conversion'),
      value: `${telemetry.bpPct}%`,
      note: `${telemetry.breakLabel} ${t('terkonversi', 'converted')}`,
      accent: 'text-[#ECC27A]',
    },
  ];

  return (
    <div className="space-y-8">
      {/* Stadium Hero + integrated season ticker */}
      <section className="hero-stadium rounded-[28px] px-6 sm:px-9 lg:px-11 pt-8 sm:pt-10">
        <CourtLinesPattern className="pointer-events-none absolute -right-16 top-2 w-[560px] sm:w-[700px] text-white/[0.09]" />

        <div className="relative grid gap-8 pb-8 lg:grid-cols-12 lg:items-end">
          <div className="space-y-4 lg:col-span-7">
            <div className="flex flex-wrap items-center gap-2.5">
              <span className="eyebrow text-[#ECC27A]">
                {activeClub
                  ? t('Catatan klub · Musim 2026', 'Club notebook · 2026 season')
                  : t('Musim 2026 · Match Intelligence', '2026 season · Match intelligence')}
              </span>
              <span className="w-1 h-1 rounded-full bg-white/40" />
              <span className="text-[11px] text-white/60">
                {activeClub
                  ? activeClub.homeVenue
                  : t('Okt 2026 – Jan 2027 · Jakarta & Samarinda', 'Oct 2026 – Jan 2027 · Jakarta & Samarinda')}
              </span>
            </div>

            <h1 className="font-serif-display text-[34px] sm:text-5xl lg:text-[54px] font-semibold tracking-tight leading-[1.05] text-[#F6F3E9]">
              {activeClub ? (
                <>
                  {activeClub.name}{' '}
                  <span className="block text-xl sm:text-2xl font-normal italic text-[#ECC27A] mt-2">
                    {activeClub.motto}
                  </span>
                </>
              ) : (
                <>
                  {t('Setiap reli direkam, agar setiap tim bisa ', 'Every rally recorded, so every team can ')}
                  <span className="italic text-[#ECC27A]">
                    {t('belajar lebih tajam.', 'study with clarity.')}
                  </span>
                </>
              )}
            </h1>

            <p className="text-sm sm:text-[15px] text-[#DCE4DA]/75 max-w-2xl leading-relaxed">
              {activeClub
                ? t(
                    `Melihat rangkuman permainan ${activeClub.name}. Pilih salah satu laga di bawah untuk mempelajari arah bola, pola servis, hingga catatan evaluasi pelatih.`,
                    `Viewing ${activeClub.name}'s match archive. Pick any fixture below to study ball placement, service patterns, and coaching notes.`
                  )
                : t(
                    'Pilih sudut pandang seluruh liga atau fokus pada satu klub peserta untuk meninjau kebiasaan pukulan, kecenderungan salah sendiri, dan rekaman video pertandingan.',
                    'Browse the full league or focus on a single club to explore winning strokes, unforced error habits, and synced match videos.'
                  )}
            </p>
          </div>

          {/* Perspective panel */}
          <div className="lg:col-span-5">
            <div className="rounded-[22px] border border-white/12 bg-white/[0.07] backdrop-blur-md p-4 sm:p-5 space-y-3 shadow-2xl shadow-black/20">
              <div className="flex items-center justify-between gap-2">
                <label
                  htmlFor="dashboard-scope"
                  className="eyebrow text-white/65"
                >
                  {t('Sudut pandang data', 'Data perspective')}
                </label>
                {activeClub && <TeamMonogram team={activeClub} size="xs" />}
              </div>

              <select
                id="dashboard-scope"
                aria-label={t('Pilih sudut pandang klub', 'Choose club perspective')}
                value={selectedClubView}
                onChange={(e) => setSelectedClubView(e.target.value)}
                className="w-full bg-[#F8F5EE] text-[#17211B] border border-white/20 rounded-xl px-3.5 py-2.5 text-sm font-semibold"
              >
                <option value="ALL">
                  {t('Seluruh liga (10 klub resmi IPL)', 'All league clubs (10 official clubs)')}
                </option>
                {teams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name}
                  </option>
                ))}
              </select>

              {activeClub && clubStandingRow && (
                <div className="flex items-center justify-between rounded-xl bg-black/15 px-3.5 py-2.5 text-xs">
                  <span className="text-white/65">{t('Peringkat liga', 'League standing')}</span>
                  <span className="font-mono-num font-semibold text-[#ECC27A]">
                    #{clubStandingRow.officialRank} · {clubStandingRow.wins}W–{clubStandingRow.losses}L ·{' '}
                    {clubStandingRow.leaguePoints} {t('poin', 'pts')}
                  </span>
                </div>
              )}

              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={onStartLiveRecorder}
                  className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-xl bg-[#ECC27A] text-[#17211B] hover:bg-[#F3D598] text-[11px] sm:text-xs font-bold whitespace-nowrap transition-colors cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  <span>{t('Catat laga baru', 'Record new match')}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const targetMatch = scopedMatches[0] || matches[0];
                    if (targetMatch) onOpenMatchAnalysis(targetMatch.id);
                  }}
                  className="inline-flex items-center justify-center gap-1.5 px-3 sm:px-4 py-2.5 rounded-xl bg-white/[0.08] border border-white/20 hover:bg-white/[0.14] text-[#F6F3E9] text-[11px] sm:text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer"
                >
                  <Activity className="w-3.5 h-3.5 text-[#ECC27A]" />
                  <span>{t('Buka catatan laga', 'Open match study')}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Season ticker strip */}
        <div className="relative border-t border-white/12 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6">
          {seasonStats.map((stat, idx) => (
            <div
              key={stat.label}
              className={`py-4 lg:px-5 lg:border-l lg:border-white/10 first:lg:border-l-0 first:lg:pl-0 ${
                idx % 2 === 1 ? 'pl-4 sm:pl-0' : 'pr-3 sm:pr-0'
              }`}
            >
              <div className="eyebrow text-[10.5px] text-white/60">{stat.label}</div>
              <div className={`font-serif-display text-[26px] sm:text-[30px] font-semibold leading-tight mt-1 ${stat.accent}`}>
                {stat.value}
              </div>
              <div className="text-[11px] text-white/65 mt-0.5 truncate">{stat.note}</div>
            </div>
          ))}
        </div>
      </section>

      {/* Match Notebooks Grid */}
      <section className="space-y-5">
        <div className="flex flex-wrap items-end justify-between gap-4 px-0.5">
          <div>
            <div className="eyebrow text-[#B84A32]">{t('Arsip pertandingan', 'Match archive')}</div>
            <h2 className="font-serif-display text-2xl sm:text-3xl font-semibold text-[#17211B] mt-1">
              {t('Catatan pertandingan terbaru', 'Recent match notebooks')}
            </h2>
            <p className="text-xs sm:text-sm text-[#68706A] mt-1 max-w-2xl">
              {t(
                'Pilih salah satu pertandingan untuk melihat grafik momentum per poin, peta pukulan 20×10m, dan rekaman videonya.',
                'Open any match to inspect point-by-point momentum, 20×10m court trajectories, and video playback.'
              )}
            </p>
          </div>

          {activeClub && (
            <button
              type="button"
              onClick={() => {
                const opp = teams.find((tm) => tm.id !== activeClub.id)?.id || 'yasika';
                onOpenTeamScouting(activeClub.id, opp);
              }}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#1B4232] text-[#F6F3E9] text-xs font-semibold hover:bg-[#122E22] transition-colors cursor-pointer"
            >
              <span>
                {t(`Pelajari lawan untuk ${activeClub.shortCode}`, `Scout opponents for ${activeClub.shortCode}`)}
              </span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        {scopedMatches.length === 0 ? (
          <div className="card-human rounded-3xl p-10 text-center text-sm text-[#68706A]">
            {t('Belum ada catatan pertandingan untuk klub ini.', 'No match notebooks logged for this club yet.')}
          </div>
        ) : (
          <div className="grid gap-4 lg:grid-cols-12">
            {featuredMatch && featuredComparison && (
              <button
                type="button"
                onClick={() => onOpenMatchAnalysis(featuredMatch.id)}
                className={`${scopedMatches.length > 1 ? 'lg:col-span-5' : 'lg:col-span-12'} group text-left rounded-3xl border border-[#D8CEBB] bg-gradient-to-br from-[#FBF8F1] via-[#F7F3E9] to-[#EFE8DA] p-6 sm:p-7 flex flex-col justify-between gap-6 transition-all hover:border-[#1B4232]/35 hover:shadow-[0_18px_40px_rgba(23,33,27,0.09)] cursor-pointer`}
              >
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <span className="eyebrow text-[10px] text-[#7C847E]">
                    {featuredMatch.round} · {featuredMatch.fixture}
                  </span>
                  <span className="flex items-center gap-1.5">
                    {featuredMatch.videoUrl && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FBEAE5] text-[#B84A32] text-[10px] font-semibold">
                        <Tv className="w-2.5 h-2.5" /> YouTube
                      </span>
                    )}
                    <span
                      className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                        featuredMatch.status === 'LIVE'
                          ? 'bg-[#FBEAE5] text-[#B84A32]'
                          : 'bg-[#EFEAE0] text-[#4A524C]'
                      }`}
                    >
                      {featuredMatch.status === 'LIVE'
                        ? t('Sedang berlangsung', 'Live')
                        : `${featuredMatch.points.length} ${t('poin', 'pts')}`}
                    </span>
                  </span>
                </div>

                <div className="space-y-4">
                  <h3 className="font-serif-display text-2xl sm:text-[28px] font-semibold leading-[1.12] text-[#17211B]">
                    {featuredMatch.homeTeamName}{' '}
                    <span className="font-normal italic text-[#8A928C] text-lg">vs</span>{' '}
                    {featuredMatch.awayTeamName}
                  </h3>

                  <div className="rounded-2xl border border-[#E2D9C9] bg-white/70 overflow-hidden">
                    <div className="grid grid-cols-[1fr_34px_34px_34px] items-center gap-1 px-4 py-2 border-b border-[#E9E1D3]">
                      <span className="eyebrow text-[10px] text-[#7C847E]">{t('Tim', 'Team')}</span>
                      {[1, 2, 3].map((n) => (
                        <span key={n} className="text-center eyebrow text-[10px] text-[#7C847E]">
                          S{n}
                        </span>
                      ))}
                    </div>
                    {([
                      { team: teamById.get(featuredMatch.homeTeamId), name: featuredMatch.homeTeamName, side: 'home' as const },
                      { team: teamById.get(featuredMatch.awayTeamId), name: featuredMatch.awayTeamName, side: 'away' as const },
                    ]).map((row) => (
                      <div
                        key={row.side}
                        className="grid grid-cols-[1fr_34px_34px_34px] items-center gap-1 px-4 py-2.5 border-b border-[#EFE8DA] last:border-b-0"
                      >
                        <span className="flex items-center gap-2.5 min-w-0">
                          <TeamMonogram team={row.team} size="xs" />
                          <span className="font-semibold text-xs sm:text-sm text-[#17211B] truncate">
                            {row.name}
                          </span>
                        </span>
                        {[1, 2, 3].map((sn) => {
                          const s = featuredMatch.sets.find((x) => x.setNumber === sn);
                          const hg = s?.homeGames ?? null;
                          const ag = s?.awayGames ?? null;
                          const won =
                            hg !== null && ag !== null && (row.side === 'home' ? hg > ag : ag > hg);
                          const val = row.side === 'home' ? (s ? s.homeGames : '—') : (s ? s.awayGames : '—');
                          return (
                            <span
                              key={sn}
                              className={`text-center font-serif-display text-lg leading-none ${
                                won ? 'font-semibold text-[#17211B]' : 'text-[#8A928C]'
                              }`}
                            >
                              {val}
                            </span>
                          );
                        })}
                      </div>
                    ))}
                  </div>

                  <div className="text-xs text-[#68706A]">
                    {featuredMatch.category} · {featuredMatch.venue}
                  </div>
                </div>

                <div className="pt-4 border-t border-[#DED4C2] flex items-center justify-between gap-2 text-xs">
                  <span className="flex items-baseline gap-1.5">
                    <span className="eyebrow text-[10px] text-[#7C847E]">
                      {t('Poin dimenangkan', 'Points won')}
                    </span>
                    <span className="font-mono-num font-semibold text-[#17211B]">
                      {featuredComparison.pointsWon.home}–{featuredComparison.pointsWon.away}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#1B4232] group-hover:underline">
                    {t('Baca analisa', 'Read study')}
                    <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                  </span>
                </div>
              </button>
            )}

            {scopedMatches.length > 1 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 lg:col-span-7">
                {scopedMatches.slice(1, 5).map((m) => {
                  const comp = computePeriodTeamComparison(m, 'ALL');
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => onOpenMatchAnalysis(m.id)}
                      className="group text-left rounded-2xl border border-[#E8E2D8] bg-[#FFFDF9] p-5 transition-all hover:-translate-y-0.5 hover:border-[#C9BFA9] hover:shadow-md cursor-pointer flex flex-col justify-between gap-4"
                    >
                      <div className="space-y-3">
                        <div className="flex items-center justify-between gap-2 text-[11px] text-[#68706A]">
                          <span className="eyebrow text-[10px] text-[#7C847E] truncate">
                            {m.round} · {m.fixture}
                          </span>
                          <span
                            className={`shrink-0 inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold ${
                              m.status === 'LIVE'
                                ? 'bg-[#FBEAE5] text-[#B84A32]'
                                : 'bg-[#EFEAE0] text-[#4A524C]'
                            }`}
                          >
                            {m.status === 'LIVE'
                              ? t('Live', 'Live')
                              : `${m.points.length} ${t('poin', 'pts')}`}
                          </span>
                        </div>

                        <div className="space-y-2">
                          <div className="flex items-center gap-2 min-w-0">
                            <TeamMonogram team={teamById.get(m.homeTeamId)} size="sm" />
                            <span className="font-semibold text-sm text-[#17211B] truncate">
                              {m.homeTeamName}
                            </span>
                          </div>
                          <div className="flex items-center gap-2 min-w-0">
                            <TeamMonogram team={teamById.get(m.awayTeamId)} size="sm" />
                            <span className="font-semibold text-sm text-[#17211B] truncate">
                              {m.awayTeamName}
                            </span>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5">
                          {m.sets.map((s) => (
                            <span
                              key={s.setNumber}
                              className="px-2 py-1 rounded-lg bg-[#F2EDE3] text-[11px] font-mono-num font-semibold text-[#17211B]"
                            >
                              {s.homeGames}–{s.awayGames}
                            </span>
                          ))}
                          {m.videoUrl && (
                            <span className="ml-auto inline-flex items-center gap-1 text-[10px] font-semibold text-[#B84A32]">
                              <Tv className="w-3 h-3" /> YouTube
                            </span>
                          )}
                        </div>
                      </div>

                      <div className="pt-3 border-t border-[#EAE4D9] flex items-center justify-between gap-2 text-[11px]">
                        <span className="text-[#68706A] truncate">{m.category}</span>
                        <span className="inline-flex items-center gap-1 font-semibold text-[#1B4232] shrink-0">
                          {comp.pointsWon.home}–{comp.pointsWon.away}
                          <ArrowUpRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
                        </span>
                      </div>
                    </button>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </section>

      {/* Winning Strokes & Error Habits Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Winning Shots */}
        <section className="card-human rounded-3xl p-6 sm:p-7">
          <div className="flex items-start justify-between gap-4 mb-6">
            <div>
              <div className="eyebrow text-[#216E4E]">{t('Senjata andalan', 'Point finishers')}</div>
              <h2 className="font-serif-display text-xl sm:text-2xl font-semibold text-[#17211B] mt-1">
                {t('Pukulan yang paling sering menghasilkan poin', 'Most productive winning strokes')}
              </h2>
              <p className="text-xs text-[#68706A] mt-1">
                {activeClub
                  ? t(`Senjata andalan ${activeClub.name} sepanjang rekaman laga.`, `Primary point finishers for ${activeClub.name}.`)
                  : t('Teknik pukulan penutup reli terbanyak di seluruh pertandingan liga.', 'Top rally-finishing shots across all recorded league matches.')}
              </p>
            </div>
            <span className="font-serif-display text-4xl font-semibold text-[#1B4232] leading-none shrink-0">
              {telemetry.winners}
            </span>
          </div>

          <div className="space-y-4">
            {telemetry.topWinnerShots.map((item) => {
              const max = Math.max(1, telemetry.topWinnerShots[0]?.count || 1);
              const share = Math.round((item.count / Math.max(1, telemetry.winners)) * 100);
              return (
                <div key={item.shot}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-[#17211B]">{item.shot}</span>
                    <span className="text-[#525A54]">
                      <strong className="text-[#1B4232] font-mono-num">{item.count}</strong> · {share}%
                    </span>
                  </div>
                  <div className="h-2.5 bg-[#EDE7DA] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#1B4232] to-[#3F8062] transition-all"
                      style={{ width: `${(item.count / max) * 100}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Error Patterns */}
        <section className="card-human rounded-3xl p-6 sm:p-7 space-y-5">
          <div className="flex items-start justify-between gap-4">
            <div>
              <div className="eyebrow text-[#B84A32]">{t('Pola kehilangan poin', 'Point leaks')}</div>
              <h2 className="font-serif-display text-xl sm:text-2xl font-semibold text-[#17211B] mt-1">
                {t('Kemana poin biasanya hilang?', 'Where are points usually lost?')}
              </h2>
              <p className="text-xs text-[#68706A] mt-1">
                {t(
                  'Pola arah bola mati dan pukulan yang paling rawan menghasilkan kesalahan sendiri.',
                  'Ball-out tendencies and strokes most prone to unforced errors.'
                )}
              </p>
            </div>
            <span className="font-serif-display text-4xl font-semibold text-[#B84A32] leading-none shrink-0">
              {telemetry.unforcedErrors}
            </span>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {ERROR_DIRECTIONS.filter(
              (dir, idx) => idx < 4 || (telemetry.errorDirs[dir] || 0) > 0
            )
              .slice(0, 4)
              .map((dir) => {
                const count = telemetry.errorDirs[dir] || 0;
                const pct = Math.round(
                  (count / Math.max(1, telemetry.unforcedErrors)) * 100
                );
                return (
                  <div
                    key={dir}
                    className="bg-[#FAF3EF] border border-[#EEDAD2] rounded-2xl p-3.5"
                  >
                    <div className="text-[11px] font-medium text-[#8C3B28] truncate">
                      {formatErrorReason(dir)}
                    </div>
                    <div className="font-serif-display text-2xl font-semibold text-[#B84A32] mt-1 leading-none">
                      {count}
                    </div>
                    <div className="text-[11px] text-[#9E5B4B] mt-1">{pct}%</div>
                  </div>
                );
              })}
          </div>

          <div className="space-y-3 pt-1">
            {telemetry.topErrorShots.map((item) => {
              const max = Math.max(1, telemetry.topErrorShots[0]?.count || 1);
              return (
                <div key={item.shot}>
                  <div className="flex justify-between text-xs mb-1">
                    <span className="font-medium text-[#3E4640]">{item.shot}</span>
                    <span className="font-mono-num font-semibold text-[#B84A32]">
                      {item.count} {t('error', 'errors')}
                    </span>
                  </div>
                  <div className="h-2 bg-[#EDE7DA] rounded-full overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#C2552F] to-[#E08B67]"
                      style={{ width: `${(item.count / max) * 100}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </section>
      </div>

      {/* 10 Clubs Directory + Standout Players */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* 10 Clubs List */}
        <section className="lg:col-span-7 card-human rounded-3xl p-6 sm:p-7">
          <div className="flex items-end justify-between gap-4 mb-5">
            <div>
              <div className="eyebrow text-[#216E4E]">{t('Klasemen klub', 'Club standings')}</div>
              <h2 className="font-serif-display text-xl sm:text-2xl font-semibold text-[#17211B] mt-1">
                {t('Klub peserta musim ini', 'Participating clubs this season')}
              </h2>
              <p className="text-xs text-[#68706A] mt-0.5">
                {t(
                  'Urutan poin Squad Battle divisi Putra beserta akses langsung ke ruang studi lawan.',
                  'Men’s Squad Battle standings with direct access to opponent scouting.'
                )}
              </p>
            </div>
            <button
              type="button"
              onClick={onOpenStandings}
              className="shrink-0 text-xs font-semibold text-[#1B4232] hover:underline cursor-pointer"
            >
              {t('Lihat klasemen lengkap →', 'Full standings →')}
            </button>
          </div>

          <div className="divide-y divide-[#EFEAE0]">
            {standings.map((row, idx) => (
              <div
                key={row.team.id}
                className="group py-3 px-2 -mx-2 rounded-xl flex items-center justify-between gap-3 text-xs transition-colors hover:bg-[#F8F5EE]"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span
                    className={`w-6 h-6 rounded-full flex items-center justify-center font-condensed font-bold text-xs shrink-0 ${
                      idx === 0
                        ? 'bg-[#1B4232] text-[#ECC27A]'
                        : idx < 3
                          ? 'bg-[#E9E1D3] text-[#17211B]'
                          : 'text-[#8A928C]'
                    }`}
                  >
                    {idx + 1}
                  </span>
                  <TeamMonogram team={row.team} size="sm" />
                  <div className="truncate">
                    <div className="font-semibold text-sm text-[#17211B] truncate">
                      {row.team.name}
                    </div>
                    <div className="text-xs text-[#68706A]">
                      {row.wins}W–{row.losses}L ·{' '}
                      {row.avgServeWonPct > 0
                        ? `${t('Servis', 'Serve')} ${row.avgServeWonPct}%`
                        : row.team.city}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-2.5 shrink-0">
                  <span className="px-2.5 py-1 rounded-full bg-[#F2EEE4] text-[#17211B] font-mono-num font-semibold text-[11px]">
                    {row.leaguePoints} {t('poin', 'pts')}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const opp =
                        standings.find((s) => s.team.id !== row.team.id)?.team.id || 'yasika';
                      onOpenTeamScouting(row.team.id, opp);
                    }}
                    className="px-3 py-1.5 rounded-full border border-[#DCD5C7] hover:bg-[#1B4232] hover:text-white hover:border-[#1B4232] font-semibold transition-colors cursor-pointer"
                  >
                    {t('Pelajari', 'Study')}
                  </button>
                </div>
              </div>
            ))}
          </div>
        </section>

        {/* Top Players + Coach Notes */}
        <section className="lg:col-span-5 card-human rounded-3xl p-6 sm:p-7 flex flex-col justify-between gap-5">
          <div>
            <div className="flex items-end justify-between gap-3 mb-4">
              <div>
                <div className="eyebrow text-[#B84A32]">{t('Peringkat individu', 'Player ranking')}</div>
                <h2 className="font-serif-display text-xl sm:text-2xl font-semibold text-[#17211B] mt-1">
                  {activeClub
                    ? t(`Pemain ${activeClub.shortCode}`, `${activeClub.shortCode} players`)
                    : t('Pemain paling konsisten', 'Most consistent players')}
                </h2>
              </div>
              <button
                type="button"
                onClick={onOpenPlayersData}
                className="shrink-0 text-xs font-semibold text-[#1B4232] hover:underline cursor-pointer"
              >
                {t('Semua pemain →', 'All players →')}
              </button>
            </div>

            <div className="space-y-2.5">
              {scopedPlayers.length === 0 ? (
                <div className="bg-[#FAF8F4] border border-[#EAE4D9] rounded-2xl p-5 text-center text-xs text-[#68706A]">
                  {t('Belum ada pemain tercatat untuk klub ini.', 'No recorded players for this club yet.')}
                </div>
              ) : (
                scopedPlayers.map((p, idx) => {
                  const club = teamById.get(p.clubId);
                  return (
                    <div
                      key={`${p.name}-${p.clubId}`}
                      className="bg-[#FAF8F4] border border-[#EAE4D9] rounded-2xl p-3.5 flex items-center justify-between gap-2 transition-colors hover:border-[#D4C9B6]"
                    >
                      <div className="min-w-0 flex items-center gap-2.5">
                        <span
                          className={`w-5 h-5 rounded-full flex items-center justify-center font-condensed text-[11px] font-bold shrink-0 ${
                            idx === 0 ? 'bg-[#1B4232] text-[#ECC27A]' : 'bg-[#EAE4D8] text-[#525A54]'
                          }`}
                        >
                          {idx + 1}
                        </span>
                        <div className="min-w-0">
                          <div className="flex items-center gap-1.5">
                            {club && (
                              <span
                                className="w-2 h-2 rounded-full shrink-0"
                                style={{ backgroundColor: club.primaryColor }}
                              />
                            )}
                            <span className="font-semibold text-xs sm:text-sm text-[#17211B] truncate">
                              {p.name}
                            </span>
                            {p.mvpCount > 0 && (
                              <Star className="w-3.5 h-3.5 fill-[#C98A2C] text-[#C98A2C] shrink-0" />
                            )}
                          </div>
                          <div className="text-xs text-[#68706A] truncate mt-0.5">
                            {p.clubName} · {p.signatureShot}
                          </div>
                        </div>
                      </div>

                      <div className="text-right shrink-0">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-xs font-mono-num font-semibold ${
                            p.diff >= 0
                              ? 'bg-[#DCE7DF] text-[#1D402E]'
                              : 'bg-[#FBEAE5] text-[#B84A32]'
                          }`}
                        >
                          {p.diff > 0 ? `+${p.diff}` : p.diff}
                        </span>
                        <div className="text-[11px] font-mono-num text-[#68706A] mt-0.5">
                          {p.winners}W · {p.unforcedErrors}UE
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          {/* Coach Notes Summary */}
          <div className="hero-stadium rounded-2xl p-4 flex items-center justify-between gap-3">
            <CourtLinesPattern className="pointer-events-none absolute -right-16 -top-20 w-[280px] text-white/[0.08]" />
            <div className="relative flex items-center gap-3">
              <BookOpen className="w-5 h-5 text-[#ECC27A] shrink-0" />
              <div>
                <div className="text-xs font-semibold text-[#F6F3E9]">
                  {bookmarks.length}{' '}
                  {t('catatan reli disimpan pelatih', 'rally notes bookmarked by coaches')}
                </div>
                <div className="text-[11px] text-[#DCE4DA]/65 mt-0.5">
                  {t('Siap dibuka untuk diskusi ruang ganti', 'Ready for locker-room video review')}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() =>
                onOpenTeamScouting(
                  activeClub?.id || 'belio',
                  activeClub?.id === 'yasika' ? 'aubry' : 'yasika'
                )
              }
              className="relative px-3.5 py-2 rounded-full bg-[#ECC27A] text-[#17211B] hover:bg-[#F3D598] text-xs font-bold cursor-pointer shrink-0 transition-colors"
            >
              {t('Buka catatan', 'Open notes')}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
