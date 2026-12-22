import { useState } from 'react';
import { useLanguage } from '../../../src/i18n/LanguageContext';
import type { MatchRecord } from '../../../src/types/padel';
import { livePlayers, signed } from '../../../src/utils/livePlayers';
import { shortTeam } from '../store';
import { Segments, Sheet } from '../ui';

/** Winners and errors of the four players while the match is being scored. */
export function LivePlayers({ match, setNumber, onClose }: { match: MatchRecord; setNumber: number; onClose: () => void }) {
  const { t, formatErrorReason } = useLanguage();
  const [part, setPart] = useState<'all' | 'set'>('all');
  const players = livePlayers(match, part === 'set' ? setNumber : undefined);
  return (
    <Sheet title={t('Statistik pemain', 'Player stats')} onClose={onClose}>
      {setNumber > 1 && (
        <Segments
          label={t('Hitung dari', 'Count from')}
          value={part}
          options={[['all', t('Semua', 'All')], ['set', `Set ${setNumber}`]]}
          onChange={setPart}
        />
      )}
      <ul className="live-players">
        {players.map((p) => (
          <li key={p.slot} style={{ borderLeftColor: p.color }}>
            <h3>{p.name}</h3>
            <p>
              {shortTeam(p.slot.startsWith('HOME') ? match.homeTeamName : match.awayTeamName)},{' '}
              {p.slot.endsWith('LEFT') ? t('kiri', 'left') : t('kanan', 'right')}
            </p>
            <span className="live-players-diff">
              <span className="diff">{signed(p.diff)}</span>
              {p.leads && <mark>{t('Terbaik', 'Leading')}</mark>}
            </span>
            <dl>
              <div><dd>{p.winners}</dd><dt>{t('Winner', 'Winners')}</dt></div>
              <div><dd>{p.errors}</dd><dt>{t('Error sendiri', 'Unforced')}</dt></div>
            </dl>
            {p.bestShot && <p>{t('Andalan', 'Best shot')}: {p.bestShot[0]} {p.bestShot[1]}×</p>}
            {(p.errorShot || p.errorWay) && (
              <p>
                {t('Sering salah', 'Often misses')}:{' '}
                {[
                  p.errorShot && `${p.errorShot[0]} ${p.errorShot[1]}×`,
                  p.errorWay && `${formatErrorReason(p.errorWay[0])} ${p.errorWay[1]}×`,
                ].filter(Boolean).join(', ')}
              </p>
            )}
            {p.forced > 0 && <p>{t('Error dipaksa lawan', 'Forced by opponents')}: {p.forced}</p>}
          </li>
        ))}
      </ul>
    </Sheet>
  );
}
