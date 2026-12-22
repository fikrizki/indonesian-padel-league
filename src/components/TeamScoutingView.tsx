import React, { useMemo, useState } from 'react';
import {
  ArrowUpRight,
  BookOpen,
  Trash2,
} from 'lucide-react';
import {
  ERROR_DIRECTIONS,
  type ClubTeam,
  type CoachStudyBookmark,
  type MatchRecord,
} from '../types/padel';
import { computeTeamTacticalDossier } from '../utils/analyticsEngine';
import { useLanguage } from '../i18n/LanguageContext';
import { CourtLinesPattern, TeamMonogram } from './Brand';

interface TeamScoutingViewProps {
  teams: ClubTeam[];
  matches: MatchRecord[];
  initialMyTeamId?: string;
  initialOpponentId?: string;
  bookmarks: CoachStudyBookmark[];
  onDeleteBookmark: (id: string) => void;
  onJumpToMatchPoint: (matchId: string) => void;
}

export const TeamScoutingView: React.FC<TeamScoutingViewProps> = ({
  teams,
  matches,
  initialMyTeamId = 'belio',
  initialOpponentId = 'yasika',
  bookmarks,
  onDeleteBookmark,
  onJumpToMatchPoint,
}) => {
  const { lang, t, formatErrorReason, formatBookmarkTag } = useLanguage();
  const [myTeamId, setMyTeamId] = useState(initialMyTeamId);
  const [oppTeamId, setOppTeamId] = useState(
    initialOpponentId === initialMyTeamId ? 'aubry' : initialOpponentId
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

  const h2hMatches = useMemo(
    () =>
      matches.filter(
        (m) =>
          (m.homeTeamId === myTeam.id && m.awayTeamId === oppTeam.id) ||
          (m.homeTeamId === oppTeam.id && m.awayTeamId === myTeam.id)
      ),
    [matches, myTeam.id, oppTeam.id]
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
    { key: 'aerialPower' as const, label: t('Serangan atas', 'Aerial power') },
    { key: 'netPrecision' as const, label: t('Volea net', 'Net volleys') },
    { key: 'errorDiscipline' as const, label: t('Minim error', 'Low errors') },
    { key: 'serveDominance' as const, label: t('Kuat servis', 'Serve control') },
    { key: 'breakClutch' as const, label: t('Peluang break', 'Break clutch') },
    { key: 'staminaSet3' as const, label: t('Daya tahan', 'Set 3 stamina') },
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

  const tacticalBlueprint = useMemo(() => {
    const oppLeftDiff = oppDossier.leftSideWinners - oppDossier.leftSideUE;
    const oppRightDiff = oppDossier.rightSideWinners - oppDossier.rightSideUE;
    const leftWeaker = oppLeftDiff <= oppRightDiff;

    const weakerSideId = leftWeaker ? 'kiri (Revés)' : 'kanan (Drive)';
    const strongerSideId = leftWeaker ? 'kanan (Drive)' : 'kiri (Revés)';
    const weakerSideEn = leftWeaker ? 'left (Revés)' : 'right (Drive)';
    const strongerSideEn = leftWeaker ? 'right (Drive)' : 'left (Revés)';

    const topWeapon = oppDossier.topWeapons[0]?.shot || 'Smash';
    const topLeak = oppDossier.topErrorLeaks[0]?.shot || 'Service Return';
    const worstErrDir = ERROR_DIRECTIONS.slice().sort(
      (a, b) => (oppDossier.errorDirections[b] || 0) - (oppDossier.errorDirections[a] || 0)
    )[0];

    const sideStatStr = leftWeaker
      ? `${oppLeftDiff >= 0 ? `+${oppLeftDiff}` : oppLeftDiff} (${oppDossier.leftSideWinners}W / ${oppDossier.leftSideUE}UE)`
      : `${oppRightDiff >= 0 ? `+${oppRightDiff}` : oppRightDiff} (${oppDossier.rightSideWinners}W / ${oppDossier.rightSideUE}UE)`;

    if (lang === 'en') {
      return [
        {
          badge: 'Target distribution ("Fridge")',
          title: `Direct traffic toward their ${weakerSideEn} court`,
          detail: `${oppTeam.name}'s ${weakerSideEn} side carries a softer net differential of ${sideStatStr} compared to their ${strongerSideEn} side. Channel 65%+ of cross-court Chiquitas and deep Lobs there to cool down their main finisher.`,
        },
        {
          badge: 'Triggering errors',
          title: `Test their ${topLeak} (${formatErrorReason(worstErrDir)})`,
          detail: `Their most frequent unforced errors come off the ${topLeak} (${oppDossier.topErrorLeaks[0]?.count || 0} errors), most often missing "${formatErrorReason(worstErrDir)}". Keep volleys low to their feet to force awkward upward lifts.`,
        },
        {
          badge: 'Neutralizing their best shot',
          title: `Take away easy setups for their ${topWeapon}`,
          detail: `${oppTeam.name} finishes most points with the ${topWeapon} (${oppDossier.topWeapons[0]?.count || 0} winners). Avoid short lobs inside the 6.95m service line; push high balls deep toward the 4m back glass before they can set their feet.`,
        },
        {
          badge: 'Service & break windows',
          title: 'Attack second serves on 15–30 and 30–40',
          detail: `They win ${oppDossier.servePointsWonPct}% of service points (${oppDossier.serviceGamesHoldPct}% holds), while your squad wins ${myDossier.servePointsWonPct}%. Mix deep return lobs early in return games so your ${myDossier.breakPointConversionPct}% break conversion gets clean looks.`,
        },
      ];
    }

    return [
      {
        badge: 'Arah distribusi bola ("Kulkas")',
        title: `Fokuskan tekanan ke sisi ${weakerSideId} lawan`,
        detail: `Dari rekaman pertandingan, sisi ${weakerSideId} ${oppTeam.name} mencatat selisih ${sideStatStr}, lebih rentan dibanding sisi ${strongerSideId}. Arahkan mayoritas Chikita dan Lob silang ke sana agar eksekutor utama mereka jarang mendapat bola nyaman.`,
      },
      {
        badge: 'Memancing kesalahan sendiri',
        title: `Uji ketahanan ${topLeak} mereka (${formatErrorReason(worstErrDir)})`,
        detail: `Kehilangan poin gratis terbanyak ${oppTeam.name} berasal dari pukulan ${topLeak} (${oppDossier.topErrorLeaks[0]?.count || 0} kali), dengan kecenderungan bola mati "${formatErrorReason(worstErrDir)}". Kirim bola rendah ke arah kaki saat mereka bergerak maju.`,
      },
      {
        badge: 'Meredam senjata lawan',
        title: `Jangan beri bola tanggung untuk ${topWeapon}`,
        detail: `${oppTeam.name} paling sering mematikan reli lewat ${topWeapon} (${oppDossier.topWeapons[0]?.count || 0} winner). Pastikan Lob melambung tinggi melewati garis servis 6,95m hingga mendekati kaca belakang sebelum mereka sempat mengatur pijakan.`,
      },
      {
        badge: 'Momen servis & break',
        title: 'Ambil inisiatif return pada skor 15–30 dan 30–40',
        detail: `Penguasaan poin servis lawan berada di angka ${oppDossier.servePointsWonPct}% (hold ${oppDossier.serviceGamesHoldPct}%), sedangkan tim Anda ${myDossier.servePointsWonPct}%. Variasikan return Lob dalam pada servis kedua lawan untuk memaksimalkan konversi break tim Anda (${myDossier.breakPointConversionPct}%).`,
      },
    ];
  }, [oppDossier, myDossier, oppTeam.name, lang, formatErrorReason]);

  return (
    <div className="space-y-8">
      {/* Stadium Team Pairing Header */}
      <section className="hero-stadium rounded-[28px] p-6 sm:p-9">
        <CourtLinesPattern className="pointer-events-none absolute -right-16 top-0 w-[620px] text-white/[0.08]" />
        <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-7">
          <div className="max-w-2xl space-y-3">
            <div className="eyebrow text-[#ECC27A]">
              {t('Ruang persiapan taktik antar klub', 'Club tactical preparation room')}
            </div>
            <h1 className="font-serif-display text-3xl sm:text-4xl lg:text-[44px] font-semibold leading-[1.08] text-[#F6F3E9]">
              {t('Kenali kebiasaan tim sendiri, ', 'Know your own habits, ')}
              <span className="italic text-[#ECC27A]">
                {t('pelajari celah calon lawan.', 'uncover your opponent’s patterns.')}
              </span>
            </h1>
            <p className="text-sm text-[#DCE4DA]/75 leading-relaxed">
              {t(
                'Pilih klub Anda dan lawan berikutnya untuk membandingkan gaya bermain dari seluruh reli yang sudah direkam musim ini.',
                'Choose your club and an upcoming opponent to compare playing styles across every rally recorded this season.'
              )}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 min-w-[300px] lg:min-w-[490px]">
            <div className="rounded-2xl border border-white/12 bg-white/[0.07] backdrop-blur-md p-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <label className="eyebrow text-[10px] text-[#9FD0B4]">
                  {t('Klub Anda', 'Your club')}
                </label>
                <TeamMonogram team={myTeam} size="xs" />
              </div>
              <select
                aria-label={t('Pilih klub Anda', 'Choose your club')}
                value={myTeamId}
                onChange={(e) => setMyTeamId(e.target.value)}
                className="w-full bg-[#F8F5EE] text-[#17211B] border border-white/20 rounded-xl px-2.5 py-2 text-[11px] font-semibold"
              >
                {teams.map((tm) => (
                  <option key={tm.id} value={tm.id}>
                    {tm.name}
                  </option>
                ))}
              </select>
              <div className="text-[11px] text-white/65 mt-2">
                {myDossier.matchesCount} {t('laga tercatat', 'matches logged')}
              </div>
            </div>

            <div className="rounded-2xl border border-white/12 bg-white/[0.07] backdrop-blur-md p-4">
              <div className="flex items-center justify-between gap-2 mb-2">
                <label className="eyebrow text-[10px] text-[#F0A087]">
                  {t('Lawan yang dipelajari', 'Opponent to study')}
                </label>
                <TeamMonogram team={oppTeam} size="xs" />
              </div>
              <select
                aria-label={t('Pilih lawan', 'Choose opponent')}
                value={oppTeamId}
                onChange={(e) => setOppTeamId(e.target.value)}
                className="w-full bg-[#F8F5EE] text-[#17211B] border border-white/20 rounded-xl px-2.5 py-2 text-[11px] font-semibold"
              >
                {teams.map((tm) => (
                  <option key={tm.id} value={tm.id}>
                    {tm.name}
                  </option>
                ))}
              </select>
              <div className="text-[11px] text-white/65 mt-2">
                {oppDossier.matchesCount} {t('laga tercatat', 'matches logged')}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Radar + Average Match Numbers */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        <section className="lg:col-span-5 card-human rounded-3xl p-6 sm:p-7 flex flex-col justify-between">
          <div>
            <div className="eyebrow text-[#216E4E]">{t('Radar taktik', 'Tactical radar')}</div>
            <h2 className="font-serif-display text-xl sm:text-2xl font-semibold text-[#17211B] mt-1">
              {t('Peta karakter permainan', 'Playing style shape')}
            </h2>
            <p className="text-xs text-[#68706A] mt-1">
              {t(
                'Perbandingan enam aspek permainan berdasarkan rekaman pertandingan.',
                'Six-dimension comparison built from recorded match rallies.'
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
                const xLbl = cx + Math.cos(angle) * (maxR + 26);
                const yLbl = cy + Math.sin(angle) * (maxR + 18);
                return (
                  <g key={cfg.key}>
                    <line x1={cx} y1={cy} x2={xEnd} y2={yEnd} stroke="#E8E2D8" strokeWidth="1" />
                    <text
                      x={xLbl}
                      y={yLbl + 3}
                      textAnchor="middle"
                      className="fill-[#4A524C] text-[9.5px] font-medium"
                    >
                      {cfg.label}
                    </text>
                  </g>
                );
              })}

              <polygon
                points={buildPolygonPoints(oppDossier.radarAxes)}
                fill="#C2552F"
                fillOpacity="0.14"
                stroke="#C2552F"
                strokeWidth="2"
              />

              <polygon
                points={buildPolygonPoints(myDossier.radarAxes)}
                fill="#1B4232"
                fillOpacity="0.22"
                stroke="#1B4232"
                strokeWidth="2.2"
              />
            </svg>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-5 text-xs font-semibold border-t border-[#EFEAE0] pt-3">
            <span className="inline-flex items-center gap-2 text-[#1B4232]">
              <TeamMonogram team={myTeam} size="xs" />
              {myTeam.name}
            </span>
            <span className="inline-flex items-center gap-2 text-[#C2552F]">
              <TeamMonogram team={oppTeam} size="xs" />
              {oppTeam.name}
            </span>
          </div>
        </section>

        <section className="lg:col-span-7 card-human rounded-3xl p-6 sm:p-7 space-y-6">
          <div>
            <div className="eyebrow text-[#B84A32]">{t('Perbandingan angka', 'Head-to-head numbers')}</div>
            <h2 className="font-serif-display text-xl sm:text-2xl font-semibold text-[#17211B] mt-1">
              {t('Rata-rata angka per pertandingan', 'Per-match statistical averages')}
            </h2>
            <p className="text-xs text-[#68706A] mt-1">
              {t(
                'Hijau menunjukkan angka klub Anda, terakota menunjukkan angka lawan.',
                'Forest green shows your club; terracotta shows the opponent.'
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
                      {myTeam.shortCode}
                    </div>
                  </div>
                  <span className="text-[11px] text-[#9A9F9B]">vs</span>
                  <div className="text-right">
                    <div className="font-serif-display text-xl font-semibold text-[#C85A32]">
                      {card.oppVal}
                    </div>
                    <div className="text-[10px] font-medium text-[#68706A]">
                      {oppTeam.shortCode}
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
                `Keseimbangan sisi lapangan ${oppTeam.name}`,
                `${oppTeam.name} left vs. right court balance`
              )}
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div className="bg-white border border-[#E5DFD3] rounded-xl p-3.5">
                <div className="font-semibold text-[#1E2420]">
                  {t('Sisi kiri (Revés)', 'Left side (Revés)')}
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
                  {t('Sisi kanan (Drive)', 'Right side (Drive)')}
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

      {/* Opponent Weapons vs Error Habits */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        <section className="card-human rounded-3xl p-6 sm:p-7">
          <h3 className="font-serif-display text-lg font-semibold text-[#1E2420] mb-4">
            {t(`Pukulan terkuat ${oppTeam.name}`, `${oppTeam.name}'s best winning shots`)}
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
            {t(`Titik rawan error ${oppTeam.name}`, `${oppTeam.name}'s common error leaks`)}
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
            {ERROR_DIRECTIONS.filter(
              (ed, idx) => idx < 4 || (oppDossier.errorDirections[ed] || 0) > 0
            ).map((ed) => (
              <span
                key={ed}
                className="px-2.5 py-1 rounded-full bg-[#FAF2EE] text-[#9E4731] text-xs font-medium"
              >
                {formatErrorReason(ed)}: {oppDossier.errorDirections[ed] || 0}×
              </span>
            ))}
          </div>
        </section>
      </div>

      {/* Coaching Gameplan Blueprint */}
      <section className="card-human rounded-3xl p-6 sm:p-7">
        <div className="mb-5">
          <div className="text-xs font-semibold text-[#214232] mb-1">
            {t('Rangkuman saran pelatih berbasis data', 'Data-informed coaching notes')}
          </div>
          <h2 className="font-serif-display text-xl sm:text-2xl font-semibold text-[#1E2420]">
            {t(
              `Rencana permainan ${myTeam.name} menghadapi ${oppTeam.name}`,
              `Gameplan for ${myTeam.name} against ${oppTeam.name}`
            )}
          </h2>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {tacticalBlueprint.map((item, idx) => (
            <div
              key={item.title}
              className="bg-[#FAF8F4] border border-[#EAE4D9] rounded-2xl p-5 space-y-2 transition-colors hover:border-[#D4C9B6]"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#E7EFEA] text-[#1B4232] text-[11px] font-semibold">
                  {item.badge}
                </span>
                <span className="font-serif-display text-xl font-semibold text-[#D4C9B6] leading-none">
                  0{idx + 1}
                </span>
              </div>
              <h3 className="font-serif-display font-semibold text-base text-[#17211B]">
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
                `Ada ${h2hMatches.length} catatan pertemuan langsung kedua klub ini:`,
                `${h2hMatches.length} recorded head-to-head meeting(s) available:`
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
              'Momen penting yang ditandai pelatih saat meninjau pertandingan.',
              'Key rallies bookmarked by coaching staff during match review.'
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
                        {ownerTeam?.shortCode || bm.teamId}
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
