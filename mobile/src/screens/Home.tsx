import { useState } from 'react';
import { useLeague } from '../../../src/data/db';
import { freshness } from '../../../src/data/skorapp';
import type { MatchRecord, SkorAppMatchResult } from '../../../src/types/padel';
import { useLanguage } from '../../../src/i18n/LanguageContext';
import { shortTeam, teamById } from '../store';
import { Crest, LongList, Scoreline, Segments } from '../ui';

export const round = (label: string, t: (id: string, en: string) => string) =>
  label.replace(/^round\s*/i, t('Ronde ', 'Round '));
export const tie = (label: string) => label.replace(/^TIE/, 'Tie');

export function Result({ r }: { r: SkorAppMatchResult }) {
  const { t } = useLanguage();
  const sets = r.setsScoreLabel.split(',').map((s) => s.trim().split(/[–-]/));
  const row = (side: 0 | 1) => {
    const [id, name, pair] = side === 0
      ? [r.homeTeamId, r.homeTeamName, r.homePair]
      : [r.awayTeamId, r.awayTeamName, r.awayPair];
    return (
      <div className={`line ${r.winnerSide === (side ? 'AWAY' : 'HOME') ? 'line-won' : ''}`}>
        <Crest teamId={id} name={name} />
        <span className="line-who">
          <b>{shortTeam(name)}</b>
          <small>{pair}</small>
        </span>
        {sets.map((s, i) => (
          <span key={i} className={`line-set ${Number(s[side]) > Number(s[1 - side]) ? 'line-set-won' : ''}`}>
            {s[side]}
          </span>
        ))}
      </div>
    );
  };
  return (
    <li className="match">
      <p className="match-meta">{round(r.round, t)}, {r.division === 'IPL - Women' ? t('ganda putri', 'women’s doubles') : tie(r.tieLabel)}</p>
      <div className="scoreline">{row(0)}{row(1)}</div>
    </li>
  );
}

/** Guests see SkorApp's fixtures and results only. */
export function Home({ matches, guest }: { matches: MatchRecord[]; guest: boolean }) {
  const { t, lang } = useLanguage();
  const { fixtures, results, checkedAt } = useLeague();
  const [division, setDivision] = useState<'IPL - Men' | 'IPL - Women'>('IPL - Men');
  const live = guest ? [] : matches.filter((m) => m.status === 'LIVE' || m.undecided);
  const finished = matches.filter((m) => m.status === 'FINISHED' && !m.undecided);

  return (
    <>
      {live.map((m) => (
        <a key={m.id} className="live" href={`#/score/${m.id}`}>
          <span className="live-top">
            <b>{m.undecided ? t('Simpan atau buang?', 'Save or discard?') : t('Lanjutkan mencatat', 'Continue scoring')}</b>
            {!m.undecided && <span className="live-points">{m.currentPointScore.home}–{m.currentPointScore.away}</span>}
          </span>
          <Scoreline match={m} />
        </a>
      ))}

      {!guest && <a className={live.length ? 'button wide' : 'start'} href="#/new">
        {live.length ? t('Catat pertandingan lain', 'Score another match') : (
          <>
            <b>{t('Catat pertandingan', 'Score a match')}</b>
            <span>
              {t('Ketuk pemain di lapangan, skor dan statistik terisi sendiri.', 'Tap the player on court. Score and stats fill themselves in.')}
            </span>
          </>
        )}
      </a>}

      <section>
        <h2>{t('Jadwal berikutnya', 'Coming up')}</h2>
        <Segments
          label={t('Divisi', 'Division')}
          value={division}
          options={[['IPL - Men', t('Putra', 'Men')], ['IPL - Women', t('Putri', 'Women')]]}
          onChange={setDivision}
        />
        <LongList key={division} items={fixtures.filter((f) => f.division === division)} first={6}>
          {(f) => (
            <li key={f.id}>
              <a className="fixture" href={guest ? undefined : `#/new/${f.id}`}>
                <span className="fixture-round">{f.round.replace(/\D/g, '')}</span>
                <span className="fixture-teams">
                  {[f.homeTeamId, f.awayTeamId].map((id) => (
                    <span key={id}>
                      <Crest teamId={id} />
                      {shortTeam(teamById(id)?.name ?? id)}
                    </span>
                  ))}
                </span>
                {!guest && <span className="link">{t('Catat', 'Score')}</span>}
              </a>
            </li>
          )}
        </LongList>
        <p className="hint">{t('Angka di kiri adalah nomor ronde.', 'The number on the left is the round.')}</p>
      </section>

      {!guest && <section>
        <h2>{t('Dengan statistik per poin', 'With point-by-point stats')}</h2>
        {!finished.length && (
          <p className="hint">
            {t('Belum ada. Laga yang Anda catat dan simpan muncul di sini.', 'None yet. Matches you score and save appear here.')}
          </p>
        )}
        <ul className="rows">
          {finished.map((m) => (
            <li key={m.id} className="match">
              <a href={`#/match/${m.id}`}>
                <p className="match-meta">
                  {round(m.round, t)}, {t(`${m.points.length} poin tercatat`, `${m.points.length} points logged`)}
                </p>
                <Scoreline match={m} />
              </a>
            </li>
          ))}
        </ul>
      </section>}

      <section>
        <h2>{t('Hasil resmi', 'Official results')}</h2>
        <Segments
          label={t('Divisi', 'Division')}
          value={division}
          options={[['IPL - Men', t('Putra', 'Men')], ['IPL - Women', t('Putri', 'Women')]]}
          onChange={setDivision}
        />
        <LongList key={division} items={results.filter((r) => r.division === division)}>
          {(r) => <Result key={r.id} r={r} />}
        </LongList>
        <p className="hint">{freshness(t, lang, checkedAt)}</p>
      </section>
    </>
  );
}
