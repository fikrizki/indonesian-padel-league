import { useState } from 'react';
import { useLanguage } from '../i18n/LanguageContext';
import type { MatchRecord } from '../types/padel';
import { livePlayers } from '../utils/livePlayers';
import { PlayerBalance } from './PlayerBalance';

/** Winners and errors of the four players, updated with every point. */
export function LivePlayers({ match, setNumber, ended }: { match: MatchRecord; setNumber: number; ended: boolean }) {
  const { t } = useLanguage();
  const [thisSet, setThisSet] = useState(false);
  const several = setNumber > 1;
  const players = livePlayers(match, several && thisSet ? setNumber : undefined);

  return (
    <section className="panel rounded-3xl p-4 sm:p-5 space-y-3">
      <div className="flex items-center justify-between gap-3 min-h-11">
        <h2 className="font-display text-xl">{t('Pemain', 'Players')}</h2>
        {several && (
          <div role="group" aria-label={t('Hitung dari', 'Count from')} className="flex rounded-md bg-line p-0.5">
            {[false, true].map((only) => (
              <button
                key={String(only)}
                type="button"
                aria-pressed={thisSet === only}
                onClick={() => setThisSet(only)}
                className={`min-h-11 px-3 rounded-md text-xs font-semibold cursor-pointer ${
                  thisSet === only ? 'bg-ivory text-midnight' : 'text-sand'
                }`}
              >
                {only ? `Set ${setNumber}` : t('Semua', 'All')}
              </button>
            ))}
          </div>
        )}
      </div>
      <PlayerBalance match={match} players={players} ended={ended} />
    </section>
  );
}
