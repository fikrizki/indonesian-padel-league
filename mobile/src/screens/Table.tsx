import { useState } from 'react';
import { IPL_TEAMS, SKORAPP_VERIFIED_RESULTS, UPCOMING_IPL_FIXTURES } from '../../../src/data/iplSeedData';
import { computeLeagueStandings, computeTeamTacticalDossier } from '../../../src/utils/analyticsEngine';
import type { MatchRecord } from '../../../src/types/padel';
import { useLanguage } from '../../../src/i18n/LanguageContext';
import { isOfficial, shortTeam, teamById } from '../store';
import { Crest, Scoreline, Segments, TopBar } from '../ui';
import { Result, round } from './Home';

const signed = (n: number) => (n > 0 ? `+${n}` : String(n).replace('-', '−'));

export function Table({ matches }: { matches: MatchRecord[] }) {
  const { t } = useLanguage();
  const [division, setDivision] = useState<'MEN' | 'WOMEN'>('MEN');
  const rows = computeLeagueStandings(IPL_TEAMS, matches, division);
  const added = matches.filter(
    (m) =>
      m.status === 'FINISHED' && !isOfficial(m.id) && teamById(m.homeTeamId) && teamById(m.awayTeamId) &&
      (m.category.includes('Women') ? 'WOMEN' : 'MEN') === division
  ).length;

  return (
    <>
      <Segments
        label={t('Divisi', 'Division')}
        value={division}
        options={[['MEN', t('Putra', 'Men')], ['WOMEN', t('Putri', 'Women')]]}
        onChange={setDivision}
      />
      <table className="standings">
        <thead>
          <tr>
            <th scope="col"><span className="sr">{t('Peringkat', 'Rank')}</span></th>
            <th scope="col">{t('Klub', 'Club')}</th>
            <th scope="col"><abbr title={t('Menang–kalah', 'Won–lost')}>{t('M–K', 'W–L')}</abbr></th>
            <th scope="col">{t('Set', 'Sets')}</th>
            <th scope="col">{t('Poin', 'Pts')}</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.team.id}>
              <td>{i + 1}</td>
              <th scope="row">
                <a href={`#/team/${r.team.id}`}>
                  <Crest teamId={r.team.id} />
                  {shortTeam(r.team.name)}
                </a>
              </th>
              <td>{r.wins}–{r.losses}</td>
              <td>{signed(r.setDiff)}</td>
              <td><b>{r.leaguePoints}</b></td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="hint">
        {added
          ? t(
              `Klasemen resmi SkorApp ditambah ${added} pertandingan yang Anda catat.`,
              `Official SkorApp table plus ${added} you scored.`
            )
          : t('Klasemen resmi dari SkorApp.', 'Official table from SkorApp.')}
      </p>
    </>
  );
}

export function Team({ teamId, matches }: { teamId: string; matches: MatchRecord[] }) {
  const { t } = useLanguage();
  const team = teamById(teamId);
  if (!team) return <TopBar title={t('Klub tidak ditemukan', 'Club not found')} />;

  const has = (x: { homeTeamId: string; awayTeamId: string }) =>
    x.homeTeamId === team.id || x.awayTeamId === team.id;
  const recorded = matches.filter((m) => has(m) && m.status === 'FINISHED');
  const d = computeTeamTacticalDossier(team, recorded);
  const next = UPCOMING_IPL_FIXTURES.filter(has);
  const results = SKORAPP_VERIFIED_RESULTS.filter(has);

  return (
    <div className="page">
      <TopBar title={shortTeam(team.name)} />
      <main>
        <dl className="pair">
          {([[t('Putra', 'Men'), team.officialMen], [t('Putri', 'Women'), team.officialWomen]] as const).map(
            ([label, s]) => (
              <div key={label}>
                <dt>{label}</dt>
                <dd>
                  <b>{t(`Peringkat ${s.rank}`, `Rank ${s.rank}`)}</b>
                  {t(`${s.wins} menang, ${s.losses} kalah`, `${s.wins} won, ${s.losses} lost`)}
                </dd>
              </div>
            )
          )}
        </dl>

        {d.hasPadlStatsData && (
          <section>
            <h2>{t('Cara mereka bermain', 'How they play')}</h2>
            <p className="hint">
              {t(
                `Dari ${d.matchesCount} pertandingan dan ${d.totalPointsPlayed} poin tercatat.`,
                `From ${d.matchesCount} recorded ${d.matchesCount === 1 ? 'match' : 'matches'} and ${d.totalPointsPlayed} points.`
              )}
            </p>
            <dl className="facts">
              <div><dt>{t('Poin menang saat servis', 'Points won on serve')}</dt><dd>{d.servePointsWonPct}%</dd></div>
              <div><dt>{t('Game servis dipertahankan', 'Service games held')}</dt><dd>{d.serviceGamesHoldPct}%</dd></div>
              <div><dt>{t('Sisi kiri, winner dan error', 'Left side, winners and errors')}</dt><dd>{d.leftSideWinners} / {d.leftSideUE}</dd></div>
              <div><dt>{t('Sisi kanan, winner dan error', 'Right side, winners and errors')}</dt><dd>{d.rightSideWinners} / {d.rightSideUE}</dd></div>
            </dl>
            <div className="pair">
              <div>
                <h3>{t('Senjata utama', 'Main weapons')}</h3>
                <ol className="counts">{d.topWeapons.map((w) => <li key={w.shot}>{w.shot}<b>{w.count}</b></li>)}</ol>
              </div>
              <div>
                <h3>{t('Sering gagal', 'Leaks')}</h3>
                <ol className="counts">{d.topErrorLeaks.map((w) => <li key={w.shot}>{w.shot}<b>{w.count}</b></li>)}</ol>
              </div>
            </div>
          </section>
        )}

        {next.length > 0 && (
          <section>
            <h2>{t('Jadwal berikutnya', 'Coming up')}</h2>
            <ul className="rows">
              {next.map((f) => {
                const other = f.homeTeamId === team.id ? f.awayTeamId : f.homeTeamId;
                return (
                  <li key={f.id}>
                    <a className="fixture" href={`#/new/${f.id}`}>
                      <span className="fixture-round">{f.round.replace(/\D/g, '')}</span>
                      <span className="fixture-teams"><span><Crest teamId={other} />{shortTeam(teamById(other)?.name ?? other)}</span></span>
                      <span className="link">{t('Catat', 'Score')}</span>
                    </a>
                  </li>
                );
              })}
            </ul>
          </section>
        )}

        {(results.length > 0 || recorded.length > 0) && (
          <section>
            <h2>{t('Hasil', 'Results')}</h2>
            <ul className="rows">
              {recorded.map((m) => (
                <li key={m.id} className="match">
                  <a href={`#/match/${m.id}`}>
                    <p className="match-meta">{round(m.round, t)}, {t('dengan statistik', 'with stats')}</p>
                    <Scoreline match={m} />
                  </a>
                </li>
              ))}
              {results.map((r) => <Result key={r.id} r={r} />)}
            </ul>
          </section>
        )}

        <section>
          <h2>{t('Skuad', 'Squad')}</h2>
          <div className="pair">
            <div><h3>{t('Putra', 'Men')}</h3><ul className="names">{team.menRoster.map((n) => <li key={n}>{n}</li>)}</ul></div>
            <div><h3>{t('Putri', 'Women')}</h3><ul className="names">{team.womenRoster.map((n) => <li key={n}>{n}</li>)}</ul></div>
          </div>
        </section>
      </main>
    </div>
  );
}
