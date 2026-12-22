import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Check,
  ChevronDown,
  ChevronUp,
  Download,
  ExternalLink,
  Film,
  Filter,
  Link2,
  Play,
  Star,
  Tv,
  Upload,
} from 'lucide-react';
import {
  CORE_DIRECTIONAL_ERRORS,
  ERROR_DIRECTIONS,
  SHOT_TYPES,
  type ClubTeam,
  type CoachStudyBookmark,
  type CourtSlot,
  type MatchPeriod,
  type MatchPointEvent,
  type MatchRecord,
  type PointOutcome,
  type ShotType,
} from '../types/padel';
import {
  computePeriodTeamComparison,
  computePlayerMatchStats,
  filterPointsByPeriod,
} from '../utils/analyticsEngine';
import { PerformanceEvolutionChart } from './PerformanceEvolutionChart';
import { ShareStats } from './ShareStats';
import { PadelCourtVisualizer } from './PadelCourtVisualizer';
import {
  buildYouTubeEmbedUrl,
  buildYouTubeTimestampWatchUrl,
  parseYouTubeUrl,
} from '../utils/youtubeUtils';
import { useLanguage } from '../i18n/LanguageContext';

interface MatchAnalyzerViewProps {
  matches: MatchRecord[];
  selectedMatchId: string;
  onSelectMatchId: (id: string) => void;
  teams: ClubTeam[];
  bookmarks: CoachStudyBookmark[];
  onAddBookmark: (bm: Omit<CoachStudyBookmark, 'id' | 'createdAt'>) => void;
  /** False for matches this visitor can only read. */
  canEditVideo: (matchId: string) => boolean;
  onUpdateMatchVideoUrl: (matchId: string, videoUrl: string | undefined) => void;
  onJumpToTeamScouting: (homeTeamId: string, awayTeamId: string) => void;
}

export const MatchAnalyzerView: React.FC<MatchAnalyzerViewProps> = ({
  matches,
  selectedMatchId,
  onSelectMatchId,
  teams,
  bookmarks,
  onAddBookmark,
  canEditVideo,
  onUpdateMatchVideoUrl,
  onJumpToTeamScouting,
}) => {
  const { t, formatOutcome, formatErrorReason, formatBookmarkTag } = useLanguage();

  const match = useMemo(
    () => matches.find((m) => m.id === selectedMatchId) || matches[0],
    [matches, selectedMatchId]
  );

  const [evolutionPeriod, setEvolutionPeriod] = useState<MatchPeriod>('ALL');
  const [statsPeriod, setStatsPeriod] = useState<MatchPeriod>('ALL');
  const [selectedSlotFilter, setSelectedSlotFilter] = useState<CourtSlot | 'ALL'>('ALL');
  const [outcomeFilter, setOutcomeFilter] = useState<'ALL' | PointOutcome>('ALL');
  const [shotFilter, setShotFilter] = useState<ShotType | 'ALL'>('ALL');
  const [onlyBreakPoints, setOnlyBreakPoints] = useState(false);

  const [courtMode, setCourtMode] = useState<'SHOT_MAP' | 'HEATMAP' | 'REPLAY'>('SHOT_MAP');
  const [selectedPoint, setSelectedPoint] = useState<MatchPointEvent | null>(null);

  const [showShotStats, setShowShotStats] = useState(true);
  const [showAllPoints, setShowAllPoints] = useState(false);
  const [copiedLink, setCopiedLink] = useState(false);

  const [localVideoUrl, setLocalVideoUrl] = useState<string | null>(null);
  const [localVideoName, setLocalVideoName] = useState<string>('');
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [youtubeUrlDraft, setYoutubeUrlDraft] = useState<string>(match.videoUrl || '');
  const [youtubeSeekSec, setYoutubeSeekSec] = useState<number | null>(null);
  const [youtubeAutoplay, setYoutubeAutoplay] = useState<boolean>(false);

  useEffect(() => {
    setYoutubeUrlDraft(match.videoUrl || '');
    setYoutubeSeekSec(null);
    setYoutubeAutoplay(false);
  }, [match.id, match.videoUrl]);

  const parsedYouTube = useMemo(() => parseYouTubeUrl(match.videoUrl), [match.videoUrl]);

  const [bookmarkingPoint, setBookmarkingPoint] = useState<MatchPointEvent | null>(null);
  const [bmTeamId, setBmTeamId] = useState<string>(match.homeTeamId);
  const [bmTag, setBmTag] = useState<CoachStudyBookmark['tag']>('Pola Serangan');
  const [bmNote, setBmNote] = useState<string>('');

  const playerStats = useMemo(() => computePlayerMatchStats(match, 'ALL'), [match]);
  const teamStats = useMemo(
    () => computePeriodTeamComparison(match, statsPeriod),
    [match, statsPeriod]
  );

  const anyForcedErrorsInMatch = useMemo(
    () => match.points.some((p) => p.outcome === 'FORCED_ERROR'),
    [match.points]
  );

  const setColumns = [1, 2, 3, 4, 5].slice(0, Math.max(3, match.sets.length));
  const hasSet3 = useMemo(() => match.points.some((p) => p.setNumber === 3), [match.points]);

  const filteredPoints = useMemo(() => {
    let pts = filterPointsByPeriod(match.points, statsPeriod);
    if (selectedSlotFilter !== 'ALL') {
      pts = pts.filter((p) => p.actingSlot === selectedSlotFilter);
    }
    if (outcomeFilter !== 'ALL') {
      pts = pts.filter((p) => p.outcome === outcomeFilter);
    }
    if (shotFilter !== 'ALL') {
      pts = pts.filter((p) => p.shotType === shotFilter);
    }
    if (onlyBreakPoints) {
      pts = pts.filter((p) => p.isBreakPoint);
    }
    return pts;
  }, [match.points, statsPeriod, selectedSlotFilter, outcomeFilter, shotFilter, onlyBreakPoints]);

  const reversePoints = useMemo(() => [...filteredPoints].reverse(), [filteredPoints]);
  const visibleLogPoints = showAllPoints ? reversePoints : reversePoints.slice(0, 6);

  const errorDirectionComparison = useMemo(() => {
    const home: Record<string, number> = {};
    const away: Record<string, number> = {};
    for (const d of ERROR_DIRECTIONS) {
      home[d] = 0;
      away[d] = 0;
    }
    for (const p of filterPointsByPeriod(match.points, statsPeriod)) {
      if (p.outcome !== 'WINNER' && p.errorDirection) {
        if (p.actingSide === 'HOME') home[p.errorDirection] = (home[p.errorDirection] || 0) + 1;
        else away[p.errorDirection] = (away[p.errorDirection] || 0) + 1;
      }
    }
    return { home, away };
  }, [match.points, statsPeriod]);

  const handleCopyMatchLink = () => {
    const url = `${window.location.origin}${window.location.pathname}?match=${match.id}`;
    navigator.clipboard?.writeText(url).catch(() => {});
    setCopiedLink(true);
    setTimeout(() => setCopiedLink(false), 2800);
  };

  const handleExportMatchCsv = () => {
    const headers = [
      'PointIndex',
      'OfficialLogNo',
      'Timestamp',
      'Set',
      'Game',
      'ScoreBefore',
      'Server',
      'BreakPoint',
      'ActingPlayer',
      'ActingSide',
      'Outcome',
      'PointWinner',
      'ShotType',
      'ErrorDirection',
      'RallyLength',
      'FromX',
      'FromY',
      'ToX',
      'ToY',
    ];
    const rows = match.points.map((pt) => [
      pt.pointIndex,
      `#${pt.displayNumber}`,
      pt.timestamp,
      pt.setNumber,
      pt.gameNumber,
      pt.homePointScoreBefore !== undefined && pt.awayPointScoreBefore !== undefined
        ? `${pt.homePointScoreBefore}-${pt.awayPointScoreBefore}`
        : '',
      pt.serverSlot ? `"${match.players[pt.serverSlot].name}"` : pt.servingSide,
      pt.isBreakPoint ? 'YES' : 'NO',
      `"${match.players[pt.actingSlot].name}"`,
      pt.actingSide,
      pt.outcome,
      pt.pointWinnerSide,
      `"${pt.shotType}"`,
      pt.errorDirection || '',
      pt.rallyLength ?? '',
      pt.coords?.fromX ?? '',
      pt.coords?.fromY ?? '',
      pt.coords?.toX ?? '',
      pt.coords?.toY ?? '',
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `ipl-stats-${match.homeTeamId}-vs-${match.awayTeamId}.csv`;
    link.click();
  };

  const handleInspectPointOnCourt = (pt: MatchPointEvent) => {
    setSelectedPoint(pt);
    setCourtMode('REPLAY');
    if (parsedYouTube) {
      setYoutubeSeekSec(pt.videoSeconds);
      setYoutubeAutoplay(true);
    }
    if (videoRef.current && localVideoUrl) {
      const targetSec = Math.min(
        videoRef.current.duration || pt.videoSeconds,
        Math.max(0, pt.videoSeconds % Math.max(60, videoRef.current.duration || 3600))
      );
      videoRef.current.currentTime = targetSec;
      videoRef.current.play().catch(() => {});
    }
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const objUrl = URL.createObjectURL(file);
    setLocalVideoUrl(objUrl);
    setLocalVideoName(file.name);
  };

  const matchWinnerSide: 'HOME' | 'AWAY' = useMemo(() => {
    let hS = 0;
    let aS = 0;
    for (const s of match.sets) {
      if (s.homeGames > s.awayGames) hS++;
      else if (s.awayGames > s.homeGames) aS++;
    }
    return hS >= aS ? 'HOME' : 'AWAY';
  }, [match.sets]);

  const servingPlayer = match.players[match.currentServerSlot];

  const renderStatComparisonRow = (
    label: string,
    homeDisplay: string | number,
    awayDisplay: string | number,
    homeNumeric: number,
    awayNumeric: number,
    invertBetter = false,
    subHint?: string
  ) => {
    const homeWins = invertBetter ? homeNumeric < awayNumeric : homeNumeric > awayNumeric;
    const awayWins = invertBetter ? awayNumeric < homeNumeric : awayNumeric > homeNumeric;

    return (
      <div className="grid grid-cols-[1fr_auto_1fr] items-center py-3.5 border-b border-[#F0EBE1] last:border-b-0">
        <div className="flex justify-start">
          <span
            className={`inline-flex items-center justify-center font-semibold text-sm transition-all ${
              homeWins
                ? 'bg-[#214232] text-[#FAF8F4] px-3.5 py-1 rounded-full min-w-[44px]'
                : 'text-[#1E2420] px-1.5 py-1'
            }`}
          >
            {homeDisplay}
          </span>
        </div>

        <div className="text-center px-3">
          <div className="text-xs font-medium text-[#525A54]">{label}</div>
          {subHint && <div className="text-[10px] text-[#88908A]">{subHint}</div>}
        </div>

        <div className="flex justify-end">
          <span
            className={`inline-flex items-center justify-center font-semibold text-sm transition-all ${
              awayWins
                ? 'bg-[#214232] text-[#FAF8F4] px-3.5 py-1 rounded-full min-w-[44px]'
                : 'text-[#1E2420] px-1.5 py-1'
            }`}
          >
            {awayDisplay}
          </span>
        </div>
      </div>
    );
  };

  const mostFrequentHomeErr = useMemo(() => {
    const sorted = Object.entries(errorDirectionComparison.home).sort((a, b) => b[1] - a[1]);
    return sorted[0] && sorted[0][1] > 0
      ? (sorted[0][0] as (typeof ERROR_DIRECTIONS)[number])
      : undefined;
  }, [errorDirectionComparison.home]);

  return (
    <div className="space-y-7">
      {/* Match Notebook Switcher */}
      <div className="card-human rounded-2xl p-4">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-3 px-1">
          <span className="text-xs font-medium text-[#68706A]">
            {t(
              `Pilih catatan pertandingan (${matches.length} laga tersimpan)`,
              `Switch match notebook (${matches.length} recorded matches)`
            )}
          </span>
          <button
            type="button"
            onClick={() => onJumpToTeamScouting(match.homeTeamId, match.awayTeamId)}
            className="text-xs font-semibold text-[#214232] hover:underline inline-flex items-center gap-1 cursor-pointer"
          >
            <span>
              {t('Bandingkan kedua klub di ruang studi', 'Compare both clubs in scouting room')}
            </span>
            <ArrowRight className="w-3.5 h-3.5" />
          </button>
        </div>

        <div className="flex gap-2.5 overflow-x-auto pb-1">
          {matches.map((m) => {
            const active = m.id === match.id;
            const scoreStr = m.sets.map((s) => `${s.homeGames}–${s.awayGames}`).join(', ');
            return (
              <button
                key={m.id}
                type="button"
                onClick={() => {
                  onSelectMatchId(m.id);
                  setSelectedPoint(null);
                  setSelectedSlotFilter('ALL');
                }}
                className={`shrink-0 text-left px-4 py-2.5 rounded-2xl border transition-all cursor-pointer ${
                  active
                    ? 'bg-[#214232] text-[#FAF8F4] border-[#214232]'
                    : 'bg-[#FAF8F4] text-[#1E2420] border-[#E8E2D8] hover:bg-[#F2EDE4]'
                }`}
              >
                <div className="flex items-center gap-2 text-[11px] opacity-80">
                  <span>
                    {[m.round, m.fixture].filter(Boolean).join(' · ')}
                  </span>
                  {m.videoUrl && (
                    <span className="px-1.5 py-0.2 rounded-full bg-[#C85A32] text-white text-[9px] font-semibold">
                      YouTube
                    </span>
                  )}
                  {m.status === 'LIVE' && (
                    <span className="px-1.5 py-0.2 rounded-full bg-[#C85A32] text-white text-[9px] font-semibold">
                      Live
                    </span>
                  )}
                </div>
                <div className="text-xs font-semibold mt-0.5 whitespace-nowrap">
                  {m.homeTeamName} vs {m.awayTeamName}
                </div>
                <div
                  className={`text-[11px] font-mono-num mt-0.5 ${
                    active ? 'text-[#DCE7DF]' : 'text-[#68706A]'
                  }`}
                >
                  {scoreStr} · {m.points.length} {t('poin', 'pts')}
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Match Header & Scoreboard */}
      <section className="card-human rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 mb-6">
          <div className="space-y-1.5">
            <div className="text-xs font-medium text-[#68706A]">
              {[match.competition, match.round, match.fixture, match.matchLabel].filter(Boolean).join(' · ')}
            </div>
            <h1 className="font-serif-display text-2xl sm:text-3xl font-semibold text-[#1E2420] leading-snug">
              {match.homeTeamName}{' '}
              <span className="text-[#88908A] font-normal text-xl mx-1">vs</span>{' '}
              {match.awayTeamName}
            </h1>
            <div className="text-xs sm:text-sm text-[#525A54] flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-semibold text-[#214232]">{match.category}</span>
              {match.venue && (
                <>
                  <span>·</span>
                  <span>{match.venue}</span>
                </>
              )}
              {match.session && (
                <>
                  <span>·</span>
                  <span>{match.session}</span>
                </>
              )}
              <span>·</span>
              <span className="text-[#68706A]">
                {t('Pencatat:', 'Scorer:')} <strong>{match.officialScorer}</strong>
              </span>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {parsedYouTube && (
              <a
                href={parsedYouTube.canonicalWatchUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#FBEAE5] text-[#B84A32] hover:bg-[#F6DAD1] transition-colors"
              >
                <Tv className="w-3.5 h-3.5" /> YouTube
              </a>
            )}

            <span
              className={`px-3 py-1.5 rounded-full text-xs font-semibold ${
                match.status === 'LIVE'
                  ? 'bg-[#FBEAE5] text-[#B84A32]'
                  : 'bg-[#F3EFE7] text-[#525A54]'
              }`}
            >
              {match.status === 'LIVE'
                ? t('Sedang berlangsung', 'Live')
                : t('Selesai', 'Finished')}
            </span>

            <ShareStats
              match={match}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold bg-[#214232] text-[#FAF8F4] hover:bg-[#183326] transition-colors cursor-pointer"
            />

            <button
              type="button"
              onClick={handleCopyMatchLink}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer ${
                copiedLink
                  ? 'bg-[#DCE7DF] text-[#1D402E] border-[#B8D0C0]'
                  : 'bg-white text-[#1E2420] border-[#DCD5C7] hover:bg-[#FAF8F4]'
              }`}
            >
              {copiedLink ? <Check className="w-3.5 h-3.5" /> : <Link2 className="w-3.5 h-3.5" />}
              {copiedLink ? t('Tautan disalin', 'Link copied') : t('Salin tautan', 'Copy link')}
            </button>

            <button
              type="button"
              onClick={handleExportMatchCsv}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-semibold border border-[#DCD5C7] bg-white text-[#1E2420] hover:bg-[#FAF8F4] transition-colors cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> CSV
            </button>
          </div>
        </div>

        {/* Clean Humanized Set Scoreboard */}
        <div className="overflow-x-auto rounded-2xl border border-[#E8E2D8]">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FAF8F4] border-b border-[#E8E2D8] text-xs font-medium text-[#68706A]">
                <th className="py-3 px-4 sm:px-5">{t('Tim', 'Team')}</th>
                {setColumns.map((sNum) => (
                  <th key={sNum} className="py-3 px-4 text-center w-20">Set {sNum}</th>
                ))}
                <th className="py-3 px-5 text-center w-24 bg-[#214232] text-[#FAF8F4]">
                  {t('Poin', 'Point')}
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EBE1] text-sm font-semibold">
              <tr className={matchWinnerSide === 'HOME' ? 'bg-[#FCFBF8]' : 'bg-white'}>
                <td className="py-3.5 px-4 sm:px-5 flex items-center gap-2.5">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      servingPlayer.side === 'HOME' ? 'bg-[#216E4E]' : 'bg-transparent'
                    }`}
                  />
                  <span className="text-[#1E2420]">{match.homeTeamName}</span>
                </td>
                {setColumns.map((sNum) => {
                  const s = match.sets.find((x) => x.setNumber === sNum);
                  const wonSet = s && s.homeGames > s.awayGames;
                  return (
                    <td
                      key={sNum}
                      className={`py-3.5 px-4 text-center font-serif-display text-lg ${
                        wonSet ? 'text-[#214232] font-semibold' : 'text-[#88908A]'
                      }`}
                    >
                      {s ? s.homeGames : '—'}
                    </td>
                  );
                })}
                <td className="py-3.5 px-5 text-center font-mono-num text-base bg-[#F3EFE7] text-[#1E2420]">
                  {match.currentPointScore.home}
                </td>
              </tr>

              <tr className={matchWinnerSide === 'AWAY' ? 'bg-[#FCFBF8]' : 'bg-white'}>
                <td className="py-3.5 px-4 sm:px-5 flex items-center gap-2.5">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${
                      servingPlayer.side === 'AWAY' ? 'bg-[#216E4E]' : 'bg-transparent'
                    }`}
                  />
                  <span className="text-[#1E2420]">{match.awayTeamName}</span>
                </td>
                {setColumns.map((sNum) => {
                  const s = match.sets.find((x) => x.setNumber === sNum);
                  const wonSet = s && s.awayGames > s.homeGames;
                  return (
                    <td
                      key={sNum}
                      className={`py-3.5 px-4 text-center font-serif-display text-lg ${
                        wonSet ? 'text-[#214232] font-semibold' : 'text-[#88908A]'
                      }`}
                    >
                      {s ? s.awayGames : '—'}
                    </td>
                  );
                })}
                <td className="py-3.5 px-5 text-center font-mono-num text-base bg-[#F3EFE7] text-[#1E2420]">
                  {match.currentPointScore.away}
                </td>
              </tr>
            </tbody>
          </table>
          <div className="bg-[#FAF8F4] px-4 sm:px-5 py-2.5 border-t border-[#E8E2D8] flex flex-wrap items-center justify-between gap-2 text-xs text-[#68706A]">
            <span>
              {t('Giliran servis:', 'Serving:')}{' '}
              <strong className="text-[#1E2420]">
                {servingPlayer.name} ({servingPlayer.courtSideLabel})
              </strong>
            </span>
            <span>
              {match.points.length} {t('poin tercatat', 'points logged')}
              {teamStats.hasRallyLengthData && (
                <>
                  {' '}
                  · {t('Rata-rata reli', 'Avg rally')} <strong>{teamStats.avgRallyLength}</strong>{' '}
                  {t('pukulan', 'shots')}
                </>
              )}
            </span>
          </div>
        </div>
      </section>

      {/* Warm Sand Analytical Section (Players + Evolution + Stats) */}
      <section className="surface-warm rounded-3xl p-5 sm:p-8 space-y-8">
        <div>
          <div className="flex items-center justify-between mb-3">
            <h2 className="font-serif-display text-lg font-semibold text-[#1E2420]">
              {t('Kontribusi keempat pemain di lapangan', 'Players on court')}
            </h2>
            {selectedSlotFilter !== 'ALL' && (
              <button
                type="button"
                onClick={() => setSelectedSlotFilter('ALL')}
                className="text-xs font-semibold text-[#214232] bg-white px-3.5 py-1 rounded-full border border-[#DCD5C7] cursor-pointer"
              >
                {t('Tampilkan semua pemain', 'Show all players')} (
                {match.players[selectedSlotFilter].shortName}) ✕
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {(['HOME_RIGHT', 'HOME_LEFT', 'AWAY_LEFT', 'AWAY_RIGHT'] as CourtSlot[]).map((slot) => {
              const ps = playerStats[slot];
              const isFiltered = selectedSlotFilter === slot;
              return (
                <div
                  key={slot}
                  onClick={() => setSelectedSlotFilter((prev) => (prev === slot ? 'ALL' : slot))}
                  style={{ borderLeftColor: ps.color }}
                  className={`card-human rounded-2xl border-l-4 p-5 transition-all cursor-pointer hover:-translate-y-0.5 ${
                    isFiltered ? 'ring-2 ring-[#214232]' : ''
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2">
                        <span
                          className="w-2.5 h-2.5 rounded-full inline-block shrink-0"
                          style={{ backgroundColor: ps.color }}
                        />
                        <h3 className="font-semibold text-base text-[#1E2420]">{ps.name}</h3>
                      </div>
                      <div className="text-xs text-[#68706A] mt-0.5">
                        {ps.courtSideLabel}
                      </div>
                    </div>

                    <span className="text-[11px] font-medium px-2.5 py-0.5 rounded-full bg-[#F3EFE7] text-[#525A54]">
                      {t('Distribusi bola', 'Ball share')} {ps.involvementShare}%
                    </span>
                  </div>

                  <div className="mt-3 mb-4 flex items-center gap-3">
                    <span className="font-serif-display text-4xl leading-none font-semibold text-[#1E2420]">
                      {ps.diff > 0 ? `+${ps.diff}` : ps.diff}
                    </span>
                    {ps.isMvp && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#FDF4E3] border border-[#E9D3A7] text-[#9A6B19] text-xs font-semibold">
                        <Star className="w-3 h-3 fill-[#C98A2C] text-[#C98A2C]" /> MVP
                      </span>
                    )}
                  </div>

                  <div
                    className={`grid ${
                      anyForcedErrorsInMatch ? 'grid-cols-3' : 'grid-cols-2'
                    } gap-2`}
                  >
                    <div>
                      <div className="text-lg font-semibold text-[#216E4E] leading-tight">
                        {ps.winners}
                      </div>
                      <div className="text-[11px] text-[#68706A]">
                        {t('Winner', 'Winners')}
                      </div>
                    </div>
                    {anyForcedErrorsInMatch && (
                      <div>
                        <div className="text-lg font-semibold text-[#2B6CB0] leading-tight">
                          {ps.forcedErrorsInduced}
                        </div>
                        <div className="text-[11px] text-[#68706A]">
                          {t('Tekanan lawan', 'Forced gen')}
                        </div>
                      </div>
                    )}
                    <div>
                      <div className="text-lg font-semibold text-[#B84A32] leading-tight">
                        {ps.unforcedErrors}
                      </div>
                      <div className="text-[11px] text-[#68706A]">
                        {t('Salah sendiri', 'Unforced err')}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* 2-Column Evolution + Stats */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          <PerformanceEvolutionChart
            match={match}
            period={evolutionPeriod}
            onPeriodChange={setEvolutionPeriod}
            onSelectPoint={handleInspectPointOnCourt}
          />

          <div className="flex flex-col">
            <h2 className="font-serif-display text-lg font-semibold text-[#1E2420] mb-3">
              {t('Perbandingan angka kedua pasangan', 'Match statistics')}
            </h2>

            <div className="card-human rounded-2xl p-5 flex-1 flex flex-col justify-between">
              <div>
                <div className="mb-4">
                  <div
                    role="tablist"
                    aria-label="Stats period"
                    className="inline-flex items-center bg-[#F3EFE7] p-1 rounded-full border border-[#E5DFD3]"
                  >
                    {(
                      [
                        { key: 'ALL', label: t('Semua set', 'Whole match') },
                        { key: 'SET_1', label: 'Set 1' },
                        { key: 'SET_2', label: 'Set 2' },
                        ...(hasSet3 ? [{ key: 'SET_3', label: 'Set 3' }] : []),
                      ] as Array<{ key: MatchPeriod; label: string }>
                    ).map((opt) => (
                      <button
                        key={opt.key}
                        type="button"
                        onClick={() => setStatsPeriod(opt.key)}
                        className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                          statsPeriod === opt.key
                            ? 'bg-white text-[#1E2420] shadow-xs'
                            : 'text-[#68706A] hover:text-[#1E2420]'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3 pb-3.5 mb-1 border-b border-[#F0EBE1] text-xs font-medium text-[#3E4640]">
                  <div className="space-y-1">
                    {(['HOME_LEFT', 'HOME_RIGHT'] as CourtSlot[]).map((sl) => (
                      <div key={sl} className="flex items-center gap-2 truncate">
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: match.players[sl].color }}
                        />
                        <span className="truncate">{match.players[sl].name}</span>
                      </div>
                    ))}
                  </div>
                  <div className="space-y-1 text-right">
                    {(['AWAY_LEFT', 'AWAY_RIGHT'] as CourtSlot[]).map((sl) => (
                      <div key={sl} className="flex items-center justify-end gap-2 truncate">
                        <span className="truncate">{match.players[sl].name}</span>
                        <span
                          className="w-2.5 h-2.5 rounded-full shrink-0"
                          style={{ backgroundColor: match.players[sl].color }}
                        />
                      </div>
                    ))}
                  </div>
                </div>

                <div>
                  {renderStatComparisonRow(
                    t('Total poin dimenangkan', 'Points won'),
                    teamStats.pointsWon.home,
                    teamStats.pointsWon.away,
                    teamStats.pointsWon.home,
                    teamStats.pointsWon.away
                  )}
                  {renderStatComparisonRow(
                    t('Pukulan winner', 'Winners'),
                    teamStats.winners.home,
                    teamStats.winners.away,
                    teamStats.winners.home,
                    teamStats.winners.away
                  )}
                  {renderStatComparisonRow(
                    t('Kesalahan sendiri', 'Unforced errors'),
                    teamStats.unforcedErrors.home,
                    teamStats.unforcedErrors.away,
                    teamStats.unforcedErrors.home,
                    teamStats.unforcedErrors.away,
                    true
                  )}
                  {renderStatComparisonRow(
                    t('Selisih bersih (Diff)', 'Net differential'),
                    teamStats.diff.home > 0 ? `+${teamStats.diff.home}` : teamStats.diff.home,
                    teamStats.diff.away > 0 ? `+${teamStats.diff.away}` : teamStats.diff.away,
                    teamStats.diff.home,
                    teamStats.diff.away
                  )}
                  {renderStatComparisonRow(
                    t('Poin menang saat servis', 'Points won on serve'),
                    `${teamStats.pointsWonOnServePct.home}%`,
                    `${teamStats.pointsWonOnServePct.away}%`,
                    teamStats.pointsWonOnServePct.home,
                    teamStats.pointsWonOnServePct.away,
                    false,
                    `${teamStats.pointsWonOnServePct.homeRaw} vs ${teamStats.pointsWonOnServePct.awayRaw}`
                  )}
                  {renderStatComparisonRow(
                    t('Game servis diamankan', 'Service games won'),
                    teamStats.serviceGamesWon.homeLabel,
                    teamStats.serviceGamesWon.awayLabel,
                    teamStats.serviceGamesWon.homeWon,
                    teamStats.serviceGamesWon.awayWon
                  )}
                  {renderStatComparisonRow(
                    t('Konversi break point', 'Break points'),
                    teamStats.breakPoints.homeLabel,
                    teamStats.breakPoints.awayLabel,
                    teamStats.breakPoints.homeConv,
                    teamStats.breakPoints.awayConv
                  )}
                  {teamStats.hasServeAttemptData &&
                    renderStatComparisonRow(
                      t('Servis pertama masuk', '1st serve in %'),
                      `${teamStats.firstServeInPct.home}%`,
                      `${teamStats.firstServeInPct.away}%`,
                      teamStats.firstServeInPct.home,
                      teamStats.firstServeInPct.away,
                      false,
                      `${t('Menang 1st srv:', '1st srv won:')} ${teamStats.firstServeWonPct.home}% vs ${teamStats.firstServeWonPct.away}%`
                    )}
                  {(teamStats.forcedErrorsWon.home > 0 || teamStats.forcedErrorsWon.away > 0) &&
                    renderStatComparisonRow(
                      t('Poin dari tekanan (Forced)', 'Forced errors won'),
                      teamStats.forcedErrorsWon.home,
                      teamStats.forcedErrorsWon.away,
                      teamStats.forcedErrorsWon.home,
                      teamStats.forcedErrorsWon.away
                    )}
                  {(teamStats.aces.home > 0 ||
                    teamStats.aces.away > 0 ||
                    teamStats.doubleFaults.home > 0 ||
                    teamStats.doubleFaults.away > 0) &&
                    renderStatComparisonRow(
                      'Ace / Double Fault',
                      `${teamStats.aces.home}A / ${teamStats.doubleFaults.home}DF`,
                      `${teamStats.aces.away}A / ${teamStats.doubleFaults.away}DF`,
                      teamStats.aces.home - teamStats.doubleFaults.home,
                      teamStats.aces.away - teamStats.doubleFaults.away
                    )}
                  {(teamStats.ruleFaultsCommitted.home > 0 ||
                    teamStats.ruleFaultsCommitted.away > 0) &&
                    renderStatComparisonRow(
                      t('Pelanggaran aturan FIP', 'FIP rule faults'),
                      teamStats.ruleFaultsCommitted.home,
                      teamStats.ruleFaultsCommitted.away,
                      teamStats.ruleFaultsCommitted.home,
                      teamStats.ruleFaultsCommitted.away,
                      true
                    )}
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Court Mapping & YouTube / Video Study Workspace */}
      <section className="card-human rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
          <div>
            <div className="text-xs font-semibold text-[#214232]">
              {t('Ruang tonton & diagram lapangan', 'Video review & court diagram')}
            </div>
            <h2 className="font-serif-display text-xl sm:text-2xl font-semibold text-[#1E2420] mt-0.5">
              {teamStats.hasCourtCoordsData
                ? t(
                    'Arah jatuhnya bola di lapangan 20×10m & rekaman siaran',
                    '20×10m ball placement & broadcast video sync'
                  )
                : t(
                    'Posisi pemain di lapangan 20×10m & tautan siaran video',
                    '20×10m player slots & broadcast video link'
                  )}
            </h2>
          </div>

          {teamStats.hasCourtCoordsData && (
            <div className="inline-flex items-center bg-[#F3EFE7] p-1 rounded-full border border-[#E5DFD3]">
              {(
                [
                  { key: 'SHOT_MAP', label: t('Arah pukulan', 'Shot paths') },
                  { key: 'HEATMAP', label: t('Peta kepadatan', 'Zone density') },
                  { key: 'REPLAY', label: t('Simulasi reli', 'Point replay') },
                ] as const
              ).map((m) => (
                <button
                  key={m.key}
                  type="button"
                  onClick={() => setCourtMode(m.key)}
                  className={`px-3.5 py-1.5 rounded-full text-xs font-semibold transition-all cursor-pointer ${
                    courtMode === m.key
                      ? 'bg-white text-[#1E2420] shadow-xs'
                      : 'text-[#68706A] hover:text-[#1E2420]'
                  }`}
                >
                  {m.label}
                </button>
              ))}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-7 items-start">
          <div className="lg:col-span-5 bg-[#FAF8F4] border border-[#EAE4D9] rounded-2xl p-4">
            <PadelCourtVisualizer
              match={match}
              points={filteredPoints}
              selectedPoint={selectedPoint || filteredPoints[filteredPoints.length - 1] || null}
              onSelectPoint={(pt) => {
                setSelectedPoint(pt);
                setCourtMode('REPLAY');
              }}
              mode={courtMode}
            />
          </div>

          <div className="lg:col-span-7 space-y-5">
            {/* Optional YouTube Live Stream & Local Video Box */}
            <div className="bg-[#FAF8F4] border border-[#EAE4D9] rounded-2xl p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <Tv className="w-4 h-4 text-[#B84A32]" />
                  <h3 className="font-semibold text-sm text-[#1E2420]">
                    {t(
                      'Tautan siaran YouTube atau rekaman video (opsional)',
                      'YouTube broadcast link or local video (optional)'
                    )}
                  </h3>
                </div>
                <label className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-white border border-[#DCD5C7] text-xs font-semibold text-[#1E2420] hover:bg-[#F3EFE7] cursor-pointer">
                  <Upload className="w-3.5 h-3.5" />
                  <span>
                    {localVideoUrl
                      ? t('Ganti video .MP4', 'Change .MP4')
                      : t('Muat file .MP4', 'Load .MP4 file')}
                  </span>
                  <input
                    type="file"
                    accept="video/*"
                    onChange={handleVideoUpload}
                    className="hidden"
                  />
                </label>
              </div>

              {canEditVideo(match.id) && (
              <div className="flex flex-col sm:flex-row gap-2">
                <div className="relative flex-1">
                  <Link2 className="w-3.5 h-3.5 text-[#68706A] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="url"
                    value={youtubeUrlDraft}
                    onChange={(e) => setYoutubeUrlDraft(e.target.value)}
                    placeholder={t(
                      'Tempel link YouTube Live / Replay pertandingan ini...',
                      'Paste YouTube Live / Replay URL for this match...'
                    )}
                    className="w-full bg-white border border-[#DCD5C7] rounded-xl pl-9 pr-3 py-2 text-xs text-[#1E2420]"
                  />
                </div>
                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateMatchVideoUrl(match.id, youtubeUrlDraft.trim() || undefined)
                    }
                    className="px-4 py-2 rounded-xl bg-[#214232] text-[#FAF8F4] text-xs font-semibold hover:bg-[#183326] cursor-pointer shrink-0"
                  >
                    {t('Simpan tautan', 'Save link')}
                  </button>
                  {match.videoUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setYoutubeUrlDraft('');
                        onUpdateMatchVideoUrl(match.id, undefined);
                      }}
                      className="px-3 py-2 rounded-xl bg-white border border-[#DCD5C7] text-xs font-medium text-[#68706A] hover:text-[#B84A32] cursor-pointer shrink-0"
                    >
                      {t('Hapus', 'Clear')}
                    </button>
                  )}
                </div>
              </div>
              )}

              {parsedYouTube ? (
                <div className="space-y-2">
                  <div className="aspect-video w-full rounded-xl overflow-hidden bg-black border border-[#E5DFD3]">
                    <iframe
                      key={`${parsedYouTube.videoId}-${youtubeSeekSec ?? parsedYouTube.startSeconds}-${youtubeAutoplay}`}
                      src={buildYouTubeEmbedUrl(
                        parsedYouTube.videoId,
                        youtubeSeekSec ?? parsedYouTube.startSeconds,
                        youtubeAutoplay
                      )}
                      title="YouTube Match Stream"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                      allowFullScreen
                      className="w-full h-full"
                    />
                  </div>
                  <div className="text-xs text-[#68706A] flex flex-wrap items-center justify-between gap-2">
                    <span>
                      {t(
                        'Klik salah satu poin di daftar bawah untuk melompat ke detik reli.',
                        'Click any point below to jump straight to that rally timestamp.'
                      )}
                    </span>
                    <a
                      href={buildYouTubeTimestampWatchUrl(
                        parsedYouTube.videoId,
                        selectedPoint?.videoSeconds ?? parsedYouTube.startSeconds
                      )}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-1 font-semibold text-[#B84A32] hover:underline"
                    >
                      {t('Buka di YouTube', 'Open on YouTube')}{' '}
                      {selectedPoint ? `(${selectedPoint.timestamp})` : ''}{' '}
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              ) : localVideoUrl ? (
                <div className="space-y-2">
                  <video
                    ref={videoRef}
                    src={localVideoUrl}
                    controls
                    className="w-full rounded-xl bg-black max-h-[250px]"
                  />
                  <div className="text-xs text-[#68706A] flex items-center justify-between">
                    <span>{localVideoName}</span>
                    <span>
                      {t(
                        'Klik poin di bawah untuk lompat ke detiknya',
                        'Click any point below to seek video'
                      )}
                    </span>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl bg-white border border-[#E6E0D4] p-4 flex items-start gap-3">
                  <Film className="w-4 h-4 text-[#214232] shrink-0 mt-0.5" />
                  <p className="text-xs text-[#525A54] leading-relaxed">
                    {t(
                      'Jika pertandingan ini disiarkan melalui live streaming YouTube, tempel tautannya di atas agar tim dapat memutar ulang momen reli langsung berdampingan dengan diagram lapangan.',
                      'If this match was streamed on YouTube Live, paste the link above so players and coaches can review video rallies right next to the court diagram.'
                    )}
                  </p>
                </div>
              )}
            </div>

            {/* Error Directions (+ Rally Length & Zone Breakdown ONLY when recorded) */}
            <div className="bg-[#FAF8F4] border border-[#EAE4D9] rounded-2xl p-5 space-y-4">
              <h3 className="font-semibold text-sm text-[#1E2420]">
                {teamStats.hasRallyLengthData || teamStats.hasZoneData
                  ? t('Rincian arah bola mati & fase reli', 'Miss directions & rally phases')
                  : t('Rincian arah bola mati (Error Directions)', 'Error directions breakdown')}
              </h3>

              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {CORE_DIRECTIONAL_ERRORS.map((dir) => {
                  const hCount = errorDirectionComparison.home[dir] || 0;
                  const aCount = errorDirectionComparison.away[dir] || 0;
                  if (
                    (dir === 'Own Mesh (Kawat Sendiri)' || dir === 'Out Direct Over Fence') &&
                    hCount === 0 &&
                    aCount === 0
                  ) {
                    return null;
                  }
                  return (
                    <div
                      key={dir}
                      className="bg-white rounded-xl border border-[#EAE4D9] p-3 text-center"
                    >
                      <div className="text-[11px] text-[#68706A] truncate">
                        {formatErrorReason(dir)}
                      </div>
                      <div className="mt-1 flex items-baseline justify-center gap-2 font-mono-num">
                        <span className="text-sm font-semibold text-[#2B6CB0]">{hCount}</span>
                        <span className="text-[10px] text-[#9A9F9B]">vs</span>
                        <span className="text-sm font-semibold text-[#216E4E]">{aCount}</span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {(teamStats.hasRallyLengthData || teamStats.hasZoneData) && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {teamStats.hasRallyLengthData && (
                    <div className="bg-white rounded-xl border border-[#EAE4D9] p-3.5">
                      <div className="font-semibold text-[#1E2420] mb-2">
                        {t('Poin menang menurut durasi reli', 'Points won by rally length')}
                      </div>
                      <div className="space-y-1.5 font-mono-num text-[11.5px]">
                        <div className="flex justify-between">
                          <span className="text-[#68706A]">
                            {t('Cepat (1–4 pukulan)', 'Quick (1–4 shots)')}
                          </span>
                          <strong>
                            {teamStats.rallyPhases.short1to4.home} –{' '}
                            {teamStats.rallyPhases.short1to4.away}
                          </strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#68706A]">
                            {t('Menengah (5–8)', 'Medium (5–8)')}
                          </span>
                          <strong>
                            {teamStats.rallyPhases.medium5to8.home} –{' '}
                            {teamStats.rallyPhases.medium5to8.away}
                          </strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#68706A]">
                            {t('Panjang (9+ pukulan)', 'Extended (9+ shots)')}
                          </span>
                          <strong>
                            {teamStats.rallyPhases.long9plus.home} –{' '}
                            {teamStats.rallyPhases.long9plus.away}
                          </strong>
                        </div>
                      </div>
                    </div>
                  )}

                  {teamStats.hasZoneData && (
                    <div className="bg-white rounded-xl border border-[#EAE4D9] p-3.5">
                      <div className="font-semibold text-[#1E2420] mb-2">
                        {t('Poin menang menurut zona lapangan', 'Points won by court zone')}
                      </div>
                      <div className="space-y-1.5 font-mono-num text-[11.5px]">
                        <div className="flex justify-between">
                          <span className="text-[#68706A]">{t('Depan net', 'Net zone')}</span>
                          <strong>
                            {teamStats.zonePointsWon.NET_ZONE.home} –{' '}
                            {teamStats.zonePointsWon.NET_ZONE.away}
                          </strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#68706A]">{t('Area transisi', 'Transition')}</span>
                          <strong>
                            {teamStats.zonePointsWon.TRANSITION_ZONE.home} –{' '}
                            {teamStats.zonePointsWon.TRANSITION_ZONE.away}
                          </strong>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-[#68706A]">
                            {t('Kaca belakang & luar', 'Back glass & door')}
                          </span>
                          <strong>
                            {teamStats.zonePointsWon.BACK_DEFENSE.home +
                              teamStats.zonePointsWon.OUT_OF_COURT.home}{' '}
                            –{' '}
                            {teamStats.zonePointsWon.BACK_DEFENSE.away +
                              teamStats.zonePointsWon.OUT_OF_COURT.away}
                          </strong>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {match.serviceOrder && match.serviceOrder.some(Boolean) && (
                <div className="bg-white rounded-xl border border-[#EAE4D9] p-3.5 text-xs">
                  <div className="font-semibold text-[#1E2420] mb-1.5">
                    {t('Urutan siklus servis (Serve 1 – 4)', 'Service rotation order (Serve 1 – 4)')}
                  </div>
                  <div className="flex flex-wrap items-center gap-2">
                    {match.serviceOrder.map((sl, idx) => (
                      <span
                        key={idx}
                        className="px-2.5 py-0.5 rounded-full bg-[#F3EFE7] text-[#3E4640] font-medium"
                      >
                        {idx + 1}. {sl ? match.players[sl].shortName : '—'}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Conversational Takeaways */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div className="bg-[#F3F7FA] border border-[#D7E3EE] rounded-2xl p-4">
                <div className="text-xs font-semibold text-[#2B6CB0] mb-1">
                  {match.homeTeamName}
                </div>
                <p className="text-xs text-[#374B5E] leading-relaxed">
                  {t(
                    `Menghasilkan ${teamStats.winners.home} winner (${teamStats.overheadWinners.home} dari pukulan atas), dengan ${teamStats.unforcedErrors.home} salah sendiri${mostFrequentHomeErr ? ` (paling sering: ${formatErrorReason(mostFrequentHomeErr)})` : ''}. Poin servis terjaga di ${teamStats.pointsWonOnServePct.home}%.`,
                    `Produced ${teamStats.winners.home} winners (${teamStats.overheadWinners.home} overheads) against ${teamStats.unforcedErrors.home} unforced errors${mostFrequentHomeErr ? ` (most frequent: ${formatErrorReason(mostFrequentHomeErr)})` : ''}. Won ${teamStats.pointsWonOnServePct.home}% of service points.`
                  )}
                </p>
              </div>

              <div className="bg-[#F3F8F5] border border-[#D4E4DA] rounded-2xl p-4">
                <div className="text-xs font-semibold text-[#216E4E] mb-1">
                  {match.awayTeamName}
                </div>
                <p className="text-xs text-[#2B4739] leading-relaxed">
                  {t(
                    `Mengamankan ${teamStats.pointsWonOnServePct.away}% poin saat servis (${teamStats.serviceGamesWon.awayLabel} service game) dengan selisih bersih ${teamStats.diff.away > 0 ? `+${teamStats.diff.away}` : teamStats.diff.away} dan konversi break ${teamStats.breakPoints.awayLabel}.`,
                    `Captured ${teamStats.pointsWonOnServePct.away}% of points on serve (${teamStats.serviceGamesWon.awayLabel} service games), posting a ${teamStats.diff.away > 0 ? `+${teamStats.diff.away}` : teamStats.diff.away} net diff and ${teamStats.breakPoints.awayLabel} break points.`
                  )}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Per-Player Shot Breakdown */}
      <section className="card-human rounded-3xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="font-serif-display text-xl font-semibold text-[#1E2420]">
              {t('Rincian pukulan tiap pemain', 'Shot breakdown by player')}
            </h2>
            <p className="text-xs text-[#68706A] mt-0.5">
              {t(
                'Perbandingan pukulan yang menghasilkan poin dan pukulan yang berujung salah sendiri.',
                'Side-by-side look at each player’s point-winning shots and unforced errors.'
              )}
            </p>
          </div>

          <button
            type="button"
            onClick={() => setShowShotStats((prev) => !prev)}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              showShotStats
                ? 'bg-[#214232] text-[#FAF8F4]'
                : 'bg-[#F3EFE7] text-[#1E2420] hover:bg-[#E6E0D4]'
            }`}
          >
            <span>{t('Rincian pukulan', 'Shot statistics')}</span>
            {showShotStats ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </button>
        </div>

        {showShotStats && (
          <div className="mt-6 grid grid-cols-1 md:grid-cols-2 gap-5">
            {(['HOME_RIGHT', 'HOME_LEFT', 'AWAY_LEFT', 'AWAY_RIGHT'] as CourtSlot[]).map((slot) => {
              const ps = playerStats[slot];
              const winnerList = SHOT_TYPES.map((st) => ({
                shot: st,
                count: ps.winnersByShot[st] || 0,
              }))
                .filter((x) => x.count > 0)
                .sort((a, b) => b.count - a.count);

              const errorList = SHOT_TYPES.map((st) => ({
                shot: st,
                count: ps.errorsByShot[st] || 0,
              }))
                .filter((x) => x.count > 0)
                .sort((a, b) => b.count - a.count);

              const maxShotCount = Math.max(
                1,
                ...winnerList.map((w) => w.count),
                ...errorList.map((e) => e.count)
              );

              return (
                <div
                  key={slot}
                  className="bg-[#FAF8F4] border border-[#EAE4D9] rounded-2xl p-5 space-y-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#EAE4D9] pb-3">
                    <div className="flex items-center gap-2.5">
                      <span
                        className="w-3 h-3 rounded-full"
                        style={{ backgroundColor: ps.color }}
                      />
                      <div>
                        <div className="font-semibold text-sm text-[#1E2420]">{ps.name}</div>
                        <div className="text-xs text-[#68706A]">
                          {ps.courtSideLabel} · Diff {ps.diff > 0 ? `+${ps.diff}` : ps.diff}
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap gap-1 justify-end">
                      {ERROR_DIRECTIONS.map((ed) => {
                        const cnt = ps.errorsByDirection[ed] || 0;
                        if (cnt === 0) return null;
                        return (
                          <span
                            key={ed}
                            className="px-2 py-0.5 rounded-full bg-[#FAF2EE] text-[#9E4731] text-[10.5px] font-medium"
                          >
                            {formatErrorReason(ed)}: {cnt}
                          </span>
                        );
                      })}
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <div className="text-xs font-semibold text-[#216E4E] mb-2">
                        {t('Pukulan winner', 'Winner shots')} ({ps.winners})
                      </div>
                      <div className="space-y-2">
                        {winnerList.map((item) => (
                          <div key={item.shot} className="text-xs">
                            <div className="flex justify-between text-[#3E4640] mb-0.5">
                              <span>{item.shot}</span>
                              <span className="font-mono-num font-semibold text-[#216E4E]">
                                {item.count}
                              </span>
                            </div>
                            <div className="h-1.5 bg-[#EAE4D9] rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#216E4E] rounded-full"
                                style={{ width: `${(item.count / maxShotCount) * 100}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>

                    <div>
                      <div className="text-xs font-semibold text-[#B84A32] mb-2">
                        {t('Kesalahan sendiri', 'Unforced errors')} ({ps.unforcedErrors})
                      </div>
                      <div className="space-y-2">
                        {errorList.map((item) => (
                          <div key={item.shot} className="text-xs">
                            <div className="flex justify-between text-[#3E4640] mb-0.5">
                              <span>{item.shot}</span>
                              <span className="font-mono-num font-semibold text-[#B84A32]">
                                {item.count}
                              </span>
                            </div>
                            <div className="h-1.5 bg-[#EAE4D9] rounded-full overflow-hidden">
                              <div
                                className="h-full bg-[#C85A32] rounded-full"
                                style={{ width: `${(item.count / maxShotCount) * 100}%` }}
                              />
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Chronological Rally Log */}
      <section className="card-human rounded-3xl p-6 sm:p-8">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4 mb-5">
          <div>
            <h2 className="font-serif-display text-xl font-semibold text-[#1E2420]">
              {t('Catatan reli berurutan', 'Point-by-point rally log')} ({filteredPoints.length})
            </h2>
            <p className="text-xs text-[#68706A] mt-0.5">
              {t(
                'Klik baris mana saja untuk memutar animasi arah bola dan melompat ke detik video, atau simpan ke catatan pelatih.',
                'Click any rally to animate its trajectory and jump to the video timestamp, or save a coaching note.'
              )}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="inline-flex items-center gap-1 text-[#68706A] font-medium mr-1">
              <Filter className="w-3.5 h-3.5" /> {t('Saring:', 'Filter:')}
            </span>

            <select
              aria-label={t('Filter hasil poin', 'Filter outcome')}
              value={outcomeFilter}
              onChange={(e) => setOutcomeFilter(e.target.value as typeof outcomeFilter)}
              className="bg-[#FAF8F4] border border-[#DCD5C7] rounded-full px-3.5 py-1.5 font-medium text-[#1E2420]"
            >
              <option value="ALL">{t('Semua hasil', 'All outcomes')}</option>
              <option value="WINNER">{t('Pukulan winner', 'Winner shot')}</option>
              <option value="FORCED_ERROR">{t('Error terpaksa', 'Forced error')}</option>
              <option value="UNFORCED_ERROR">{t('Kesalahan sendiri', 'Unforced error')}</option>
              <option value="RULE_FAULT">{t('Pelanggaran FIP', 'FIP rule fault')}</option>
            </select>

            <select
              aria-label={t('Filter jenis pukulan', 'Filter shot type')}
              value={shotFilter}
              onChange={(e) => setShotFilter(e.target.value as ShotType | 'ALL')}
              className="bg-[#FAF8F4] border border-[#DCD5C7] rounded-full px-3.5 py-1.5 font-medium text-[#1E2420]"
            >
              <option value="ALL">{t('Semua pukulan', 'All strokes')}</option>
              {SHOT_TYPES.map((st) => (
                <option key={st} value={st}>
                  {st}
                </option>
              ))}
            </select>

            <button
              type="button"
              onClick={() => setOnlyBreakPoints((prev) => !prev)}
              className={`px-3.5 py-1.5 rounded-full font-semibold border transition-colors cursor-pointer ${
                onlyBreakPoints
                  ? 'bg-[#214232] text-[#FAF8F4] border-[#214232]'
                  : 'bg-[#FAF8F4] text-[#525A54] border-[#DCD5C7]'
              }`}
            >
              Break point
            </button>
          </div>
        </div>

        {/* Bookmark Composer */}
        {bookmarkingPoint && (
          <div className="mb-5 surface-warm rounded-2xl p-4 space-y-3">
            <div className="flex items-center justify-between">
              <div className="text-xs font-semibold text-[#214232]">
                {t(
                  `Tandai reli #${bookmarkingPoint.displayNumber} (${bookmarkingPoint.timestamp}) untuk diskusi tim`,
                  `Bookmark rally #${bookmarkingPoint.displayNumber} (${bookmarkingPoint.timestamp}) for team review`
                )}
              </div>
              <button
                type="button"
                onClick={() => setBookmarkingPoint(null)}
                className="text-xs font-medium text-[#68706A] hover:text-[#1E2420] cursor-pointer"
              >
                {t('Tutup', 'Close')} ✕
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-medium text-[#525A54] mb-1">
                  {t('Untuk klub', 'For club')}
                </label>
                <select
                  value={bmTeamId}
                  onChange={(e) => setBmTeamId(e.target.value)}
                  className="w-full bg-white border border-[#DCD5C7] rounded-xl px-3 py-2 font-semibold"
                >
                  {teams.map((tm) => (
                    <option key={tm.id} value={tm.id}>
                      {tm.name}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-medium text-[#525A54] mb-1">
                  {t('Topik evaluasi', 'Review topic')}
                </label>
                <select
                  value={bmTag}
                  onChange={(e) => setBmTag(e.target.value as CoachStudyBookmark['tag'])}
                  className="w-full bg-white border border-[#DCD5C7] rounded-xl px-3 py-2 font-semibold"
                >
                  {(
                    [
                      'Pola Serangan',
                      'Evaluasi Unforced Error',
                      'Strategi Servis & Return',
                      'Momen Break Point',
                      'Target Kulkas (Isolasi)',
                    ] as Array<CoachStudyBookmark['tag']>
                  ).map((tg) => (
                    <option key={tg} value={tg}>
                      {formatBookmarkTag(tg)}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={bmNote}
                onChange={(e) => setBmNote(e.target.value)}
                placeholder={t(
                  'Tulis catatan singkat untuk pemain...',
                  'Write a short coaching note for players...'
                )}
                className="flex-1 bg-white border border-[#DCD5C7] rounded-xl px-3.5 py-2 text-xs"
              />
              <button
                type="button"
                onClick={() => {
                  if (!bmNote.trim()) return;
                  onAddBookmark({
                    matchId: match.id,
                    pointId: bookmarkingPoint.id,
                    teamId: bmTeamId,
                    tag: bmTag,
                    note: bmNote.trim(),
                  });
                  setBmNote('');
                  setBookmarkingPoint(null);
                }}
                className="px-4 py-2 rounded-xl bg-[#214232] text-[#FAF8F4] text-xs font-semibold hover:bg-[#183326] cursor-pointer"
              >
                {t('Simpan catatan', 'Save note')}
              </button>
            </div>
          </div>
        )}

        <div className="divide-y divide-[#F0EBE1]">
          {visibleLogPoints.map((pt) => {
            const actor = match.players[pt.actingSlot];
            const isSaved = bookmarks.some((b) => b.matchId === match.id && b.pointId === pt.id);
            const isActive = selectedPoint?.id === pt.id;

            return (
              <div
                key={pt.id}
                onClick={() => handleInspectPointOnCourt(pt)}
                className={`py-3.5 px-3 -mx-3 rounded-2xl transition-colors cursor-pointer flex flex-col sm:flex-row sm:items-center justify-between gap-2 ${
                  isActive ? 'bg-[#F3EFE7]' : 'hover:bg-[#FAF8F4]'
                }`}
              >
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                        pt.outcome === 'WINNER'
                          ? 'bg-[#DCE7DF] text-[#1D402E]'
                          : pt.outcome === 'FORCED_ERROR'
                            ? 'bg-[#DCEAF5] text-[#23538A]'
                            : pt.outcome === 'RULE_FAULT'
                              ? 'bg-[#EAE0F2] text-[#5B3B73]'
                              : 'bg-[#FBEAE5] text-[#B84A32]'
                      }`}
                    >
                      {formatOutcome(pt.outcome)}
                    </span>

                    <span className="font-semibold text-sm text-[#1E2420]">{actor.name}</span>

                    {pt.isBreakPoint && (
                      <span className="px-2 py-0.5 rounded-full bg-[#FDF4E3] text-[#9A6B19] text-[10.5px] font-semibold">
                        Break point
                      </span>
                    )}
                  </div>

                  <div className="text-xs text-[#68706A]">
                    <strong className="text-[#1E2420] font-medium">{pt.shotType}</strong>
                    {pt.errorDirection ? ` · ${formatErrorReason(pt.errorDirection)}` : ''}
                    {pt.outcome === 'FORCED_ERROR' && pt.forcedBySlot
                      ? ` · ${t('Tekanan oleh', 'Forced by')} ${match.players[pt.forcedBySlot].shortName}`
                      : ''}
                    {pt.serveAttempt ? ` · ${pt.serveAttempt === 1 ? '1st' : '2nd'} serve` : ''} ·{' '}
                    {pt.actingSide} → {pt.pointWinnerSide} · Set {pt.setNumber} · Game{' '}
                    {pt.gameNumber}
                    {pt.homePointScoreBefore !== undefined && pt.awayPointScoreBefore !== undefined
                      ? ` (${pt.homePointScoreBefore}–${pt.awayPointScoreBefore})`
                      : ''}
                  </div>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-center">
                  <span className="font-mono-num text-xs text-[#68706A]">
                    #{pt.displayNumber} &nbsp;{pt.timestamp}
                  </span>

                  <button
                    type="button"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      handleInspectPointOnCourt(pt);
                    }}
                    title={t('Lihat arah bola', 'Replay rally')}
                    className="p-1.5 rounded-xl bg-[#F3EFE7] text-[#214232] hover:bg-[#E6E0D4] cursor-pointer"
                  >
                    <Play className="w-3.5 h-3.5" />
                  </button>

                  <button
                    type="button"
                    onClick={(ev) => {
                      ev.stopPropagation();
                      setBookmarkingPoint(pt);
                      setBmTeamId(match.homeTeamId);
                    }}
                    title={t('Tandai reli ini', 'Bookmark rally')}
                    className={`p-1.5 rounded-xl border cursor-pointer ${
                      isSaved
                        ? 'bg-[#DCE7DF] border-[#B8D0C0] text-[#1D402E]'
                        : 'bg-white border-[#E8E2D8] text-[#68706A] hover:text-[#1E2420]'
                    }`}
                  >
                    {isSaved ? (
                      <BookmarkCheck className="w-3.5 h-3.5" />
                    ) : (
                      <Bookmark className="w-3.5 h-3.5" />
                    )}
                  </button>
                </div>
              </div>
            );
          })}
        </div>

        {reversePoints.length > 6 && (
          <div className="mt-5 pt-4 border-t border-[#F0EBE1] flex justify-center">
            <button
              type="button"
              onClick={() => setShowAllPoints((prev) => !prev)}
              className="px-6 py-2.5 rounded-full text-xs font-semibold bg-[#F3EFE7] text-[#1E2420] hover:bg-[#E6E0D4] transition-colors cursor-pointer"
            >
              {showAllPoints
                ? t('Ringkas daftar poin', 'Show fewer points')
                : t(
                    `Lihat seluruh ${reversePoints.length} catatan reli`,
                    `View all ${reversePoints.length} logged rallies`
                  )}
            </button>
          </div>
        )}
      </section>

      {copiedLink && (
        <div className="fixed bottom-5 right-5 z-50 bg-[#1E2420] text-[#FAF8F4] px-4 py-3 rounded-2xl shadow-lg text-xs font-medium flex items-center gap-2.5">
          <Check className="w-4 h-4 text-[#86EFAC]" />
          <span>
            {t(
              'Tautan pertandingan berhasil disalin.',
              'Match link copied to clipboard.'
            )}
          </span>
        </div>
      )}
    </div>
  );
};
