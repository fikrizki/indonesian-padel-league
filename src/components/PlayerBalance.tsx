import { useLanguage } from '../i18n/LanguageContext';
import type { CourtSlot, MatchRecord } from '../types/padel';
import { advice, longest, verdict, type LivePlayer } from '../utils/livePlayers';

/** Errors pull to the left and winners to the right, so the longer side shows how a player is doing. */
export function PlayerBalance({ match, players, ended, extra, selected, onSelect }: {
  match: MatchRecord;
  players: LivePlayer[];
  ended: boolean;
  extra?: (slot: CourtSlot) => string;
  selected?: CourtSlot | 'ALL';
  onSelect?: (slot: CourtSlot) => void;
}) {
  const { t, formatErrorReason } = useLanguage();
  const max = longest(players);
  const width = (n: number) => ({ width: `${(n / max) * 100}%` });
  const Row = onSelect ? 'button' : 'div';

  return (
    <div className={`grid gap-x-10 gap-y-4 ${onSelect ? 'md:grid-cols-2' : ''}`}>
      {(['HOME', 'AWAY'] as const).map((side) => (
        <section key={side} className="min-w-0">
          <div className="flex items-end justify-between gap-3 pb-1.5 border-b border-[#DCD5C7] text-xs font-semibold">
            <span className="text-[#B84A32]" aria-hidden="true">{t('Error sendiri', 'Unforced')}</span>
            <h3 className="text-center text-[#1E2420]">{side === 'HOME' ? match.homeTeamName : match.awayTeamName}</h3>
            <span className="text-[#216E4E]" aria-hidden="true">{t('Winner', 'Winners')}</span>
          </div>
          <ul className="divide-y divide-[#F0EBE1]">
            {players.filter((p) => p.slot.startsWith(side)).map((p) => (
              <li key={p.slot}>
                <Row
                  {...(onSelect && {
                    type: 'button' as const, 'aria-pressed': selected === p.slot, onClick: () => onSelect(p.slot),
                  })}
                  className={`block w-full py-3 text-left ${
                    onSelect ? `px-3 rounded-xl cursor-pointer hover:bg-[#F8F4EC] ${selected === p.slot ? 'bg-[#EFEAE0]' : ''}` : ''
                  }`}
                >
                  <span className="flex flex-wrap items-baseline justify-between gap-x-3">
                    <span className="text-sm font-semibold text-[#1E2420]">
                      {p.name}{' '}
                      <span className="font-normal text-[#68706A]">
                        {p.slot.endsWith('LEFT') ? t('kiri', 'left') : t('kanan', 'right')}
                      </span>
                    </span>
                    <span className={`text-xs ${p.leads ? 'font-semibold text-[#216E4E]' : 'text-[#525A54]'}`}>
                      {verdict(p, t, ended)}
                    </span>
                  </span>
                  <span className="mt-1.5 grid grid-cols-[1.75rem_1fr_1fr_1.75rem] items-center text-base font-semibold tabular-nums">
                    <span className="text-[#B84A32]">
                      <span className="sr-only">{t('Error sendiri', 'Unforced errors')} </span>{p.errors}
                    </span>
                    <span className="flex justify-end h-3 rounded-l-full bg-[#F3EFE7] border-r-2 border-[#1E2420]">
                      <span className="rounded-l-full bg-[#B84A32] transition-[width]" style={width(p.errors)} />
                    </span>
                    <span className="flex h-3 rounded-r-full bg-[#F3EFE7]">
                      <span className="rounded-r-full bg-[#216E4E] transition-[width]" style={width(p.winners)} />
                    </span>
                    <span className="text-right text-[#216E4E]">
                      <span className="sr-only">{t('Winner', 'Winners')} </span>{p.winners}
                    </span>
                  </span>
                  {[...advice(p, t, formatErrorReason), extra?.(p.slot)].filter(Boolean).map((line) => (
                    <span key={line} className="block mt-1 text-xs text-[#525A54]">{line}</span>
                  ))}
                </Row>
              </li>
            ))}
          </ul>
        </section>
      ))}
    </div>
  );
}
