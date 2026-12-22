import React, { useMemo, useState } from 'react';
import {
  ERROR_DIRECTIONS,
  SHOT_TYPES,
  type ClubTeam,
  type CoachStudyBookmark,
  type ErrorDirection,
  type MatchRecord,
  type ShotType,
} from '../types/padel';
import { useLeague } from '../data/db';
import {
  computeLeaguePlayerLeaderboard,
  computeLeagueStandings,
} from '../utils/analyticsEngine';
import { useLanguage } from '../i18n/LanguageContext';
import { ClubLogo } from './ClubLogo';
import { MatchCard, OfficialResults, Scoreboard, officialScore } from './Scoreboard';

const LINK = 'min-h-11 min-w-11 text-gold font-semibold hover:underline underline-offset-4 cursor-pointer';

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
  const { results } = useLeague();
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

  const scopedSkorAppResults = useMemo(() => {
    if (selectedClubView === 'ALL') return results.slice(0, 6);
    return results
      .filter((r) => r.homeTeamId === selectedClubView || r.awayTeamId === selectedClubView)
      .slice(0, 6);
  }, [selectedClubView, results]);

  const activeClub = useMemo(
    () => teams.find((tm) => tm.id === selectedClubView) || null,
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
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 6);

    const topErrorShots = SHOT_TYPES.map((shot) => ({ shot, count: errorShots[shot] }))
      .filter((x) => x.count > 0)
      .sort((a, b) => b.count - a.count)
      .slice(0, 4);

    const serveWinPct = servePtsTotal > 0 ? Math.round((servePtsWon / servePtsTotal) * 100) : 0;

    return {
      hasPointData: totalPoints > 0,
      totalPoints,
      winners,
      unforcedErrors,
      serveWinPct,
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

  const rivalOf = (clubId: string) => (teams.find((tm) => tm.id !== clubId) ?? teams[0]).id;

  const clubStandingRow = useMemo(
    () =>
      selectedClubView === 'ALL'
        ? null
        : standings.find((s) => s.team.id === selectedClubView) || null,
    [standings, selectedClubView]
  );

  const latest = scopedSkorAppResults[0];
  const share = (n: number) => `${(n / Math.max(telemetry.winners, telemetry.unforcedErrors, 1)) * 100}%`;

  return (
    <div className="space-y-14">
      <section className="grid lg:grid-cols-12 gap-x-12 gap-y-10 items-end">
        <div className="lg:col-span-6 space-y-5">
          {activeClub && <ClubLogo teamId={activeClub.id} name={activeClub.name} large className="w-32" />}
          <h1 className="font-display text-6xl sm:text-8xl">
            {activeClub ? (
              activeClub.name
            ) : (
              <>
                {t('Setiap reli', 'Every rally')}{' '}
                <span className="outlined block">{t('dicatat', 'on record')}</span>
              </>
            )}
          </h1>
          <p className="max-w-lg text-lg text-sand">
            {activeClub
              ? t(
                  `Peringkat ${activeClub.officialMen.rank} Putra dan ${activeClub.officialWomen.rank} Putri di SkorApp.`,
                  `Ranked ${activeClub.officialMen.rank} in Men and ${activeClub.officialWomen.rank} in Women on SkorApp.`
                )
              : t(
                  'Hasil resmi liga dari SkorApp, ditambah winner dan error tiap pemain dari laga yang Anda catat.',
                  'Official league results from SkorApp, plus every player’s winners and errors from the matches you record.'
                )}
          </p>
          <div className="flex flex-wrap items-end gap-3">
            <button
              type="button"
              onClick={onStartLiveRecorder}
              className="min-h-12 px-6 rounded-md bg-gold text-midnight hover:bg-gold-light font-semibold cursor-pointer"
            >
              {t('Catat laga baru', 'Record new match')}
            </button>
            <label className="flex-1 min-w-60 max-w-sm text-sm text-stone">
              {t('Tampilkan data', 'Show data for')}
              <select
                value={selectedClubView}
                onChange={(e) => setSelectedClubView(e.target.value)}
                className="mt-1 block w-full min-h-12 px-3 rounded-md border border-edge bg-night text-base text-ivory"
              >
                <option value="ALL">{t('Seluruh liga', 'The whole league')}</option>
                {teams.map((team) => (
                  <option key={team.id} value={team.id}>
                    {team.name}
                  </option>
                ))}
              </select>
            </label>
          </div>
        </div>

        {latest && (
          <div className="lg:col-span-6 border-t-2 border-gold pt-4">
            <h2 className="text-stone">
              {t('Hasil terakhir', 'Latest result')}, {latest.division}, {latest.round}
            </h2>
            <Scoreboard {...officialScore(latest)} large />
          </div>
        )}
      </section>

      {telemetry.hasPointData && (
        <section className="panel rounded-3xl p-5 sm:p-8 grid lg:grid-cols-12 gap-x-12 gap-y-8 items-center">
          <div className="lg:col-span-7 space-y-5">
            {([
              [t('Winner', 'Winners'), telemetry.winners, 'text-win', 'bg-win'],
              [t('Error sendiri', 'Unforced errors'), telemetry.unforcedErrors, 'text-loss', 'bg-loss'],
            ] as const).map(([label, count, text, bar]) => (
              <div key={label}>
                <div className="flex items-baseline justify-between gap-4">
                  <h2 className="text-lg">{label}</h2>
                  <span className={`font-display text-6xl sm:text-7xl ${text}`}>
                    {count.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')}
                  </span>
                </div>
                <div className="mt-2 h-2 bg-line">
                  <div className={`h-full ${bar}`} style={{ width: share(count) }} />
                </div>
              </div>
            ))}
          </div>
          <dl className="lg:col-span-5 divide-y divide-line">
            {[
              [t('Poin tercatat', 'Points recorded'), telemetry.totalPoints.toLocaleString(lang === 'id' ? 'id-ID' : 'en-US')],
              [t('Poin menang saat servis', 'Points won on serve'), `${telemetry.serveWinPct}%`],
              [t('Break point berhasil', 'Break points won'), telemetry.breakLabel],
              ...(clubStandingRow
                ? [[t('Menang dan kalah Putra (SkorApp)', 'Men’s wins and losses (SkorApp)'), `${clubStandingRow.wins}–${clubStandingRow.losses}`]]
                : []),
            ].map(([label, value]) => (
              <div key={label} className="flex items-baseline justify-between gap-4 py-2.5">
                <dt className="text-sand">{label}</dt>
                <dd className="font-display text-3xl">{value}</dd>
              </div>
            ))}
          </dl>
        </section>
      )}

      <section>
        <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 mb-5">
          <h2 className="font-display text-4xl">{t('Laga yang dicatat', 'Recorded matches')}</h2>
          {activeClub && (
            <button type="button" className={LINK} onClick={() => onOpenTeamScouting(activeClub.id, rivalOf(activeClub.id))}>
              {t('Buka ruang studi klub', 'Open club study room')}
            </button>
          )}
        </div>
        {scopedMatches.length === 0 ? (
          <p className="max-w-xl text-sand">
            {activeClub
              ? t(`Belum ada laga ${activeClub.name} yang dicatat.`, `No ${activeClub.name} match recorded yet.`)
              : t('Belum ada laga yang dicatat.', 'No matches recorded yet.')}{' '}
            {t(
              'Catat laga lewat Input Skor, lalu statistiknya muncul di sini.',
              'Record a match in the Scorer and its statistics appear here.'
            )}
          </p>
        ) : (
          <div className="grid md:grid-cols-2 xl:grid-cols-3 gap-4">
            {scopedMatches.map((m) => (
              <MatchCard key={m.id} match={m} onOpen={() => onOpenMatchAnalysis(m.id)} />
            ))}
          </div>
        )}
      </section>

      {telemetry.hasPointData && (
        <div className="grid lg:grid-cols-2 gap-x-12 gap-y-10">
          <section>
            <h2 className="font-display text-3xl mb-4">{t('Pukulan yang menghasilkan poin', 'Winning strokes')}</h2>
            <ShotBars items={telemetry.topWinnerShots} bar="bg-win" />
          </section>
          <section>
            <h2 className="font-display text-3xl mb-4">{t('Pukulan yang sering gagal', 'Strokes that miss')}</h2>
            <ShotBars items={telemetry.topErrorShots} bar="bg-loss" />
            <p className="mt-5 text-sand">
              {t('Arah error', 'Where errors go')}:{' '}
              {ERROR_DIRECTIONS.filter((d) => telemetry.errorDirs[d] > 0)
                .sort((a, b) => telemetry.errorDirs[b] - telemetry.errorDirs[a])
                .slice(0, 4)
                .map((d) => `${formatErrorReason(d)} ${telemetry.errorDirs[d]}`)
                .join(', ') || t('belum dicatat', 'not recorded')}
              .
            </p>
          </section>
        </div>
      )}

      {scopedSkorAppResults.length > 1 && (
        <section>
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 mb-3">
            <h2 className="font-display text-4xl">{t('Hasil resmi lainnya', 'More official results')}</h2>
            <button type="button" onClick={onOpenStandings} className={LINK}>
              {t('Semua hasil di Klasemen', 'All results in Standings')}
            </button>
          </div>
          <OfficialResults results={scopedSkorAppResults.slice(1, 5)} />
        </section>
      )}

      <div className="grid lg:grid-cols-12 gap-x-12 gap-y-12">
        <section className="lg:col-span-7">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 mb-3">
            <h2 className="font-display text-3xl">{t('Klasemen Putra', 'Men’s standings')}</h2>
            <button type="button" onClick={onOpenStandings} className={LINK}>
              {t('Klasemen lengkap', 'Full standings')}
            </button>
          </div>
          <ol className="divide-y divide-line border-t border-line">
            {standings.map((row, idx) => (
              <li key={row.team.id} className="py-2 flex items-center gap-4">
                <span className="w-7 font-display text-3xl text-stone">{idx + 1}</span>
                <ClubLogo teamId={row.team.id} name={row.team.name} />
                <span className="min-w-0 flex-1">
                  <strong className="block font-semibold truncate">{row.team.name}</strong>
                  <span className="text-sm text-stone">
                    {t(`${row.wins} menang, ${row.losses} kalah`, `${row.wins} won, ${row.losses} lost`)}
                  </span>
                </span>
                <span className="text-right">
                  <strong className="font-display text-2xl">{row.leaguePoints}</strong>{' '}
                  <span className="text-sm text-stone">{t('poin', 'pts')}</span>
                </span>
                <button
                  type="button"
                  aria-label={t(`Pelajari ${row.team.name}`, `Study ${row.team.name}`)}
                  onClick={() => onOpenTeamScouting(row.team.id, rivalOf(row.team.id))}
                  className={LINK}
                >
                  {t('Pelajari', 'Study')}
                </button>
              </li>
            ))}
          </ol>
        </section>

        <section className="lg:col-span-5">
          <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-2 mb-3">
            <h2 className="font-display text-3xl">
              {activeClub ? t(`Pemain ${activeClub.name}`, `${activeClub.name} players`) : t('Pemain', 'Players')}
            </h2>
            <button type="button" onClick={onOpenPlayersData} className={LINK}>
              {t('Semua pemain', 'All players')}
            </button>
          </div>
          {scopedPlayers.length > 0 ? (
            <ol className="divide-y divide-line border-t border-line">
              {scopedPlayers.map((p) => (
                <li key={`${p.name}-${p.clubId}`} className="py-2.5 flex items-center justify-between gap-4">
                  <span className="min-w-0">
                    <strong className="block font-semibold truncate">{p.name}</strong>
                    <span className="block text-sm text-stone truncate">
                      {[p.clubName, p.mvpCount > 0 && `${p.mvpCount}× MVP`].filter(Boolean).join(', ')}
                    </span>
                  </span>
                  <span className="shrink-0 flex gap-4 text-right text-sm text-stone">
                    <span><strong className="block font-display text-3xl text-win">{p.winners}</strong> winner</span>
                    <span><strong className="block font-display text-3xl text-loss">{p.unforcedErrors}</strong> error</span>
                  </span>
                </li>
              ))}
            </ol>
          ) : activeClub ? (
            <div className="space-y-4 text-sand">
              <p>
                {t(
                  'Belum ada statistik untuk pemain klub ini. Skuad resmi di SkorApp:',
                  'No statistics for this club yet. The official squad on SkorApp:'
                )}
              </p>
              <p><strong className="block text-ivory">{t('Putra', 'Men')}</strong>{activeClub.menRoster.join(', ')}</p>
              <p><strong className="block text-ivory">{t('Putri', 'Women')}</strong>{activeClub.womenRoster.join(', ')}</p>
            </div>
          ) : (
            <p className="text-sand">
              {t('Terisi setelah laga pertama dicatat.', 'Fills in once the first match is recorded.')}
            </p>
          )}

          <p className="mt-8 pt-4 border-t border-line text-sand">
            {bookmarks.length > 0
              ? t(`${bookmarks.length} reli ditandai pelatih.`, `${bookmarks.length} rallies marked by coaches.`)
              : t('Belum ada reli yang ditandai. Tandai dari Catatan Laga.', 'No rallies marked yet. Mark them in Match Study.')}{' '}
            {bookmarks.length > 0 && (
              <button
                type="button"
                className={LINK}
                onClick={() => {
                  const club = activeClub?.id ?? teams[0].id;
                  onOpenTeamScouting(club, rivalOf(club));
                }}
              >
                {t('Buka catatan', 'Open notes')}
              </button>
            )}
          </p>
        </section>
      </div>
    </div>
  );
};

function ShotBars({ items, bar }: { items: Array<{ shot: ShotType; count: number }>; bar: string }) {
  return (
    <ul className="space-y-3">
      {items.map(({ shot, count }) => (
        <li key={shot}>
          <div className="flex items-baseline justify-between gap-4">
            <span>{shot}</span>
            <span className="font-display text-2xl">{count}</span>
          </div>
          <div className="mt-1 h-1.5 bg-line">
            <div className={`h-full ${bar}`} style={{ width: `${(count / items[0].count) * 100}%` }} />
          </div>
        </li>
      ))}
    </ul>
  );
}
