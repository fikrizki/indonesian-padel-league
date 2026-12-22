import { useMemo, useState } from 'react';
import {
  computePerformanceEvolution, computePeriodTeamComparison, computePlayerMatchStats, filterPointsByPeriod,
  type EvolutionDataPoint,
} from '../../../src/utils/analyticsEngine';
import type { CourtSlot, MatchPeriod, MatchRecord, ShotType } from '../../../src/types/padel';
import { mayDelete } from '../../../src/data/db';
import { useLanguage } from '../../../src/i18n/LanguageContext';
import { signed } from '../../../src/utils/livePlayers';
import type { Store } from '../App';
import { shareMatches, shortTeam } from '../store';
import { Icon, Scoreline, Segments, Sheet, TopBar } from '../ui';
import { DeleteSheet } from './Score';
import { ShareStats } from './ShareStats';
import { round } from './Home';

const SLOTS: CourtSlot[] = ['HOME_LEFT', 'HOME_RIGHT', 'AWAY_LEFT', 'AWAY_RIGHT'];

export function MatchDetail({ match, store }: { match: MatchRecord; store: Store }) {
  const { t, formatErrorReason } = useLanguage();
  const [period, setPeriod] = useState<MatchPeriod>('ALL');
  const [who, setWho] = useState<CourtSlot | 'ALL'>('ALL');
  const [sheet, setSheet] = useState<'menu' | 'delete' | null>(null);

  const cmp = useMemo(() => computePeriodTeamComparison(match, period), [match, period]);
  const players = useMemo(() => computePlayerMatchStats(match, period), [match, period]);
  const trend = useMemo(() => computePerformanceEvolution(match, period), [match, period]);
  const log = useMemo(
    () => filterPointsByPeriod(match.points, period).filter((p) => who === 'ALL' || p.actingSlot === who).reverse(),
    [match, period, who]
  );
  const home = shortTeam(match.homeTeamName);
  const away = shortTeam(match.awayTeamName);

  const rows: Array<[string, number, number, string?, string?]> = [
    [t('Poin dimenangkan', 'Points won'), cmp.pointsWon.home, cmp.pointsWon.away],
    ['Winner', cmp.winners.home, cmp.winners.away],
    [t('Error sendiri', 'Unforced errors'), cmp.unforcedErrors.home, cmp.unforcedErrors.away],
    [t('Poin menang saat servis', 'Points won on serve'), cmp.pointsWonOnServePct.home, cmp.pointsWonOnServePct.away, `${cmp.pointsWonOnServePct.home}%`, `${cmp.pointsWonOnServePct.away}%`],
    [t('Game servis menang', 'Service games won'), cmp.serviceGamesWon.homeWon, cmp.serviceGamesWon.awayWon, cmp.serviceGamesWon.homeLabel, cmp.serviceGamesWon.awayLabel],
    [t('Break point berhasil', 'Break points won'), cmp.breakPoints.homeConv, cmp.breakPoints.awayConv, cmp.breakPoints.homeLabel, cmp.breakPoints.awayLabel],
    [t('Winner overhead', 'Overhead winners'), cmp.overheadWinners.home, cmp.overheadWinners.away],
    [t('Winner voli', 'Volley winners'), cmp.netVolleyWinners.home, cmp.netVolleyWinners.away],
  ];
  if (cmp.hasServeAttemptData) {
    rows.splice(4, 0, [t('Servis pertama masuk', 'First serves in'), cmp.firstServeInPct.home, cmp.firstServeInPct.away, `${cmp.firstServeInPct.home}%`, `${cmp.firstServeInPct.away}%`]);
    rows.push([t('Double fault', 'Double faults'), cmp.doubleFaults.home, cmp.doubleFaults.away]);
  }

  const best = (counts: Record<ShotType, number>) =>
    (Object.entries(counts) as Array<[ShotType, number]>).filter(([, n]) => n > 0).sort((a, b) => b[1] - a[1]).slice(0, 3);

  return (
    <div className="page">
      <TopBar title={[round(match.round, t), match.matchLabel].filter(Boolean).join(', ')}>
        <button type="button" className="icon-button" onClick={() => setSheet('menu')} aria-label={t('Pilihan', 'Options')}>
          <Icon name="more" />
        </button>
      </TopBar>
      <main>
        <Scoreline match={match} />
        <p className="hint">{[match.venue, match.date].filter(Boolean).join(', ')}</p>
        <ShareStats match={match} />
        {match.sets.length > 1 && (
          <Segments
            label={t('Bagian pertandingan', 'Part of match')}
            value={period}
            options={[
              ['ALL', t('Semua', 'All')],
              ...match.sets.slice(0, 3).map((s) => [`SET_${s.setNumber}`, `Set ${s.setNumber}`] as [MatchPeriod, string]),
            ]}
            onChange={setPeriod}
          />
        )}

        {match.points.length === 0 ? (
          <p className="empty">{t('Belum ada poin tercatat.', 'No points logged yet.')}</p>
        ) : (
          <>
            <section>
              <h2>{t('Perbandingan', 'Head to head')}</h2>
              <div className="legend"><span className="key-home">{home}</span><span className="key-away">{away}</span></div>
              <dl className="compare">
                {rows.map(([label, h, a, hText, aText]) => {
                  const total = h + a || 1;
                  return (
                    <div key={label}>
                      <dt>{label}</dt>
                      <dd className="compare-home">{hText ?? h}</dd>
                      <dd className="compare-away">{aText ?? a}</dd>
                      <span className="compare-bar" aria-hidden="true">
                        <i style={{ width: `${(h / total) * 100}%` }} />
                        <i style={{ width: `${(a / total) * 100}%` }} />
                      </span>
                    </div>
                  );
                })}
              </dl>
            </section>

            <Trend data={trend} home={home} away={away} />

            <section>
              <h2>{t('Pemain', 'Players')}</h2>
              <ul className="rows">
                {SLOTS.map((slot) => players[slot]).sort((a, b) => b.diff - a.diff).map((p) => (
                  <li key={p.slot} className="player-stats">
                    <div className="player">
                      <span className="line-who">
                        <b>{p.name}</b>
                        <small>
                          {p.side === 'HOME' ? home : away}, {p.slot.endsWith('LEFT') ? t('kiri', 'left') : t('kanan', 'right')}
                          {p.isMvp && match.status === 'FINISHED' && period === 'ALL' && <mark>MVP</mark>}
                        </small>
                      </span>
                      <span className="diff">{signed(p.diff)}</span>
                    </div>
                    <p>
                      {t(
                        `${p.winners} winner, ${p.unforcedErrors} error sendiri, mengakhiri ${p.involvementShare}% reli timnya.`,
                        `${p.winners} winners, ${p.unforcedErrors} unforced errors, ended ${p.involvementShare}% of the pair’s rallies.`
                      )}
                    </p>
                    {best(p.winnersByShot).length > 0 && (
                      <p className="hint">{best(p.winnersByShot).map(([s, n]) => `${n}× ${s}`).join(', ')}</p>
                    )}
                  </li>
                ))}
              </ul>
            </section>

            <section>
              <h2>{t('Poin demi poin', 'Point by point')}</h2>
              <label>
                <span className="sr">{t('Pemain', 'Player')}</span>
                <select value={who} onChange={(e) => setWho(e.target.value as CourtSlot | 'ALL')}>
                  <option value="ALL">{t('Semua pemain', 'All players')}</option>
                  {SLOTS.map((s) => <option key={s} value={s}>{match.players[s].name}</option>)}
                </select>
              </label>
              <ol className="log">
                {log.map((p, i) => {
                  const prev = log[i - 1];
                  const newGame = !prev || prev.setNumber !== p.setNumber || prev.gameNumber !== p.gameNumber;
                  return (
                    <li key={p.id}>
                      {newGame && (
                        <h3>{t(`Set ${p.setNumber}, game ${p.gameNumber}`, `Set ${p.setNumber}, game ${p.gameNumber}`)} ({p.homeGamesBefore}–{p.awayGamesBefore})</h3>
                      )}
                      <div className="log-row">
                        <span>
                          <b>{match.players[p.actingSlot].shortName}</b>{' '}
                          {p.outcome === 'WINNER' ? 'winner' : p.outcome === 'FORCED_ERROR' ? t('error dipaksa', 'forced error') : 'error'}
                          <small>
                            {[p.shotType !== 'Serve Fault / Technical' && p.shotType, formatErrorReason(p.errorDirection), t('poin untuk ', 'point to ') + shortTeam(p.pointWinnerSide === 'HOME' ? match.homeTeamName : match.awayTeamName)].filter(Boolean).join(', ')}
                          </small>
                        </span>
                        {p.isGoldenPoint ? <mark>{match.scoringRule === 'GOLDEN_POINT' ? 'Golden point' : 'Star point'}</mark> : p.isBreakPoint && <mark>Break point</mark>}
                      </div>
                    </li>
                  );
                })}
                {!log.length && <li className="empty">{t('Tidak ada poin untuk pilihan ini.', 'No points for this selection.')}</li>}
              </ol>
            </section>
          </>
        )}
      </main>

      {sheet === 'menu' && (
        <Sheet title={t('Pilihan', 'Options')} onClose={() => setSheet(null)}>
          <div className="stack">
            <button type="button" className="button" onClick={() => shareMatches([match], match.id)}>
              <Icon name="share" />{t('Bagikan file pertandingan', 'Share match file')}
            </button>
            {mayDelete(store.account.role, match) && (
              <button type="button" className="button danger" onClick={() => setSheet('delete')}>
                <Icon name="trash" />{t('Hapus pertandingan', 'Delete match')}
              </button>
            )}
          </div>
        </Sheet>
      )}
      {sheet === 'delete' && (
        <DeleteSheet
          match={match}
          onClose={() => setSheet(null)}
          onDelete={() => {
            store.remove(match.id);
            location.replace('#/');
          }}
        />
      )}
    </div>
  );
}

function Trend({ data, home, away }: { data: EvolutionDataPoint[]; home: string; away: string }) {
  const { t } = useLanguage();
  if (data.length < 3) return null;
  const W = 340;
  const H = 170;
  const all = data.flatMap((d) => [d.homePairDiff, d.awayPairDiff]);
  const max = Math.max(2, ...all);
  const min = Math.min(-2, ...all);
  const x = (i: number) => (i / (data.length - 1)) * (W - 34);
  const y = (v: number) => 8 + ((max - v) / (max - min)) * (H - 16);
  const line = (key: 'homePairDiff' | 'awayPairDiff') =>
    data.map((d, i) => (i ? `H${x(i).toFixed(1)}V${y(d[key]).toFixed(1)}` : `M0 ${y(d[key]).toFixed(1)}`)).join('');
  const end = data[data.length - 1];
  let hy = y(end.homePairDiff);
  let ay = y(end.awayPairDiff);
  if (Math.abs(hy - ay) < 14) {
    const mid = (hy + ay) / 2;
    [hy, ay] = hy <= ay ? [mid - 7, mid + 7] : [mid + 7, mid - 7];
  }
  return (
    <section>
      <h2>{t('Jalannya pertandingan', 'How it unfolded')}</h2>
      <p className="hint">{t('Garis naik setiap winner dan turun setiap error sendiri.', 'The line climbs with each winner and drops with each unforced error.')}</p>
      <div className="legend"><span className="key-home">{home}</span><span className="key-away">{away}</span></div>
      <svg
        className="trend"
        viewBox={`0 0 ${W} ${H}`}
        role="img"
        aria-label={t(
          `Selisih akhir: ${home} ${signed(end.homePairDiff)}, ${away} ${signed(end.awayPairDiff)}`,
          `Final difference: ${home} ${signed(end.homePairDiff)}, ${away} ${signed(end.awayPairDiff)}`
        )}
      >
        <path className="trend-zero" d={`M0 ${y(0)}H${W - 34}`} />
        <path className="trend-home" d={line('homePairDiff')} />
        <path className="trend-away" d={line('awayPairDiff')} />
        <text x={W - 28} y={hy + 5}>{signed(end.homePairDiff)}</text>
        <text x={W - 28} y={ay + 5}>{signed(end.awayPairDiff)}</text>
      </svg>
    </section>
  );
}
