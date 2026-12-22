import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Info,
  Trash2,
} from 'lucide-react';
import {
  ERROR_DIRECTIONS,
  type ClubTeam,
  type CoachStudyBookmark,
  type MatchRecord,
} from '../types/padel';
import { useLeague } from '../data/db';
import { computeTeamTacticalDossier } from '../utils/analyticsEngine';
import { useLanguage } from '../i18n/LanguageContext';
import { shortTeam } from '../utils/statCard';

interface TeamScoutingViewProps {
  teams: ClubTeam[];
  matches: MatchRecord[];
  initialMyTeamId: string;
  initialOpponentId: string;
  bookmarks: CoachStudyBookmark[];
  onDeleteBookmark: (id: string) => void;
  onJumpToMatchPoint: (matchId: string) => void;
}

export const TeamScoutingView: React.FC<TeamScoutingViewProps> = ({
  teams,
  matches,
  initialMyTeamId,
  initialOpponentId,
  bookmarks,
  onDeleteBookmark,
  onJumpToMatchPoint,
}) => {
  const { lang, t, formatErrorReason, formatBookmarkTag } = useLanguage();
  const { results } = useLeague();
  const [myTeamId, setMyTeamId] = useState(initialMyTeamId);
  const [oppTeamId, setOppTeamId] = useState(
    initialOpponentId === initialMyTeamId
      ? (teams.find((tm) => tm.id !== initialMyTeamId) ?? teams[0]).id
      : initialOpponentId
  );

  const myTeam = useMemo(
    () => teams.find((tm) => tm.id === myTeamId) || teams[0],
    [teams, myTeamId]
  );
  const oppTeam = useMemo(
    () => teams.find((tm) => tm.id === oppTeamId) || teams[1],
    [teams, oppTeamId]
  );

  const myDossier = useMemo(
    () => computeTeamTacticalDossier(myTeam, matches),
    [myTeam, matches]
  );
  const oppDossier = useMemo(
    () => computeTeamTacticalDossier(oppTeam, matches),
    [oppTeam, matches]
  );

  const bothHavePointLog = myDossier.hasPointLog && oppDossier.hasPointLog;

  /** The latest recorded match between two known clubs, offered when the chosen pair has none. */
  const recorded = matches.find(
    (m) => m.points.length > 0 && [m.homeTeamId, m.awayTeamId].every((id) => teams.some((tm) => tm.id === id))
  );

  const h2hMatches = useMemo(
    () =>
      matches.filter(
        (m) =>
          (m.homeTeamId === myTeam.id && m.awayTeamId === oppTeam.id) ||
          (m.homeTeamId === oppTeam.id && m.awayTeamId === myTeam.id)
      ),
    [matches, myTeam.id, oppTeam.id]
  );

  const relatedSkorAppTies = useMemo(
    () =>
      results.filter(
        (r) =>
          r.homeTeamId === myTeam.id ||
          r.awayTeamId === myTeam.id ||
          r.homeTeamId === oppTeam.id ||
          r.awayTeamId === oppTeam.id
      ),
    [results, myTeam.id, oppTeam.id]
  );

  const teamBookmarks = useMemo(
    () =>
      bookmarks.filter(
        (b) =>
          b.teamId === myTeam.id ||
          matches.find((m) => m.id === b.matchId)?.homeTeamId === oppTeam.id ||
          matches.find((m) => m.id === b.matchId)?.awayTeamId === oppTeam.id
      ),
    [bookmarks, myTeam.id, oppTeam.id, matches]
  );

  const radarConfig = [
    { key: 'aerialPower' as const, label: t('Porsi overhead %', 'Overhead share %') },
    { key: 'netPrecision' as const, label: t('Porsi volea %', 'Volley share %') },
    { key: 'errorDiscipline' as const, label: t('Non-UE %', 'Non-UE rate %') },
    { key: 'serveDominance' as const, label: t('Menang servis %', 'Serve won %') },
    { key: 'breakClutch' as const, label: t('Konversi break %', 'Break conv %') },
    { key: 'staminaSet3' as const, label: t('Poin Set 3 %', 'Set 3 pts %') },
  ];

  const cx = 160;
  const cy = 150;
  const maxR = 100;

  const buildPolygonPoints = (axes: typeof myDossier.radarAxes) =>
    radarConfig
      .map((cfg, idx) => {
        const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / radarConfig.length;
        const val = axes[cfg.key] / 100;
        const x = cx + Math.cos(angle) * maxR * val;
        const y = cy + Math.sin(angle) * maxR * val;
        return `${x.toFixed(1)},${y.toFixed(1)}`;
      })
      .join(' ');

  const factualSummaryCards = useMemo(() => {
    if (!oppDossier.hasPointLog) return [];

    const oppLeftDiff = oppDossier.leftSideWinners - oppDossier.leftSideUE;
    const oppRightDiff = oppDossier.rightSideWinners - oppDossier.rightSideUE;
    const leftLower = oppLeftDiff <= oppRightDiff;

    const lowerSideId = leftLower ? 'kiri (Left)' : 'kanan (Right)';
    const higherSideId = leftLower ? 'kanan (Right)' : 'kiri (Left)';
    const lowerSideEn = leftLower ? 'left' : 'right';
    const higherSideEn = leftLower ? 'right' : 'left';

    const topWeapon = oppDossier.topWeapons[0];
    const topLeak = oppDossier.topErrorLeaks[0];
    const sortedErrDirs = ERROR_DIRECTIONS.map((d) => ({
      dir: d,
      count: oppDossier.errorDirections[d] || 0,
    }))
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count);
    const worstErr = sortedErrDirs[0];

    const sideStatStr = leftLower
      ? `${oppLeftDiff >= 0 ? `+${oppLeftDiff}` : oppLeftDiff} (${oppDossier.leftSideWinners}W / ${oppDossier.leftSideUE}UE)`
      : `${oppRightDiff >= 0 ? `+${oppRightDiff}` : oppRightDiff} (${oppDossier.rightSideWinners}W / ${oppDossier.rightSideUE}UE)`;

    if (lang === 'en') {
      return [
        {
          badge: 'Recorded court-side split',
          title: `Lower net differential on ${oppTeam.name}'s ${lowerSideEn} side`,
          detail: `From ${oppDossier.matchesCount} recorded match(es), their ${lowerSideEn} court slot posted ${sideStatStr}, compared to their ${higherSideEn} slot.`,
        },
        ...(topLeak
          ? [
              {
                badge: 'Recorded unforced errors',
                title: `Most frequent error stroke: ${topLeak.shot} (${topLeak.count}×)`,
                detail: `${oppTeam.name}'s highest unforced-error count occurred on ${topLeak.shot} (${topLeak.count} errors)${worstErr ? `, with "${formatErrorReason(worstErr.dir)}" being their most common miss direction (${worstErr.count}×)` : ''}.`,
              },
            ]
          : []),
        ...(topWeapon
          ? [
              {
                badge: 'Recorded winning strokes',
                title: `Top point finisher: ${topWeapon.shot} (${topWeapon.count} winners)`,
                detail: `${oppTeam.name} generated the most clean winners via ${topWeapon.shot} (${topWeapon.count} winners across ${oppDossier.totalPointsPlayed} total match points).`,
              },
            ]
          : []),
        {
          badge: 'Recorded service & break numbers',
          title: `Service points won: ${oppDossier.servePointsWonPct}% · Break conversion: ${oppDossier.breakPointConversionPct}%`,
          detail: `${oppTeam.name} won ${oppDossier.servePointsWonPct}% of points on serve (${oppDossier.serviceGamesHoldPct}% service games held)${myDossier.hasPointLog ? `, compared with ${myTeam.name} at ${myDossier.servePointsWonPct}% on serve and ${myDossier.breakPointConversionPct}% break conversion.` : '.'}`,
        },
      ];
    }

    return [
      {
        badge: 'Perbandingan sisi lapangan tercatat',
        title: `Selisih bersih lebih rendah di sisi ${lowerSideId} ${oppTeam.name}`,
        detail: `Dari ${oppDossier.matchesCount} laga yang dicatat, slot sisi ${lowerSideId} mencatat selisih ${sideStatStr} dibanding sisi ${higherSideId}.`,
      },
      ...(topLeak
        ? [
            {
              badge: 'Catatan kesalahan sendiri',
              title: `Error terbanyak pada pukulan ${topLeak.shot} (${topLeak.count}×)`,
              detail: `Kehilangan poin salah sendiri terbanyak ${oppTeam.name} tercatat pada pukulan ${topLeak.shot} (${topLeak.count} kali)${worstErr ? `, dengan arah bola mati tersering "${formatErrorReason(worstErr.dir)}" (${worstErr.count}×)` : ''}.`,
            },
          ]
        : []),
      ...(topWeapon
        ? [
            {
              badge: 'Catatan pukulan winner',
              title: `Penyumbang winner tertinggi: ${topWeapon.shot} (${topWeapon.count} winner)`,
              detail: `${oppTeam.name} paling banyak menghasilkan winner bersih melalui ${topWeapon.shot} (${topWeapon.count} winner dari total ${oppDossier.totalPointsPlayed} poin laga).`,
            },
          ]
        : []),
      {
        badge: 'Angka servis & break tercatat',
        title: `Poin servis menang: ${oppDossier.servePointsWonPct}% · Konversi break: ${oppDossier.breakPointConversionPct}%`,
        detail: `${oppTeam.name} memenangkan ${oppDossier.servePointsWonPct}% poin saat servis (hold ${oppDossier.serviceGamesHoldPct}%)${myDossier.hasPointLog ? `, dibanding ${myTeam.name} sebesar ${myDossier.servePointsWonPct}% saat servis dan konversi break ${myDossier.breakPointConversionPct}%.` : '.'}`,
      },
    ];
  }, [oppDossier, myDossier, oppTeam.name, myTeam.name, lang, formatErrorReason]);

  return (
    <div className="space-y-8">
      {/* Warm Editorial Team Pairing Header */}
      <section className="surface-warm rounded-3xl p-6 sm:p-9">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
          <div className="max-w-2xl space-y-2">
            <div className="text-xs font-semibold text-[#214232]">
              {t('Ruang studi klub berbasis data faktual', 'Factual club study room')}
            </div>
            <h1 className="font-serif-display text-2xl sm:text-4xl font-semibold text-[#1E2420] leading-snug">
              {t(
                'Bandingkan rekor resmi SkorApp & statistik pukulan.',
                'Compare official SkorApp records & stroke statistics.'
              )}
            </h1>
            <p className="text-sm text-[#525A54] leading-relaxed">
              {t(
                'Tidak ada angka estimasi atau asumsi: analisa pukulan per poin hanya ditampilkan bagi klub yang laganya sudah dicatat.',
                'Zero estimated or assumed figures: stroke-level analytics appear strictly for clubs with recorded matches.'
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-[300px] lg:min-w-[440px]">
            <div className="bg-white border border-[#E5DFD3] rounded-2xl p-3.5">
              <label className="block text-xs font-medium text-[#216E4E] mb-1">
                {t('Klub pertama', 'First club')}
              </label>
              <select
                aria-label={t('Pilih klub Anda', 'Choose your club')}
                value={myTeamId}
                onChange={(e) => setMyTeamId(e.target.value)}
                className="w-full bg-[#FAF8F4] text-[#1E2420] border border-[#DCD5C7] rounded-xl px-3 py-2 text-xs font-semibold"
              >
                {teams.map((tm) => (
                  <option key={tm.id} value={tm.id}>
                    {tm.name}
                  </option>
                ))}
              </select>
              <div className="text-[11px] text-[#68706A] mt-1.5">
                {myDossier.matchesCount}{' '}
                {t('laga tercatat', 'matches recorded')}
              </div>
            </div>

            <div className="bg-white border border-[#E5DFD3] rounded-2xl p-3.5">
              <label className="block text-xs font-medium text-[#B84A32] mb-1">
                {t('Klub kedua (lawan)', 'Second club (opponent)')}
              </label>
              <select
                aria-label={t('Pilih lawan', 'Choose opponent')}
                value={oppTeamId}
                onChange={(e) => setOppTeamId(e.target.value)}
                className="w-full bg-[#FAF8F4] text-[#1E2420] border border-[#DCD5C7] rounded-xl px-3 py-2 text-xs font-semibold"
              >
                {teams.map((tm) => (
                  <option key={tm.id} value={tm.id}>
                    {tm.name}
                  </option>
                ))}
              </select>
              <div className="text-[11px] text-[#68706A] mt-1.5">
                {oppDossier.matchesCount}{' '}
                {t('laga tercatat', 'matches recorded')}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Honest Notice when one or both clubs have no recorded matches */}
      {!bothHavePointLog && (
        <section className="bg-[#FDFBF6] border border-[#E5DEC9] rounded-3xl p-5 sm:p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <Info className="w-5 h-5 text-[#8C7A4B] shrink-0 mt-0.5" />
            <div className="text-xs sm:text-sm text-[#4A463B] leading-relaxed">
              <strong className="text-[#1E2420] block mb-0.5">
                {t(
                  'Statistik pukulan belum tersedia untuk kedua klub ini sekaligus',
                  'Stroke statistics are not yet available for both selected clubs'
                )}
              </strong>
              {t(
                `Statistik terisi setelah laga keduanya dicatat lewat Input Skor. Di bawah ini ditampilkan perbandingan rekor resmi SkorApp untuk ${myTeam.name} dan ${oppTeam.name} tanpa mengarang statistik pukulan.`,
                `They fill in once matches of both clubs are recorded in the Scorer. Below is the official SkorApp comparison for ${myTeam.name} and ${oppTeam.name} with zero fabricated stroke stats.`
              )}
            </div>
          </div>

          {recorded && (
            <button
              type="button"
              onClick={() => {
                setMyTeamId(recorded.homeTeamId);
                setOppTeamId(recorded.awayTeamId);
              }}
              className="shrink-0 px-4 py-2.5 rounded-full bg-[#214232] text-[#FAF8F4] text-xs font-semibold hover:bg-[#183326] cursor-pointer"
            >
              {t('Bandingkan', 'Compare')} {shortTeam(recorded.homeTeamName)} vs {shortTeam(recorded.awayTeamName)}
            </button>
          )}
        </section>
      )}

      {/* Official SkorApp Comparison (Always factual for all 10 clubs!) */}
      <section className="card-human rounded-3xl p-6 sm:p-7 space-y-5">
        <div>
          <h2 className="font-serif-display text-lg font-semibold text-[#1E2420]">
            {t(
              'Perbandingan klasemen & skuad resmi (Sumber: SkorApp)',
              'Official standings & squad comparison (Source: SkorApp)'
            )}
          </h2>
          <p className="text-xs text-[#68706A] mt-0.5">
            {t(
              'Data Squad Battle Divisi Putra & Putri serta daftar pemain terdaftar dari event.skorapp.id.',
              'Men’s & Women’s Squad Battle standings and registered player rosters from event.skorapp.id.'
            )}
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {[
            { club: myTeam, accent: '#214232', badgeBg: 'bg-[#E7EFEA] text-[#214232]' },
            { club: oppTeam, accent: '#C85A32', badgeBg: 'bg-[#FBEAE5] text-[#B84A32]' },
          ].map(({ club, badgeBg }) => (
            <div
              key={club.id}
              className="bg-[#FAF8F4] border border-[#EAE4D9] rounded-2xl p-5 space-y-4 text-xs"
            >
              <div className="flex items-center justify-between gap-2">
                <div className="font-serif-display text-base font-semibold text-[#1E2420]">
                  {club.name}
                </div>
                <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${badgeBg}`}>
                  {club.monogram}
                </span>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="bg-white border border-[#E5DFD3] rounded-xl p-3">
                  <div className="text-[11px] text-[#68706A] font-medium">IPL - Men</div>
                  <div className="font-serif-display text-lg font-semibold text-[#1E2420] mt-0.5">
                    #{club.officialMen.rank} · {club.officialMen.points} {t('poin', 'pts')}
                  </div>
                  <div className="font-mono-num text-[11px] text-[#525A54] mt-0.5">
                    {club.officialMen.wins}W–{club.officialMen.losses}L · Diff{' '}
                    {club.officialMen.matchDiff > 0
                      ? `+${club.officialMen.matchDiff}`
                      : club.officialMen.matchDiff}
                  </div>
                </div>

                <div className="bg-white border border-[#E5DFD3] rounded-xl p-3">
                  <div className="text-[11px] text-[#68706A] font-medium">IPL - Women</div>
                  <div className="font-serif-display text-lg font-semibold text-[#1E2420] mt-0.5">
                    #{club.officialWomen.rank} · {club.officialWomen.points} {t('poin', 'pts')}
                  </div>
                  <div className="font-mono-num text-[11px] text-[#525A54] mt-0.5">
                    {club.officialWomen.wins}W–{club.officialWomen.losses}L · Diff{' '}
                    {club.officialWomen.matchDiff > 0
                      ? `+${club.officialWomen.matchDiff}`
                      : club.officialWomen.matchDiff}
                  </div>
                </div>
              </div>

              <div>
                <div className="font-semibold text-[#1E2420] mb-1.5">
                  {t('Skuad Putra', 'Men’s Roster')} ({club.menRoster.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {club.menRoster.map((p) => (
                    <span
                      key={p}
                      className="px-2.5 py-0.5 rounded-full bg-white border border-[#E5DFD3] text-[11px] text-[#3E4640]"
                    >
                      {p}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <div className="font-semibold text-[#1E2420] mb-1.5">
                  {t('Skuad Putri', 'Women’s Roster')} ({club.womenRoster.length})
                </div>
                <div className="flex flex-wrap gap-1.5">
                  {club.womenRoster.map((p) => (
                    <span
                      key={p}
                      className="px-2.5 py-0.5 rounded-full bg-white border border-[#E5DFD3] text-[11px] text-[#3E4640]"
                    >
                      {p}
                    </span>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>

        {relatedSkorAppTies.length > 0 && (
          <div className="pt-3 border-t border-[#EFEAE0]">
            <div className="text-xs font-semibold text-[#525A54] mb-2.5">
              {t(
                'Hasil skor set tercatat di SkorApp untuk klub yang dipilih:',
                'Verified SkorApp set-score results involving selected clubs:'
              )}
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-2.5 text-xs">
              {relatedSkorAppTies.slice(0, 6).map((tie) => (
                <div
                  key={tie.id}
                  className="bg-[#FAF8F4] border border-[#EAE4D9] rounded-xl p-3 space-y-1"
                >
                  <div className="text-[11px] text-[#68706A]">
                    {tie.round} · {tie.tieLabel} · {tie.division}
                  </div>
                  <div className="font-semibold text-[#1E2420]">
                    {tie.homeTeamName} vs {tie.awayTeamName}
                  </div>
                  <div className="text-[11px] text-[#68706A]">
                    {tie.homePair} vs {tie.awayPair}
                  </div>
                  <div className="font-mono-num font-semibold text-[#214232]">
                    {tie.setsScoreLabel}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Radar & Per-Match Numbers — ONLY when both clubs have recorded matches */}
      {bothHavePointLog && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <section className="lg:col-span-5 card-human rounded-3xl p-6 sm:p-7 flex flex-col justify-between">
            <div>
              <h2 className="font-serif-display text-lg font-semibold text-[#1E2420]">
                {t('Proporsi metrik laga tercatat', 'Recorded metric ratios')}
              </h2>
              <p className="text-xs text-[#68706A] mt-0.5">
                {t(
                  'Persentase murni dari poin yang benar-benar tercatat (0–100%).',
                  'Exact 0–100% ratios computed directly from logged points.'
                )}
              </p>
            </div>

            <div className="my-2 flex justify-center">
              <svg viewBox="0 0 320 300" className="w-full max-w-[330px] h-auto">
                {[0.25, 0.5, 0.75, 1].map((lvl) => {
                  const ringPts = radarConfig
                    .map((_, idx) => {
                      const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / radarConfig.length;
                      return `${(cx + Math.cos(angle) * maxR * lvl).toFixed(1)},${(
                        cy +
                        Math.sin(angle) * maxR * lvl
                      ).toFixed(1)}`;
                    })
                    .join(' ');
                  return (
                    <polygon
                      key={lvl}
                      points={ringPts}
                      fill="none"
                      stroke="#E8E2D8"
                      strokeWidth="1"
                    />
                  );
                })}

                {radarConfig.map((cfg, idx) => {
                  const angle = -Math.PI / 2 + (idx * 2 * Math.PI) / radarConfig.length;
                  const xEnd = cx + Math.cos(angle) * maxR;
                  const yEnd = cy + Math.sin(angle) * maxR;
                  const xLbl = cx + Math.cos(angle) * (maxR + 28);
                  const yLbl = cy + Math.sin(angle) * (maxR + 18);
                  return (
                    <g key={cfg.key}>
                      <line x1={cx} y1={cy} x2={xEnd} y2={yEnd} stroke="#E8E2D8" strokeWidth="1" />
                      <text
                        x={xLbl}
                        y={yLbl + 3}
                        textAnchor="middle"
                        className="fill-[#4A524C] text-[9px] font-medium"
                      >
                        {cfg.label}
                      </text>
                    </g>
                  );
                })}

                <polygon
                  points={buildPolygonPoints(oppDossier.radarAxes)}
                  fill="#C85A32"
                  fillOpacity="0.15"
                  stroke="#C85A32"
                  strokeWidth="2"
                />

                <polygon
                  points={buildPolygonPoints(myDossier.radarAxes)}
                  fill="#214232"
                  fillOpacity="0.2"
                  stroke="#214232"
                  strokeWidth="2.2"
                />
              </svg>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-5 text-xs font-semibold border-t border-[#EFEAE0] pt-3">
              <span className="inline-flex items-center gap-2 text-[#214232]">
                <span className="w-3 h-3 rounded-full bg-[#214232] inline-block" />
                {myTeam.name}
              </span>
              <span className="inline-flex items-center gap-2 text-[#C85A32]">
                <span className="w-3 h-3 rounded-full bg-[#C85A32] inline-block" />
                {oppTeam.name}
              </span>
            </div>
          </section>

          <section className="lg:col-span-7 card-human rounded-3xl p-6 sm:p-7 space-y-6">
            <div>
              <h2 className="font-serif-display text-lg font-semibold text-[#1E2420]">
                {t('Angka rekaman pertandingan', 'Recorded match figures')}
              </h2>
              <p className="text-xs text-[#68706A] mt-0.5">
                {t(
                  'Hijau menunjukkan angka klub pertama, terakota menunjukkan angka klub lawan.',
                  'Forest green shows the first club; terracotta shows the opponent.'
                )}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-3.5">
              {[
                {
                  label: t('Winner / laga', 'Winners / match'),
                  myVal: myDossier.winnersPerMatch,
                  oppVal: oppDossier.winnersPerMatch,
                },
                {
                  label: t('Salah sendiri / laga', 'Unforced err / match'),
                  myVal: myDossier.uePerMatch,
                  oppVal: oppDossier.uePerMatch,
                },
                {
                  label: t('Selisih bersih / laga', 'Net diff / match'),
                  myVal:
                    myDossier.avgDiffPerMatch > 0
                      ? `+${myDossier.avgDiffPerMatch}`
                      : myDossier.avgDiffPerMatch,
                  oppVal:
                    oppDossier.avgDiffPerMatch > 0
                      ? `+${oppDossier.avgDiffPerMatch}`
                      : oppDossier.avgDiffPerMatch,
                },
                {
                  label: t('Menang poin servis', 'Points won on serve'),
                  myVal: `${myDossier.servePointsWonPct}%`,
                  oppVal: `${oppDossier.servePointsWonPct}%`,
                },
                {
                  label: t('Amankan game servis', 'Service hold rate'),
                  myVal: `${myDossier.serviceGamesHoldPct}%`,
                  oppVal: `${oppDossier.serviceGamesHoldPct}%`,
                },
                {
                  label: t('Konversi break point', 'Break conversion'),
                  myVal: `${myDossier.breakPointConversionPct}%`,
                  oppVal: `${oppDossier.breakPointConversionPct}%`,
                },
              ].map((card) => (
                <div
                  key={card.label}
                  className="bg-[#FAF8F4] border border-[#EAE4D9] rounded-2xl p-4"
                >
                  <div className="text-xs text-[#68706A]">{card.label}</div>
                  <div className="mt-2 flex items-baseline justify-between gap-2">
                    <div>
                      <div className="font-serif-display text-xl font-semibold text-[#214232]">
                        {card.myVal}
                      </div>
                      <div className="text-[10px] font-medium text-[#68706A]">
                        {myTeam.monogram}
                      </div>
                    </div>
                    <span className="text-[11px] text-[#9A9F9B]">vs</span>
                    <div className="text-right">
                      <div className="font-serif-display text-xl font-semibold text-[#C85A32]">
                        {card.oppVal}
                      </div>
                      <div className="text-[10px] font-medium text-[#68706A]">
                        {oppTeam.monogram}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Left vs Right Balance */}
            <div className="surface-warm rounded-2xl p-4 space-y-3">
              <div className="text-xs font-semibold text-[#1E2420]">
                {t(
                  `Kontribusi sisi lapangan tercatat (${oppTeam.name})`,
                  `Recorded court-side split (${oppTeam.name})`
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="bg-white border border-[#E5DFD3] rounded-xl p-3.5">
                  <div className="font-semibold text-[#1E2420]">
                    {t('Slot Kiri (Left)', 'Left Slot')}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between font-mono-num">
                    <span className="text-[#216E4E] font-semibold">
                      {oppDossier.leftSideWinners}W
                    </span>
                    <span className="text-[#B84A32] font-semibold">{oppDossier.leftSideUE}UE</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F3EFE7] font-semibold text-[#1E2420]">
                      {oppDossier.leftSideWinners - oppDossier.leftSideUE >= 0
                        ? `+${oppDossier.leftSideWinners - oppDossier.leftSideUE}`
                        : oppDossier.leftSideWinners - oppDossier.leftSideUE}
                    </span>
                  </div>
                </div>

                <div className="bg-white border border-[#E5DFD3] rounded-xl p-3.5">
                  <div className="font-semibold text-[#1E2420]">
                    {t('Slot Kanan (Right)', 'Right Slot')}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between font-mono-num">
                    <span className="text-[#216E4E] font-semibold">
                      {oppDossier.rightSideWinners}W
                    </span>
                    <span className="text-[#B84A32] font-semibold">{oppDossier.rightSideUE}UE</span>
                    <span className="px-2.5 py-0.5 rounded-full bg-[#F3EFE7] font-semibold text-[#1E2420]">
                      {oppDossier.rightSideWinners - oppDossier.rightSideUE >= 0
                        ? `+${oppDossier.rightSideWinners - oppDossier.rightSideUE}`
                        : oppDossier.rightSideWinners - oppDossier.rightSideUE}
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </section>
        </div>
      )}

      {/* Opponent Weapons vs Error Habits — ONLY when opponent has recorded matches */}
      {oppDossier.hasPointLog && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <section className="card-human rounded-3xl p-6 sm:p-7">
            <h3 className="font-serif-display text-lg font-semibold text-[#1E2420] mb-4">
              {t(
                `Pukulan winner tercatat ${oppTeam.name}`,
                `${oppTeam.name}'s recorded winning shots`
              )}
            </h3>
            <div className="space-y-3.5">
              {oppDossier.topWeapons.map((w) => {
                const max = Math.max(1, oppDossier.topWeapons[0]?.count || 1);
                return (
                  <div key={w.shot}>
                    <div className="flex justify-between text-xs font-medium mb-1">
                      <span className="text-[#1E2420]">{w.shot}</span>
                      <span className="font-mono-num font-semibold text-[#216E4E]">
                        {w.count} {t('winner', 'winners')}
                      </span>
                    </div>
                    <div className="h-2 bg-[#EFEAE0] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#214232] rounded-full"
                        style={{ width: `${(w.count / max) * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="card-human rounded-3xl p-6 sm:p-7">
            <h3 className="font-serif-display text-lg font-semibold text-[#1E2420] mb-4">
              {t(
                `Kesalahan sendiri tercatat ${oppTeam.name}`,
                `${oppTeam.name}'s recorded unforced errors`
              )}
            </h3>
            <div className="space-y-3.5">
              {oppDossier.topErrorLeaks.map((e) => {
                const max = Math.max(1, oppDossier.topErrorLeaks[0]?.count || 1);
                return (
                  <div key={e.shot}>
                    <div className="flex justify-between text-xs font-medium mb-1">
                      <span className="text-[#1E2420]">{e.shot}</span>
                      <span className="font-mono-num font-semibold text-[#B84A32]">
                        {e.count} {t('error', 'errors')}
                      </span>
                    </div>
                    <div className="h-2 bg-[#EFEAE0] rounded-full overflow-hidden">
                      <div
                        className="h-full bg-[#C85A32] rounded-full"
                        style={{ width: `${(e.count / max) * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 pt-3 border-t border-[#EFEAE0] flex flex-wrap gap-2">
              {ERROR_DIRECTIONS.filter((ed) => (oppDossier.errorDirections[ed] || 0) > 0).map(
                (ed) => (
                  <span
                    key={ed}
                    className="px-2.5 py-1 rounded-full bg-[#FAF2EE] text-[#9E4731] text-xs font-medium"
                  >
                    {formatErrorReason(ed)}: {oppDossier.errorDirections[ed]}×
                  </span>
                )
              )}
            </div>
          </section>
        </div>
      )}

      {/* Factual Observations Summary — ONLY when opponent has recorded matches */}
      {oppDossier.hasPointLog && factualSummaryCards.length > 0 && (
        <section className="card-human rounded-3xl p-6 sm:p-7">
          <div className="mb-5">
            <div className="text-xs font-semibold text-[#214232] mb-1">
              {t('Temuan faktual dari laga tercatat', 'Factual findings from recorded matches')}
            </div>
            <h2 className="font-serif-display text-xl sm:text-2xl font-semibold text-[#1E2420]">
              {t(
                `Ringkasan data tercatat ${oppTeam.name}`,
                `Recorded data summary for ${oppTeam.name}`
              )}
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {factualSummaryCards.map((item) => (
              <div
                key={item.title}
                className="bg-[#FAF8F4] border border-[#EAE4D9] rounded-2xl p-5 space-y-2"
              >
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#E7EFEA] text-[#214232] text-[11px] font-semibold">
                  {item.badge}
                </span>
                <h3 className="font-serif-display font-semibold text-base text-[#1E2420]">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-[#525A54] leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>

          {h2hMatches.length > 0 && (
            <div className="mt-5 pt-4 border-t border-[#EFEAE0] flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-[#525A54]">
                {t(
                  `Rekaman pertemuan langsung tersedia (${h2hMatches.length} pertandingan):`,
                  `Recorded head-to-head meeting(s) available (${h2hMatches.length}):`
                )}
              </span>
              <div className="flex flex-wrap gap-2">
                {h2hMatches.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onJumpToMatchPoint(m.id)}
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full bg-[#214232] text-[#FAF8F4] text-xs font-semibold hover:bg-[#183326] cursor-pointer"
                  >
                    <span>
                      {m.round} · {m.fixture} (
                      {m.sets.map((s) => `${s.homeGames}–${s.awayGames}`).join(', ')})
                    </span>
                    <ArrowUpRight className="w-3.5 h-3.5" />
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Saved Coach Bookmarks */}
      <section className="card-human rounded-3xl p-6 sm:p-7">
        <div className="mb-4">
          <h2 className="font-serif-display text-xl font-semibold text-[#1E2420] flex items-center gap-2">
            <BookOpen className="w-4 h-4 text-[#214232]" />
            <span>
              {t('Klip reli & catatan ruang ganti', 'Saved rally clips & locker-room notes')} (
              {teamBookmarks.length})
            </span>
          </h2>
          <p className="text-xs text-[#68706A] mt-0.5">
            {t(
              'Hanya berisi momen reli yang benar-benar Anda tandai sendiri dari halaman Catatan Laga.',
              'Contains strictly rallies bookmarked manually by you during match review.'
            )}
          </p>
        </div>

        {teamBookmarks.length === 0 ? (
          <div className="bg-[#FAF8F4] border border-[#EAE4D9] rounded-2xl p-6 text-center text-xs text-[#68706A]">
            {t(
              'Belum ada reli yang ditandai untuk klub ini. Anda dapat menandai reli mana saja dari halaman Catatan Laga.',
              'No rallies bookmarked for this club yet. You can bookmark any point from the Match Study view.'
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {teamBookmarks.map((bm) => {
              const m = matches.find((x) => x.id === bm.matchId);
              const pt = m?.points.find((p) => p.id === bm.pointId);
              const ownerTeam = teams.find((tm) => tm.id === bm.teamId);
              return (
                <div
                  key={bm.id}
                  className="bg-[#FAF8F4] border border-[#EAE4D9] rounded-2xl p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="px-2.5 py-0.5 rounded-full bg-[#E7EFEA] text-[#214232] text-[11px] font-semibold">
                        {formatBookmarkTag(bm.tag)}
                      </span>
                      <span className="text-xs text-[#68706A]">
                        {ownerTeam?.name || bm.teamId}
                      </span>
                    </div>

                    {m && pt && (
                      <div className="text-xs font-semibold text-[#1E2420] mb-1">
                        {m.homeTeamName} vs {m.awayTeamName} · #{pt.displayNumber} ({pt.timestamp}) ·{' '}
                        <span className="text-[#214232]">{pt.shotType}</span>
                      </div>
                    )}

                    <p className="text-xs text-[#525A54] leading-relaxed">{bm.note}</p>
                  </div>

                  <div className="flex items-center justify-between pt-2.5 border-t border-[#EAE4D9]">
                    {m && (
                      <button
                        type="button"
                        onClick={() => onJumpToMatchPoint(m.id)}
                        className="text-xs font-semibold text-[#214232] hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        {t('Buka pertandingan', 'Open match')}{' '}
                        <ArrowUpRight className="w-3.5 h-3.5" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteBookmark(bm.id)}
                      className="text-xs text-[#B84A32] hover:underline inline-flex items-center gap-1 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" /> {t('Hapus', 'Remove')}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
