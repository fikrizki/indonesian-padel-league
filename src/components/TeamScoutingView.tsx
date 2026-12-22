import React, { useMemo, useState } from 'react';
import {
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
import { ClubLogo } from './ClubLogo';
import { OfficialResults } from './Scoreboard';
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
          title: `Service points won: ${oppDossier.servePointsWonPct}%, Break conversion: ${oppDossier.breakPointConversionPct}%`,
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
        title: `Poin servis menang: ${oppDossier.servePointsWonPct}%, Konversi break: ${oppDossier.breakPointConversionPct}%`,
        detail: `${oppTeam.name} memenangkan ${oppDossier.servePointsWonPct}% poin saat servis (hold ${oppDossier.serviceGamesHoldPct}%)${myDossier.hasPointLog ? `, dibanding ${myTeam.name} sebesar ${myDossier.servePointsWonPct}% saat servis dan konversi break ${myDossier.breakPointConversionPct}%.` : '.'}`,
      },
    ];
  }, [oppDossier, myDossier, oppTeam.name, myTeam.name, lang, formatErrorReason]);

  return (
    <div className="space-y-12">
      <section>
        <h1 className="font-display text-6xl sm:text-8xl">{t('Studi tim', 'Team study')}</h1>
        <div className="mt-6 grid sm:grid-cols-[1fr_auto_1fr] items-end gap-x-5 gap-y-3">
          {([
            [t('Klub pertama', 'First club'), myTeamId, setMyTeamId, myDossier.matchesCount, 'border-gold'],
            [t('Klub kedua (lawan)', 'Second club (opponent)'), oppTeamId, setOppTeamId, oppDossier.matchesCount, 'border-ivory'],
          ] as const).map(([label, value, choose, count, edge], i) => (
            <React.Fragment key={label}>
              {i === 1 && <span aria-hidden="true" className="vs text-3xl sm:pb-9 text-center">vs</span>}
              <label className="block text-sm text-stone">
                {label}
                <select
                  value={value}
                  onChange={(e) => choose(e.target.value)}
                  className={`mt-1 block w-full min-h-14 px-3 rounded-md border-2 ${edge} bg-night font-display text-2xl text-ivory`}
                >
                  {teams.map((tm) => (
                    <option key={tm.id} value={tm.id}>
                      {tm.name}
                    </option>
                  ))}
                </select>
                <span className="block mt-1.5">{count} {t('laga tercatat', 'matches recorded')}</span>
              </label>
            </React.Fragment>
          ))}
        </div>
      </section>

      {!bothHavePointLog && (
        <section className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-t border-line pt-5">
          <p className="max-w-2xl text-sand">
            {t(
              'Winner dan error muncul setelah laga kedua klub dicatat lewat Input Skor. Sampai saat itu, di sini hanya ada data resmi SkorApp.',
              'Winners and errors appear once matches of both clubs are recorded in the Scorer. Until then this page shows official SkorApp data only.'
            )}
          </p>
          {recorded && (
            <button
              type="button"
              onClick={() => {
                setMyTeamId(recorded.homeTeamId);
                setOppTeamId(recorded.awayTeamId);
              }}
              className="shrink-0 px-4 py-2.5 rounded-md bg-gold text-midnight text-xs font-semibold hover:bg-gold-light cursor-pointer"
            >
              {t('Bandingkan', 'Compare')} {shortTeam(recorded.homeTeamName)} vs {shortTeam(recorded.awayTeamName)}
            </button>
          )}
        </section>
      )}

      <section>
        <h2 className="font-display text-4xl mb-5">{t('Rekor resmi SkorApp', 'Official SkorApp record')}</h2>
        <div className="grid md:grid-cols-2 gap-x-12 gap-y-8">
          {[myTeam, oppTeam].map((club, i) => (
            <div key={i} className={`border-t-2 pt-4 ${i === 0 ? 'border-gold' : 'border-ivory'}`}>
              <div className="flex items-center gap-4">
                <ClubLogo teamId={club.id} name={club.name} large className="w-24" />
                <h3 className="font-display text-3xl">{club.name}</h3>
              </div>
              <table className="w-full mt-3 text-left">
                <thead>
                  <tr className="text-sm text-stone">
                    <th className="py-1.5 font-normal">{t('Divisi', 'Division')}</th>
                    <th className="py-1.5 font-normal text-center">{t('Peringkat', 'Rank')}</th>
                    <th className="py-1.5 font-normal text-center">{t('Menang', 'Won')}</th>
                    <th className="py-1.5 font-normal text-center">{t('Kalah', 'Lost')}</th>
                    <th className="py-1.5 font-normal text-right">{t('Poin', 'Points')}</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-line border-y border-line">
                  {([[t('Putra', 'Men'), club.officialMen], [t('Putri', 'Women'), club.officialWomen]] as const).map(([label, row]) => (
                    <tr key={label}>
                      <th scope="row" className="py-2 font-normal">{label}</th>
                      <td className="py-2 text-center font-display text-4xl">{row.rank}</td>
                      <td className="py-2 text-center font-display text-2xl text-sand">{row.wins}</td>
                      <td className="py-2 text-center font-display text-2xl text-sand">{row.losses}</td>
                      <td className="py-2 text-right font-display text-2xl text-sand">{row.points}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-4 text-sand"><span className="text-stone">{t('Putra', 'Men')}:</span> {club.menRoster.join(', ')}</p>
              <p className="mt-2 text-sand"><span className="text-stone">{t('Putri', 'Women')}:</span> {club.womenRoster.join(', ')}</p>
            </div>
          ))}
        </div>
      </section>

      {relatedSkorAppTies.length > 0 && (
        <section>
          <h2 className="font-display text-3xl mb-3">{t('Hasil resmi kedua klub', 'Official results of both clubs')}</h2>
          <OfficialResults results={relatedSkorAppTies.slice(0, 6)} />
        </section>
      )}

      {/* Radar & Per-Match Numbers — ONLY when both clubs have recorded matches */}
      {bothHavePointLog && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
          <section className="lg:col-span-5 panel rounded-3xl p-6 sm:p-7 flex flex-col justify-between">
            <div>
              <h2 className="font-display text-2xl text-ivory">
                {t('Proporsi metrik laga tercatat', 'Recorded metric ratios')}
              </h2>
              <p className="text-xs text-stone mt-0.5">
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
                      stroke="var(--color-line)"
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
                      <line x1={cx} y1={cy} x2={xEnd} y2={yEnd} stroke="var(--color-line)" strokeWidth="1" />
                      <text
                        x={xLbl}
                        y={yLbl + 3}
                        textAnchor="middle"
                        className="fill-sand text-xs font-medium"
                      >
                        {cfg.label}
                      </text>
                    </g>
                  );
                })}

                <polygon
                  points={buildPolygonPoints(oppDossier.radarAxes)}
                  fill="var(--color-ivory)"
                  fillOpacity="0.12"
                  stroke="var(--color-ivory)"
                  strokeWidth="2"
                />

                <polygon
                  points={buildPolygonPoints(myDossier.radarAxes)}
                  fill="var(--color-gold)"
                  fillOpacity="0.25"
                  stroke="var(--color-gold)"
                  strokeWidth="2.2"
                />
              </svg>
            </div>

            <div className="flex flex-wrap items-center justify-center gap-5 text-xs font-semibold border-t border-line pt-3">
              <span className="inline-flex items-center gap-2 text-gold">
                <span className="w-3 h-3 bg-gold inline-block" />
                {myTeam.name}
              </span>
              <span className="inline-flex items-center gap-2 text-ivory">
                <span className="w-3 h-3 bg-ivory inline-block" />
                {oppTeam.name}
              </span>
            </div>
          </section>

          <section className="lg:col-span-7 panel rounded-3xl p-6 sm:p-7 space-y-6">
            <div>
              <h2 className="font-display text-2xl text-ivory">
                {t('Angka rekaman pertandingan', 'Recorded match figures')}
              </h2>
              <p className="text-xs text-stone mt-0.5">
                {t(
                  'Emas menunjukkan angka klub pertama, putih gading menunjukkan angka klub lawan.',
                  'Gold shows the first club; ivory shows the opponent.'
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
                  className="bg-dusk border border-line rounded-2xl p-4"
                >
                  <div className="text-xs text-stone">{card.label}</div>
                  <div className="mt-2 flex items-baseline justify-between gap-2">
                    <div>
                      <div className="font-display text-3xl text-gold">
                        {card.myVal}
                      </div>
                      <div className="text-xs font-medium text-stone">
                        {myTeam.monogram}
                      </div>
                    </div>
                    <span className="text-xs text-stone">vs</span>
                    <div className="text-right">
                      <div className="font-display text-3xl text-ivory">
                        {card.oppVal}
                      </div>
                      <div className="text-xs font-medium text-stone">
                        {oppTeam.monogram}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>

            {/* Left vs Right Balance */}
            <div className="panel-plain rounded-2xl p-4 space-y-3">
              <div className="text-xs font-semibold text-ivory">
                {t(
                  `Kontribusi sisi lapangan tercatat (${oppTeam.name})`,
                  `Recorded court-side split (${oppTeam.name})`
                )}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                <div className="bg-night border border-line rounded-xl p-3.5">
                  <div className="font-semibold text-ivory">
                    {t('Slot Kiri (Left)', 'Left Slot')}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between font-num">
                    <span className="text-win font-semibold">
                      {oppDossier.leftSideWinners}W
                    </span>
                    <span className="text-loss font-semibold">{oppDossier.leftSideUE}UE</span>
                    <span className="px-2.5 py-0.5 rounded-md bg-line font-semibold text-ivory">
                      {oppDossier.leftSideWinners - oppDossier.leftSideUE >= 0
                        ? `+${oppDossier.leftSideWinners - oppDossier.leftSideUE}`
                        : oppDossier.leftSideWinners - oppDossier.leftSideUE}
                    </span>
                  </div>
                </div>

                <div className="bg-night border border-line rounded-xl p-3.5">
                  <div className="font-semibold text-ivory">
                    {t('Slot Kanan (Right)', 'Right Slot')}
                  </div>
                  <div className="mt-1.5 flex items-center justify-between font-num">
                    <span className="text-win font-semibold">
                      {oppDossier.rightSideWinners}W
                    </span>
                    <span className="text-loss font-semibold">{oppDossier.rightSideUE}UE</span>
                    <span className="px-2.5 py-0.5 rounded-md bg-line font-semibold text-ivory">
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
          <section className="panel rounded-3xl p-6 sm:p-7">
            <h3 className="font-display text-2xl text-ivory mb-4">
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
                      <span className="text-ivory">{w.shot}</span>
                      <span className="font-num font-semibold text-win">
                        {w.count} {t('winner', 'winners')}
                      </span>
                    </div>
                    <div className="h-2 bg-line overflow-hidden">
                      <div
                        className="h-full bg-gold"
                        style={{ width: `${(w.count / max) * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="panel rounded-3xl p-6 sm:p-7">
            <h3 className="font-display text-2xl text-ivory mb-4">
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
                      <span className="text-ivory">{e.shot}</span>
                      <span className="font-num font-semibold text-loss">
                        {e.count} {t('error', 'errors')}
                      </span>
                    </div>
                    <div className="h-2 bg-line overflow-hidden">
                      <div
                        className="h-full bg-loss"
                        style={{ width: `${(e.count / max) * 100}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="mt-4 pt-3 border-t border-line flex flex-wrap gap-2">
              {ERROR_DIRECTIONS.filter((ed) => (oppDossier.errorDirections[ed] || 0) > 0).map(
                (ed) => (
                  <span
                    key={ed}
                    className="px-2.5 py-1 rounded-md bg-loss/12 text-loss text-xs font-medium"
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
        <section className="panel rounded-3xl p-6 sm:p-7">
          <div className="mb-5">
            <div className="text-xs font-semibold text-gold mb-1">
              {t('Temuan faktual dari laga tercatat', 'Factual findings from recorded matches')}
            </div>
            <h2 className="font-display text-3xl sm:text-4xl text-ivory">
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
                className="bg-dusk border border-line rounded-2xl p-5 space-y-2"
              >
                <span className="inline-block px-2.5 py-0.5 rounded-md bg-gold/12 text-gold text-xs font-semibold">
                  {item.badge}
                </span>
                <h3 className="font-display text-xl text-ivory">
                  {item.title}
                </h3>
                <p className="text-xs sm:text-sm text-sand leading-relaxed">{item.detail}</p>
              </div>
            ))}
          </div>

          {h2hMatches.length > 0 && (
            <div className="mt-5 pt-4 border-t border-line flex flex-wrap items-center justify-between gap-3">
              <span className="text-xs text-sand">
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
                    className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-gold text-midnight text-xs font-semibold hover:bg-gold-light cursor-pointer"
                  >
                    <span>
                      {m.round}, {m.fixture} (
                      {m.sets.map((s) => `${s.homeGames}–${s.awayGames}`).join(', ')})
                    </span>
                  </button>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Saved Coach Bookmarks */}
      <section>
        <div className="mb-4">
          <h2 className="font-display text-3xl text-ivory">
            <span>
              {t('Klip reli & catatan ruang ganti', 'Saved rally clips & locker-room notes')} (
              {teamBookmarks.length})
            </span>
          </h2>
          <p className="text-xs text-stone mt-0.5">
            {t(
              'Hanya berisi momen reli yang benar-benar Anda tandai sendiri dari halaman Catatan Laga.',
              'Contains strictly rallies bookmarked manually by you during match review.'
            )}
          </p>
        </div>

        {teamBookmarks.length === 0 ? (
          <div className="border-t border-line pt-4 text-sand">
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
                  className="bg-dusk border border-line rounded-2xl p-4 flex flex-col justify-between gap-3"
                >
                  <div>
                    <div className="flex items-center justify-between gap-2 mb-2">
                      <span className="px-2.5 py-0.5 rounded-md bg-gold/12 text-gold text-xs font-semibold">
                        {formatBookmarkTag(bm.tag)}
                      </span>
                      <span className="text-xs text-stone">
                        {ownerTeam?.name || bm.teamId}
                      </span>
                    </div>

                    {m && pt && (
                      <div className="text-xs font-semibold text-ivory mb-1">
                        {m.homeTeamName} vs {m.awayTeamName}, #{pt.displayNumber} ({pt.timestamp}),{' '}
                        <span className="text-gold">{pt.shotType}</span>
                      </div>
                    )}

                    <p className="text-xs text-sand leading-relaxed">{bm.note}</p>
                  </div>

                  <div className="flex items-center justify-between pt-2.5 border-t border-line">
                    {m && (
                      <button
                        type="button"
                        onClick={() => onJumpToMatchPoint(m.id)}
                        className="text-xs font-semibold text-gold hover:underline flex items-center gap-1 cursor-pointer"
                      >
                        {t('Buka pertandingan', 'Open match')}{' '}
                          </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onDeleteBookmark(bm.id)}
                      className="text-xs text-loss hover:underline inline-flex items-center gap-1 cursor-pointer"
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
