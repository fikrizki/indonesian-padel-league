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

  return (
    <div className="space-y-8">
      {/* Warm Editorial Intro Card */}
      <section className="surface-warm rounded-3xl p-6 sm:p-9">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-2.5">
            <div className="text-xs font-semibold text-[#5B635D]">
              {activeClub
                ? t(`Catatan khusus klub · ${activeClub.homeVenue}`, `Club notebook · ${activeClub.homeVenue}`)
                : t(
                    'Musim 2026 · Okt 2026 – Jan 2027 · Jakarta & Samarinda',
                    '2026 Season · Oct 2026 – Jan 2027 · Jakarta & Samarinda'
                  )}
            </div>

            <h1 className="font-serif-display text-2xl sm:text-4xl font-semibold text-[#1E2420] tracking-tight leading-snug">
              {activeClub
                ? activeClub.name
                : t(
                    'Setiap reli direkam, agar setiap tim bisa belajar lebih tajam.',
                    'Every rally recorded, so every team can study with clarity.'
                  )}
            </h1>

            <p className="text-sm text-[#525A54] leading-relaxed">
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

          {/* Perspective Filter & Humanized Action Buttons */}
          <div className="flex flex-col gap-3 min-w-[280px] sm:min-w-[330px]">
            <div>
              <label className="block text-xs font-medium text-[#5B635D] mb-1.5">
                {t('Sudut pandang data', 'Viewing perspective')}
              </label>
              <select
                aria-label={t('Pilih sudut pandang klub', 'Choose club perspective')}
                value={selectedClubView}
                onChange={(e) => setSelectedClubView(e.target.value)}
                className="w-full bg-white text-[#1E2420] border border-[#DCD5C7] rounded-2xl px-3.5 py-2.5 text-sm font-semibold shadow-2xs"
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
            </div>

            <div className="grid grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={onStartLiveRecorder}
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl bg-[#214232] text-[#FAF8F4] hover:bg-[#183326] text-xs font-semibold transition-colors cursor-pointer"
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
                className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-2xl bg-white border border-[#DCD5C7] hover:bg-[#FAF8F4] text-[#1E2420] text-xs font-semibold transition-colors cursor-pointer"
              >
                <Activity className="w-3.5 h-3.5 text-[#214232]" />
                <span>{t('Buka catatan laga', 'Open match study')}</span>
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* 6 Calm Editorial Summary Figures */}
      <section className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3.5">
        <div className="card-human rounded-2xl p-4">
          <div className="text-xs text-[#68706A]">
            {activeClub ? t('Rekor musim ini', 'Season record') : t('Laga tercatat', 'Matches logged')}
          </div>
          <div className="font-serif-display text-2xl sm:text-3xl font-semibold text-[#1E2420] mt-1">
            {clubStandingRow
              ? `${clubStandingRow.wins}–${clubStandingRow.losses}`
              : scopedMatches.length}
          </div>
          <div className="text-xs text-[#68706A] mt-1">
            {clubStandingRow
              ? `${clubStandingRow.leaguePoints} ${t('poin liga', 'league pts')}`
              : t('Dari 10 klub peserta', 'Across 10 official clubs')}
          </div>
        </div>

        <div className="card-human rounded-2xl p-4">
          <div className="text-xs text-[#68706A]">{t('Reli dipelajari', 'Rallies studied')}</div>
          <div className="font-serif-display text-2xl sm:text-3xl font-semibold text-[#1E2420] mt-1">
            {telemetry.totalPoints.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')}
          </div>
          <div className="text-xs text-[#68706A] mt-1">
            {t('Lengkap arah & waktu', 'With placement & time')}
          </div>
        </div>

        <div className="card-human rounded-2xl p-4">
          <div className="text-xs text-[#68706A]">{t('Pukulan winner', 'Clean winners')}</div>
          <div className="font-serif-display text-2xl sm:text-3xl font-semibold text-[#216E4E] mt-1">
            {telemetry.winners}
          </div>
          <div className="text-xs text-[#68706A] mt-1 truncate">
            {t('Terbanyak:', 'Top:')}{' '}
            <span className="font-medium text-[#1E2420]">
              {telemetry.topWinnerShots[0]?.shot || 'Smash'}
            </span>
          </div>
        </div>

        <div className="card-human rounded-2xl p-4">
          <div className="text-xs text-[#68706A]">{t('Kesalahan sendiri', 'Unforced errors')}</div>
          <div className="font-serif-display text-2xl sm:text-3xl font-semibold text-[#B84A32] mt-1">
            {telemetry.unforcedErrors}
          </div>
          <div className="text-xs text-[#68706A] mt-1">
            {t('Selisih bersih', 'Net diff')}{' '}
            <strong className="text-[#1E2420]">
              {telemetry.diff > 0 ? `+${telemetry.diff}` : telemetry.diff}
            </strong>
          </div>
        </div>

        <div className="card-human rounded-2xl p-4">
          <div className="text-xs text-[#68706A]">{t('Menang saat servis', 'Won on serve')}</div>
          <div className="font-serif-display text-2xl sm:text-3xl font-semibold text-[#1E2420] mt-1">
            {telemetry.serveWinPct}%
          </div>
          <div className="text-xs text-[#68706A] mt-1">
            {t('Penguasaan servis', 'Service control')}
          </div>
        </div>

        <div className="card-human rounded-2xl p-4">
          <div className="text-xs text-[#68706A]">{t('Peluang break', 'Break conversion')}</div>
          <div className="font-serif-display text-2xl sm:text-3xl font-semibold text-[#1E2420] mt-1">
            {telemetry.bpPct}%
          </div>
          <div className="text-xs text-[#68706A] mt-1">
            {telemetry.breakLabel} {t('terkonversi', 'converted')}
          </div>
        </div>
      </section>

      {/* Match Notebooks Grid */}
      <section className="card-human rounded-3xl p-6 sm:p-7">
        <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
          <div>
            <h2 className="font-serif-display text-xl font-semibold text-[#1E2420]">
              {t('Catatan pertandingan terbaru', 'Recent match notebooks')}
            </h2>
            <p className="text-xs sm:text-sm text-[#68706A] mt-0.5">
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
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#214232] text-[#FAF8F4] text-xs font-semibold hover:bg-[#193326] cursor-pointer"
            >
              <span>
                {t(`Pelajari lawan untuk ${activeClub.shortCode}`, `Scout opponents for ${activeClub.shortCode}`)}
              </span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {scopedMatches.slice(0, 6).map((m) => {
            const comp = computePeriodTeamComparison(m, 'ALL');
            const isReferenceMatch = m.id === 'ab139ee9-da71-436d-8597-8f6bb97b278b';
            return (
              <div
                key={m.id}
                onClick={() => onOpenMatchAnalysis(m.id)}
                className={`rounded-2xl border p-5 transition-all cursor-pointer flex flex-col justify-between gap-4 hover:-translate-y-0.5 ${
                  isReferenceMatch
                    ? 'bg-[#F8F4EC] border-[#C9BFA9]'
                    : 'bg-[#FCFBF9] border-[#E8E2D8] hover:bg-[#F5F1E8]'
                }`}
              >
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between gap-2 text-xs text-[#68706A]">
                    <span className="flex items-center gap-2 font-medium">
                      <span>
                        {m.round} · {m.fixture}
                      </span>
                      {m.videoUrl && (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FBEAE5] text-[#B84A32] text-[10px] font-semibold">
                          <Tv className="w-2.5 h-2.5" /> YouTube
                        </span>
                      )}
                    </span>
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        m.status === 'LIVE'
                          ? 'bg-[#FBEAE5] text-[#B84A32]'
                          : 'bg-[#EFEAE0] text-[#4A524C]'
                      }`}
                    >
                      {m.status === 'LIVE'
                        ? t('Sedang berlangsung', 'Live')
                        : `${m.points.length} ${t('poin', 'pts')}`}
                    </span>
                  </div>

                  <div className="font-heading font-bold text-sm sm:text-base text-[#1E2420] leading-snug pt-0.5">
                    {m.homeTeamName}{' '}
                    <span className="text-[#88908A] font-normal text-xs mx-0.5">vs</span>{' '}
                    {m.awayTeamName}
                  </div>
                  <div className="text-xs text-[#68706A]">
                    {m.category} · {m.venue}
                  </div>
                </div>

                <div className="pt-3 border-t border-[#EAE4D9] flex items-center justify-between text-xs">
                  <span className="font-mono-num font-semibold text-[#1E2420]">
                    {m.sets.map((s) => `${s.homeGames}–${s.awayGames}`).join(', ')}
                  </span>
                  <span className="inline-flex items-center gap-1 font-semibold text-[#214232]">
                    {t('Baca analisa', 'Read study')} ({comp.pointsWon.home}–{comp.pointsWon.away})
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Winning Strokes & Error Habits Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Winning Shots */}
        <section className="card-human rounded-3xl p-6 sm:p-7">
          <div className="mb-5">
            <h2 className="font-serif-display text-lg font-semibold text-[#1E2420]">
              {t('Pukulan yang paling sering menghasilkan poin', 'Most productive winning strokes')}
            </h2>
            <p className="text-xs text-[#68706A] mt-0.5">
              {activeClub
                ? t(`Senjata andalan ${activeClub.name} sepanjang rekaman laga.`, `Primary point finishers for ${activeClub.name}.`)
                : t('Teknik pukulan penutup reli terbanyak di seluruh pertandingan liga.', 'Top rally-finishing shots across all recorded league matches.')}
            </p>
          </div>

          <div className="space-y-3.5">
            {telemetry.topWinnerShots.map((item) => {
              const max = Math.max(1, telemetry.topWinnerShots[0]?.count || 1);
              const share = Math.round((item.count / Math.max(1, telemetry.winners)) * 100);
              return (
                <div key={item.shot}>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="font-semibold text-[#1E2420]">{item.shot}</span>
                    <span className="text-[#525A54]">
                      <strong className="text-[#216E4E] font-mono-num">{item.count}</strong> · {share}%
                    </span>
                  </div>
                  <div className="h-2 bg-[#EFEAE0] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#214232] rounded-full transition-all"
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
          <div>
            <h2 className="font-serif-display text-lg font-semibold text-[#1E2420]">
              {t('Kemana poin biasanya hilang?', 'Where are points usually lost?')}
            </h2>
            <p className="text-xs text-[#68706A] mt-0.5">
              {t(
                ' Pola arah bola mati dan pukulan yang paling rawan menghasilkan kesalahan sendiri.',
                'Ball-out tendencies and strokes most prone to unforced errors.'
              )}
            </p>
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
                    className="bg-[#FAF5F2] border border-[#EEDAD2] rounded-2xl p-3.5"
                  >
                    <div className="text-[11px] font-medium text-[#8C3B28] truncate">
                      {formatErrorReason(dir)}
                    </div>
                    <div className="font-serif-display text-2xl font-semibold text-[#B84A32] mt-1">
                      {count}
                    </div>
                    <div className="text-[11px] text-[#9E5B4B]">{pct}%</div>
                  </div>
                );
              })}
          </div>

          <div className="space-y-2.5 pt-1">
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
                  <div className="h-1.5 bg-[#EFEAE0] rounded-full overflow-hidden">
                    <div
                      className="h-full bg-[#C85A32] rounded-full"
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
          <div className="flex items-center justify-between mb-4">
            <div>
              <h2 className="font-serif-display text-lg font-semibold text-[#1E2420]">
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
              className="text-xs font-semibold text-[#214232] hover:underline cursor-pointer"
            >
              {t('Lihat klasemen lengkap →', 'Full standings →')}
            </button>
          </div>

          <div className="divide-y divide-[#EFEAE0]">
            {standings.map((row, idx) => (
              <div
                key={row.team.id}
                className="py-3 flex items-center justify-between gap-3 text-xs"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-6 text-center font-serif-display font-semibold text-sm text-[#68706A] shrink-0">
                    {idx + 1}
                  </span>
                  <div className="truncate">
                    <div className="font-semibold text-sm text-[#1E2420] truncate">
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
                  <span className="px-2.5 py-1 rounded-full bg-[#F3EFE7] text-[#1E2420] font-mono-num font-semibold">
                    {row.leaguePoints} {t('poin', 'pts')}
                  </span>
                  <button
                    type="button"
                    onClick={() => {
                      const opp =
                        standings.find((s) => s.team.id !== row.team.id)?.team.id || 'yasika';
                      onOpenTeamScouting(row.team.id, opp);
                    }}
                    className="px-3 py-1.5 rounded-full border border-[#DCD5C7] hover:bg-[#214232] hover:text-white hover:border-[#214232] font-semibold transition-colors cursor-pointer"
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
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif-display text-lg font-semibold text-[#1E2420]">
                {activeClub
                  ? t(`Pemain ${activeClub.shortCode}`, `${activeClub.shortCode} players`)
                  : t('Pemain paling konsisten', 'Most consistent players')}
              </h2>
              <button
                type="button"
                onClick={onOpenPlayersData}
                className="text-xs font-semibold text-[#214232] hover:underline cursor-pointer"
              >
                {t('Semua pemain →', 'All players →')}
              </button>
            </div>

            <div className="space-y-2.5">
              {scopedPlayers.map((p, idx) => (
                <div
                  key={`${p.name}-${p.clubId}`}
                  className="bg-[#FAF8F4] border border-[#EAE4D9] rounded-2xl p-3.5 flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span className="font-mono-num text-xs text-[#68706A]">{idx + 1}.</span>
                      <span className="font-semibold text-xs sm:text-sm text-[#1E2420] truncate">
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
              ))}
            </div>
          </div>

          {/* Coach Notes Summary */}
          <div className="surface-warm rounded-2xl p-4 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <BookOpen className="w-5 h-5 text-[#214232] shrink-0" />
              <div>
                <div className="text-xs font-semibold text-[#1E2420]">
                  {bookmarks.length}{' '}
                  {t('catatan reli disimpan pelatih', 'rally notes bookmarked by coaches')}
                </div>
                <div className="text-xs text-[#68706A]">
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
              className="px-3.5 py-1.5 rounded-full bg-[#214232] text-[#FAF8F4] text-xs font-semibold cursor-pointer shrink-0"
            >
              {t('Buka catatan', 'Open notes')}
            </button>
          </div>
        </section>
      </div>
    </div>
  );
};
