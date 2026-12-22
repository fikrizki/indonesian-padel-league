import { useState } from 'react';
import { Star } from 'lucide-react';
import { useLanguage } from '../i18n/LanguageContext';
import type { MatchRecord } from '../types/padel';
import { livePlayers, signed } from '../utils/livePlayers';
import { shortTeam } from '../utils/statCard';

/** Winners and errors of the four players, updated with every point. */
export function LivePlayers({ match, setNumber, ended }: { match: MatchRecord; setNumber: number; ended: boolean }) {
  const { t, formatErrorReason } = useLanguage();
  const [thisSet, setThisSet] = useState(false);
  const several = setNumber > 1;
  const players = livePlayers(match, several && thisSet ? setNumber : undefined);

  return (
    <section className="card-human rounded-3xl p-4 sm:p-5 space-y-3">
      <div className="flex items-center justify-between gap-3 min-h-9">
        <h2 className="font-serif-display font-semibold text-base">{t('Pemain', 'Players')}</h2>
        {several && (
          <div role="group" aria-label={t('Hitung dari', 'Count from')} className="flex rounded-full bg-[#F3EFE7] p-0.5">
            {[false, true].map((only) => (
              <button
                key={String(only)}
                type="button"
                aria-pressed={thisSet === only}
                onClick={() => setThisSet(only)}
                className={`min-h-8 px-3 rounded-full text-xs font-semibold cursor-pointer ${
                  thisSet === only ? 'bg-white text-[#1E2420] shadow-sm' : 'text-[#525A54]'
                }`}
              >
                {only ? `Set ${setNumber}` : t('Semua', 'All')}
              </button>
            ))}
          </div>
        )}
      </div>
      <ul className="grid grid-cols-2 gap-2.5">
        {players.map((p) => (
          <li
            key={p.slot}
            className="min-w-0 rounded-2xl border border-[#E8E2D8] border-l-[5px] bg-white p-3"
            style={{ borderLeftColor: p.color }}
          >
            <h3 className="text-sm font-semibold leading-tight text-[#1E2420] break-words">{p.name}</h3>
            <p className="text-xs text-[#68706A]">
              {shortTeam(p.slot.startsWith('HOME') ? match.homeTeamName : match.awayTeamName)},{' '}
              {p.slot.endsWith('LEFT') ? t('kiri', 'left') : t('kanan', 'right')}
            </p>
            <div className="my-2 flex flex-wrap items-center gap-x-2 gap-y-1">
              <span className="font-serif-display text-3xl leading-none font-semibold text-[#1E2420]">
                {signed(p.diff)}
              </span>
              {p.leads && (
                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FDF4E3] border border-[#E9D3A7] text-[#85590F] text-xs font-semibold">
                  <Star className="w-3 h-3 fill-current" aria-hidden="true" />
                  {ended ? 'MVP' : t('Terbaik', 'Leading')}
                </span>
              )}
            </div>
            <dl className="grid grid-cols-2 gap-2">
              <div className="flex flex-col-reverse justify-end">
                <dt className="text-xs text-[#68706A]">{t('Winner', 'Winners')}</dt>
                <dd className="text-xl font-semibold leading-tight text-[#216E4E]">{p.winners}</dd>
              </div>
              <div className="flex flex-col-reverse justify-end">
                <dt className="text-xs text-[#68706A]">{t('Error sendiri', 'Unforced')}</dt>
                <dd className="text-xl font-semibold leading-tight text-[#B84A32]">{p.errors}</dd>
              </div>
            </dl>
            {(p.bestShot || p.errorShot || p.errorWay || p.forced > 0) && (
              <div className="mt-2 pt-2 border-t border-[#F0EBE1] space-y-0.5 text-xs text-[#525A54]">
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
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
