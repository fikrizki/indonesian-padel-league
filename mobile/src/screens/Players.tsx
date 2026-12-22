import { useState } from 'react';
import { useLeague } from '../../../src/data/db';
import { computeLeaguePlayerLeaderboard } from '../../../src/utils/analyticsEngine';
import type { MatchRecord } from '../../../src/types/padel';
import { useLanguage } from '../../../src/i18n/LanguageContext';
import { shortTeam } from '../store';
import { Crest } from '../ui';

export function Players({ matches }: { matches: MatchRecord[] }) {
  const { t } = useLanguage();
  const { teams } = useLeague();
  const [query, setQuery] = useState('');
  const board = computeLeaguePlayerLeaderboard(
    matches.filter((m) => m.status === 'FINISHED' && !m.undecided),
    teams
  );
  const roster = teams.flatMap((team) => [
    ...team.menRoster.map((name) => ({ name, team, women: false })),
    ...team.womenRoster.map((name) => ({ name, team, women: true })),
  ]);
  const q = query.trim().toLowerCase();
  const found = q
    ? roster.filter((p) => p.name.toLowerCase().includes(q) || p.team.name.toLowerCase().includes(q))
    : [];

  return (
    <>
      <input
        type="search"
        value={query}
        onChange={(e) => setQuery(e.target.value)}
        placeholder={t('Cari pemain atau klub', 'Find a player or club')}
        aria-label={t('Cari pemain atau klub', 'Find a player or club')}
      />
      {q ? (
        <ul className="rows">
          {found.map((p) => (
            <li key={`${p.team.id}-${p.women}-${p.name}`}>
              <a className="player" href={`#/team/${p.team.id}`}>
                <Crest teamId={p.team.id} />
                <span className="line-who">
                  <b>{p.name}</b>
                  <small>{shortTeam(p.team.name)}, {p.women ? t('putri', 'women') : t('putra', 'men')}</small>
                </span>
              </a>
            </li>
          ))}
          {!found.length && (
            <li className="empty">{t(`Tidak ada pemain atau klub bernama “${query}”.`, `No player or club matches “${query}”.`)}</li>
          )}
        </ul>
      ) : (
        <section>
          <h2>{t('Selisih winner dan error', 'Winners minus errors')}</h2>
          <p className="hint">
            {t(
              'Hanya dari pertandingan dengan statistik per poin. Catat pertandingan untuk menambah pemain.',
              'Only from matches with point-by-point stats. Score a match to add players.'
            )}
          </p>
          <ol className="rows">
            {board.map((p) => (
              <li key={p.name} className="player">
                <Crest teamId={p.clubId} name={p.clubName} />
                <span className="line-who">
                  <b>{p.name}</b>
                  <small>
                    {t(`${p.winners} winner, ${p.unforcedErrors} error`, `${p.winners} winners, ${p.unforcedErrors} errors`)}
                    {p.signatureShot && t(`, andalan ${p.signatureShot}`, `, best shot ${p.signatureShot}`)}
                  </small>
                </span>
                <span className="diff">{p.diff > 0 ? `+${p.diff}` : String(p.diff).replace('-', '−')}</span>
              </li>
            ))}
          </ol>
        </section>
      )}
    </>
  );
}
