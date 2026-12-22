import { useEffect, useRef, useState, type ReactNode } from 'react';
import type { MatchRecord } from '../../src/types/padel';
import { clubLogo } from '../../src/data/clubLogos';
import { useLanguage } from '../../src/i18n/LanguageContext';
import { setsWon } from '../../src/utils/padelScoring';
import { shortTeam, teamById } from './store';

export const go = (path: string) => {
  location.hash = path;
};
export const back = (fallback = '/') => {
  if (history.length > 1) history.back();
  else go(fallback);
};

const PATHS = {
  back: 'M15 5l-7 7 7 7',
  close: 'M6 6l12 12M18 6L6 18',
  more: 'M5 12h.01M12 12h.01M19 12h.01',
  undo: 'M9 7L4 12l5 5M4 12h10a6 6 0 016 6',
  share: 'M12 15V4M8 8l4-4 4 4M5 13v6h14v-6',
  trash: 'M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13',
  flip: 'M8 4v16M8 20l-3-3M8 4L5 7M16 4v16M16 4l3 3M16 20l3-3',
};
export const Icon = ({ name }: { name: keyof typeof PATHS }) => (
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true">
    <path d={PATHS[name]} strokeWidth={name === 'more' ? 4 : undefined} />
  </svg>
);

export const Crest = ({ teamId, name, large }: { teamId: string; name?: string; large?: boolean }) => {
  const team = teamById(teamId);
  const logo = clubLogo(teamId, large);
  if (logo) return <img className="crest" src={logo} alt="" width={320} height={240} />;
  return (
    <span className="crest" aria-hidden="true">
      {team?.monogram ?? (name ?? '?').slice(0, 2)}
    </span>
  );
};

export function Segments<T extends string>({
  label, value, options, onChange,
}: {
  label: string;
  value: T;
  options: Array<[T, string]>;
  onChange: (v: T) => void;
}) {
  return (
    <div className="segments" role="group" aria-label={label}>
      {options.map(([key, text]) => (
        <button key={key} type="button" aria-pressed={value === key} onClick={() => onChange(key)}>
          {text}
        </button>
      ))}
    </div>
  );
}

/** Bottom sheet on a native dialog: focus trap, Escape and screen readers come for free. */
export function Sheet({
  title, onClose, children,
}: { title: string; onClose: () => void; children: ReactNode }) {
  const { t } = useLanguage();
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current;
    if (el && !el.open) el.showModal();
    return () => el?.close();
  }, []);
  return (
    <dialog
      ref={ref}
      className="sheet"
      aria-label={title}
      onCancel={(e) => {
        e.preventDefault();
        onClose();
      }}
      onClick={(e) => e.target === ref.current && onClose()}
    >
      <div className="sheet-body">
        <header>
          <h2>{title}</h2>
          <button type="button" className="icon-button" onClick={onClose} aria-label={t('Tutup', 'Close')}>
            <Icon name="close" />
          </button>
        </header>
        {children}
      </div>
    </dialog>
  );
}

export const TopBar = ({ title, children }: { title: string; children?: ReactNode }) => {
  const { t } = useLanguage();
  return (
    <header className="topbar">
      <button type="button" className="icon-button" onClick={() => back()} aria-label={t('Kembali', 'Back')}>
        <Icon name="back" />
      </button>
      <h1>{title}</h1>
      <span className="topbar-end">{children}</span>
    </header>
  );
};

/** Two-row scoreline for lists and match pages. */
/** A long list that starts short. */
export function LongList<T>({ items, first = 8, children }: { items: T[]; first?: number; children: (item: T) => ReactNode }) {
  const { t } = useLanguage();
  const [all, setAll] = useState(false);
  return (
    <>
      <ul className="rows">{(all ? items : items.slice(0, first)).map(children)}</ul>
      {!all && items.length > first && (
        <button type="button" className="button quiet wide" onClick={() => setAll(true)}>
          {t(`Tampilkan semua (${items.length})`, `Show all (${items.length})`)}
        </button>
      )}
    </>
  );
}

export function Scoreline({ match }: { match: MatchRecord }) {
  const won = setsWon(match.sets);
  const done = match.status === 'FINISHED';
  const row = (side: 'home' | 'away') => {
    const mine = side === 'home' ? won.home : won.away;
    const theirs = side === 'home' ? won.away : won.home;
    const id = side === 'home' ? match.homeTeamId : match.awayTeamId;
    const name = side === 'home' ? match.homeTeamName : match.awayTeamName;
    const slots = side === 'home'
      ? (['HOME_LEFT', 'HOME_RIGHT'] as const)
      : (['AWAY_LEFT', 'AWAY_RIGHT'] as const);
    return (
      <div className={`line ${done && mine > theirs ? 'line-won' : ''}`}>
        <Crest teamId={id} name={name} />
        <span className="line-who">
          <b>{shortTeam(name)}</b>
          <small>{slots.map((s) => match.players[s].shortName || match.players[s].name).join(' / ')}</small>
        </span>
        {match.sets.map((s, i) => {
          const [a, b] = side === 'home' ? [s.homeGames, s.awayGames] : [s.awayGames, s.homeGames];
          return (
            <span key={i} className={`line-set ${a > b ? 'line-set-won' : ''}`}>
              {a}
              {s.tieBreakScore && a < b && <sup>{s.tieBreakScore[side]}</sup>}
            </span>
          );
        })}
      </div>
    );
  };
  return (
    <div className="scoreline">
      {row('home')}
      {row('away')}
    </div>
  );
}
