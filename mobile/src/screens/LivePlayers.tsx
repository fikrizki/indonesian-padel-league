import { useState } from 'react';
import { useLanguage } from '../../../src/i18n/LanguageContext';
import type { MatchRecord } from '../../../src/types/padel';
import { advice, livePlayers, longest, verdict } from '../../../src/utils/livePlayers';
import { shortTeam } from '../store';
import { Segments, Sheet } from '../ui';

/**
 * Winners and errors of the four players while the match is being scored. Errors pull to the left
 * and winners to the right, so the longer side shows how a player is doing.
 */
export function LivePlayers({ match, setNumber, onClose }: { match: MatchRecord; setNumber: number; onClose: () => void }) {
  const { t, formatErrorReason } = useLanguage();
  const [part, setPart] = useState<'all' | 'set'>('all');
  const players = livePlayers(match, part === 'set' ? setNumber : undefined);
  const width = (n: number) => ({ width: `${(n / longest(players)) * 100}%` });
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
      <div className="balance">
        <p className="balance-key" aria-hidden="true">
          <span>{t('Error sendiri', 'Unforced errors')}</span>
          <span>{t('Winner', 'Winners')}</span>
        </p>
        {(['HOME', 'AWAY'] as const).map((side) => (
          <section key={side}>
            <h3>{shortTeam(side === 'HOME' ? match.homeTeamName : match.awayTeamName)}</h3>
            <ul>
              {players.filter((p) => p.slot.startsWith(side)).map((p) => (
                <li key={p.slot}>
                  <p className="balance-who">
                    <b>{p.name} <small>{p.slot.endsWith('LEFT') ? t('kiri', 'left') : t('kanan', 'right')}</small></b>
                    <span className={p.leads ? 'balance-best' : ''}>{verdict(p, t, match.status === 'FINISHED')}</span>
                  </p>
                  <div className="balance-bar">
                    <span><span className="sr">{t('Error sendiri', 'Unforced errors')} </span>{p.errors}</span>
                    <i><i style={width(p.errors)} /></i>
                    <i><i style={width(p.winners)} /></i>
                    <span><span className="sr">{t('Winner', 'Winners')} </span>{p.winners}</span>
                  </div>
                  {advice(p, t, formatErrorReason).map((line) => <p key={line} className="balance-note">{line}</p>)}
                </li>
              ))}
            </ul>
          </section>
        ))}
      </div>
    </Sheet>
  );
}
