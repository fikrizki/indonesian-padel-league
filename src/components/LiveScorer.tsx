import React, { useEffect, useRef, useState } from 'react';
import { AlertCircle, ArrowUpDown, ExternalLink, Film, Link2, Plus, RefreshCw, RotateCcw, Save, Trash2, Tv, Upload, X } from 'lucide-react';
import {
  COMMON_SHOTS,
  CORE_DIRECTIONAL_ERRORS,
  OTHER_SHOTS,
  SERVICE_DOUBLE_FAULT_ERRORS,
  TECHNICAL_RULE_FAULTS,
  type CourtSlot,
  type CourtTacticalZone,
  type ErrorDirection,
  type MatchIncidentLog,
  type MatchRecord,
  type PointOutcome,
  type ServeFormation,
  type ServeTarget,
  type ShotType,
  type TeamSide,
} from '../types/padel';
import {
  addPoint,
  askServer,
  clock,
  confirmResult,
  endEarly,
  gameScore,
  otherSide,
  positionOf,
  reopen,
  serverChoices,
  serverOf,
  setServer,
  setsWon,
  sideOf,
  slotsOf,
  undoPoint,
  type PointDetails,
  type PointInput,
  type Position,
} from '../utils/padelScoring';
import { useWakeLock } from '../utils/useWakeLock';
import { buildYouTubeEmbedUrl, parseYouTubeUrl } from '../utils/youtubeUtils';
import { LivePlayers } from './LivePlayers';
import { ShareStats } from './ShareStats';
import { useLanguage } from '../i18n/LanguageContext';
import { PadelCourtVisualizer } from './PadelCourtVisualizer';

type Panel = { kind: 'point'; slot: CourtSlot } | { kind: 'double' } | { kind: 'finish' } | null;
type Entry = Omit<PointInput, 'serveAttempt' | 'elapsed'>;

const BTN =
  'inline-flex items-center justify-center gap-1.5 [&>svg]:shrink-0 rounded-full text-sm font-semibold cursor-pointer disabled:opacity-40 disabled:cursor-default';
const SOFT = `${BTN} min-h-11 px-4 bg-[#F3EFE7] text-[#1E2420] hover:bg-[#E6E0D4]`;
const SOLID = `${BTN} min-h-11 px-5 bg-[#214232] text-[#FAF8F4] hover:bg-[#183326]`;
const LINK =
  'inline-flex items-center gap-1.5 min-h-10 text-sm font-semibold text-[#214232] hover:underline cursor-pointer disabled:opacity-40';

interface LiveScorerProps {
  match: MatchRecord;
  onSave: (match: MatchRecord) => void;
  /** Removes the match from this device and the database. */
  onDiscard: (matchId: string) => void;
  onNewMatch: () => void;
  onOpenAnalysis: (matchId: string) => void;
}

export const LiveScorer: React.FC<LiveScorerProps> = ({ match, onSave, onDiscard, onNewMatch, onOpenAnalysis }) => {
  const { t, formatErrorReason } = useLanguage();
  const [panel, setPanel] = useState<Panel>(null);
  const [attempt, setAttempt] = useState<1 | 2>(1);
  const [mirror, setMirror] = useState(false);
  const [showDetails, setShowDetails] = useState(false);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const pos = positionOf(match);
  const server = serverOf(match, pos);
  const last = match.points[match.points.length - 1];
  const ended = pos.finished || match.status === 'FINISHED';
  useWakeLock(!ended);

  const save = (next: MatchRecord) => {
    onSave(next);
    setPanel(null);
    setAttempt(1);
  };

  const elapsed = () => {
    const inVideo = videoRef.current?.currentTime ?? 0;
    if (inVideo > 0) return Math.floor(inVideo);
    const started = Number(match.id.match(/(\d{13})/)?.[1]);
    const before = last?.videoSeconds ?? 0;
    if (!started) return before;
    const sinceStart = Math.floor((Date.now() - started) / 1000);
    return Math.max(before, (match.videoStartSeconds ?? 0) + sinceStart);
  };

  const record = (entry: Entry, serveAttempt = attempt) =>
    save(addPoint(match, { ...entry, serveAttempt, elapsed: elapsed() }));

  const fillSampleGame = () => {
    const any = <T,>(list: T[]) => list[Math.floor(Math.random() * list.length)];
    const games = pos.games;
    let next = server ? match : setServer(match, serverChoices(match)[0]);
    while (positionOf(next).games === games) {
      const outcome = any<PointOutcome>(['WINNER', 'WINNER', 'UNFORCED_ERROR']);
      next = addPoint(next, {
        slot: any<CourtSlot>([...slotsOf('HOME'), ...slotsOf('AWAY')]),
        outcome,
        shot: any(COMMON_SHOTS),
        error: outcome === 'WINNER' ? undefined : any(CORE_DIRECTIONAL_ERRORS),
        serveAttempt: any<1 | 2>([1, 1, 1, 2]),
        elapsed: elapsed(),
      });
    }
    save(next);
  };

  const describe = (p: MatchRecord['points'][number]) =>
    p.outcome === 'WINNER'
      ? p.shotType === 'Ace (Saque Directo)' ? 'ace' : `winner, ${p.shotType}`
      : p.errorDirection
        ? `${p.shotType === 'Serve Fault / Technical' ? '' : `${p.shotType}, `}${formatErrorReason(p.errorDirection)}`
        : `error, ${p.shotType}`;

  return (
    <div className="space-y-5">
      <div className="flex items-center justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-serif-display text-lg sm:text-2xl font-semibold text-[#1E2420]">
            {[match.round, match.fixture].filter(Boolean).join(', ')}
          </h1>
          <p className="text-sm text-[#68706A]">
            {match.category}, {match.points.length} {t('poin', 'points')}
          </p>
        </div>
        <div className="flex shrink-0 gap-2">
          <button
            type="button"
            className={SOFT}
            onClick={onNewMatch}
            aria-label={t('Laga lain', 'Other match')}
          >
            <Plus className="w-4 h-4" />
            <span className="hidden sm:inline">{t('Laga lain', 'Other match')}</span>
          </button>
          {!ended && (
            <button
              type="button"
              className={SOLID}
              disabled={!last}
              onClick={() => setPanel({ kind: 'finish' })}
              aria-label={t('Akhiri laga', 'End match')}
            >
              <Save className="w-4 h-4" />
              {t('Akhiri', 'End')}
            </button>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <section className="relative lg:col-span-7 card-human rounded-3xl p-3 sm:p-5 space-y-3">
          <div inert={panel !== null} className="space-y-3">
            <Board match={match} pos={pos} server={ended ? null : server} />

            {ended ? (
              <Finished
                match={match}
                pos={pos}
                onSave={() => save(confirmResult(match))}
                onDiscard={() => onDiscard(match.id)}
                onUndo={() => save(reopen(match))}
                onOpen={() => onOpenAnalysis(match.id)}
              />
            ) : (
              <>
                <Court
                  match={match}
                  pos={pos}
                  server={server}
                  attempt={attempt}
                  flipped={(pos.endChanges % 2 === 1) !== mirror}
                  onTap={(slot) =>
                    server ? setPanel({ kind: 'point', slot }) : save(setServer(match, slot))
                  }
                />
                <p role="status" className="min-h-6 text-sm text-[#525A54]">
                  {last ? (
                    <>
                      <strong className="text-[#1E2420]">{match.players[last.actingSlot].shortName}</strong>
                      {': '}
                      {describe(last)}
                    </>
                  ) : (
                    t('Ketuk pemain yang mengakhiri reli.', 'Tap the player who ended the rally.')
                  )}
                </p>
                <div className="grid grid-cols-3 gap-2">
                  <button
                    type="button"
                    className={`${SOFT} min-h-13 px-2`}
                    disabled={!last}
                    onClick={() => save(undoPoint(match))}
                  >
                    <RotateCcw className="w-4 h-4" />
                    {t('Batalkan', 'Undo')}
                  </button>
                  <button
                    type="button"
                    className={`${SOFT} min-h-13 px-2 ${attempt === 2 ? 'bg-[#FBEAE5] text-[#9E4731] hover:bg-[#F5D8CF]' : ''}`}
                    disabled={!server}
                    onClick={() => (attempt === 1 ? setAttempt(2) : setPanel({ kind: 'double' }))}
                  >
                    {attempt === 1 ? 'Fault' : 'Double fault'}
                  </button>
                  <button
                    type="button"
                    className={`${SOFT} min-h-13 px-2`}
                    disabled={!server}
                    onClick={() =>
                      server && record({ slot: server, outcome: 'WINNER', shot: 'Ace (Saque Directo)' })
                    }
                  >
                    Ace
                  </button>
                </div>
                <div className="flex flex-wrap gap-x-5">
                  <button type="button" className={LINK} onClick={() => setMirror(!mirror)}>
                    <ArrowUpDown className="w-4 h-4" />
                    {t('Balik lapangan', 'Turn court around')}
                  </button>
                  <button type="button" className={LINK} disabled={!server} onClick={() => save(askServer(match))}>
                    <RefreshCw className="w-4 h-4" />
                    {t('Ganti yang servis', 'Change server')}
                  </button>
                  <button type="button" className={LINK} onClick={fillSampleGame}>
                    {t('Isi 1 game acak (contoh)', 'Fill 1 random game (sample)')}
                  </button>
                </div>
              </>
            )}
          </div>

          {panel?.kind === 'point' && (
            <Sheet title={match.players[panel.slot].name} onClose={() => setPanel(null)}>
              <PointForm
                match={match}
                pos={pos}
                slot={panel.slot}
                showDetails={showDetails}
                onToggleDetails={() => setShowDetails(!showDetails)}
                onPoint={record}
              />
            </Sheet>
          )}
          {panel?.kind === 'double' && server && (
            <Sheet title={t('Kenapa double fault?', 'Why the double fault?')} onClose={() => setPanel(null)}>
              <div className="grid sm:grid-cols-2 gap-2">
                {SERVICE_DOUBLE_FAULT_ERRORS.map((e) => (
                  <button
                    key={e}
                    type="button"
                    className={SOFT}
                    onClick={() =>
                      record({ slot: server, outcome: 'RULE_FAULT', shot: 'Serve Fault / Technical', error: e }, 2)
                    }
                  >
                    {formatErrorReason(e).replace(/^Double fault: /i, '')}
                  </button>
                ))}
              </div>
              <button
                type="button"
                className={LINK}
                onClick={() => {
                  setAttempt(1);
                  setPanel(null);
                }}
              >
                {t('Bukan fault, ulangi servis pertama', 'Not a fault, replay first serve')}
              </button>
            </Sheet>
          )}
          {panel?.kind === 'finish' && (
            <Sheet title={t('Akhiri laga sekarang?', 'End the match now?')} onClose={() => setPanel(null)}>
              <p className="text-sm text-[#525A54]">
                {t(
                  'Skor belum menentukan pemenang. Skor saat ini menjadi hasil akhir. Setelah itu Anda memilih untuk menyimpan atau membuangnya.',
                  'The score has not decided a winner yet. The current score becomes the final result. You then choose to save or discard it.'
                )}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  className={SOLID}
                  onClick={() => save(endEarly(match))}
                >
                  {t('Akhiri laga', 'End match')}
                </button>
                <button type="button" className={SOFT} onClick={() => setPanel(null)}>
                  {t('Lanjut mencatat', 'Keep scoring')}
                </button>
              </div>
            </Sheet>
          )}
        </section>

        <div className="lg:col-span-5 flex flex-col gap-5">
          {/* Someone scoring from a video needs it next to the court, so there the players come second. */}
          <div className={match.videoUrl ? '' : 'order-1'}>
            <VideoCard match={match} onSave={onSave} videoRef={videoRef} />
          </div>
          <LivePlayers match={match} setNumber={pos.sets.length} ended={ended} />

          {last && (
            <section className="order-1 card-human rounded-3xl p-5">
              <h2 className="font-serif-display font-semibold text-base mb-1">
                {t('Poin terakhir', 'Latest points')}
              </h2>
              <ol className="divide-y divide-[#F0EBE1] text-sm">
                {match.points.slice(-5).reverse().map((p) => (
                  <li key={p.id} className="py-2 flex items-baseline justify-between gap-3">
                    <span>
                      <strong>{match.players[p.actingSlot].shortName}</strong> {describe(p)}
                    </span>
                    <span className="shrink-0 text-[#68706A] font-mono-num text-xs">
                      {p.homeGamesBefore}–{p.awayGamesBefore}, {p.homePointScoreBefore}–{p.awayPointScoreBefore}
                    </span>
                  </li>
                ))}
              </ol>
            </section>
          )}

          <div className="order-1">
            <RefereeCard match={match} pos={pos} onSave={onSave} />
          </div>
        </div>
      </div>
    </div>
  );
};

function Board({ match, pos, server }: { match: MatchRecord; pos: Position; server: CourtSlot | null }) {
  const { t } = useLanguage();
  const points = gameScore(pos);
  return (
    <table className="w-full border-collapse">
      <thead className="sr-only">
        <tr>
          <th>{t('Klub', 'Club')}</th>
          {pos.sets.map((s, i) => <th key={i}>Set {s.setNumber}</th>)}
          {!pos.finished && <th>{t('Poin', 'Points')}</th>}
        </tr>
      </thead>
      <tbody>
        {(['HOME', 'AWAY'] as const).map((side) => {
          const home = side === 'HOME';
          return (
            <tr key={side} className="border-b border-[#F0EBE1] last:border-0">
              <th scope="row" className="py-2 pr-2 text-left align-middle font-normal">
                <span className="flex items-center gap-2 text-sm sm:text-base font-semibold leading-tight">
                  {home ? match.homeTeamName : match.awayTeamName}
                  {server && sideOf(server) === side && (
                    <i
                      role="img"
                      aria-label={t('sedang servis', 'serving')}
                      className="shrink-0 w-3 h-3 rounded-full bg-[#DDEB4F] ring-1 ring-[#1E2420]"
                    />
                  )}
                </span>
                <span className="block text-xs text-[#68706A]">
                  {slotsOf(side).map((s) => match.players[s].shortName).join(' / ')}
                </span>
              </th>
              {pos.sets.map((s, i) => {
                const [mine, theirs] = home ? [s.homeGames, s.awayGames] : [s.awayGames, s.homeGames];
                const tb = s.tieBreakScore && Math.min(s.tieBreakScore.home, s.tieBreakScore.away);
                const live = i === pos.sets.length - 1 && !pos.finished;
                return (
                  <td
                    key={i}
                    className={`w-9 sm:w-11 text-center font-serif-display text-2xl ${
                      live || mine > theirs ? 'text-[#1E2420] font-semibold' : 'text-[#88908A]'
                    }`}
                  >
                    {mine}
                    {tb !== undefined && mine < theirs && <sup className="text-xs">{tb}</sup>}
                  </td>
                );
              })}
              {!pos.finished && (
                <td className="w-16 sm:w-20 text-center font-serif-display text-3xl sm:text-4xl font-semibold text-[#214232]">
                  {home ? points.home : points.away}
                </td>
              )}
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

function Court({
  match, pos, server, attempt, flipped, onTap,
}: {
  match: MatchRecord;
  pos: Position;
  server: CourtSlot | null;
  attempt: 1 | 2;
  flipped: boolean;
  onTap: (slot: CourtSlot) => void;
}) {
  const { t } = useLanguage();
  const near: TeamSide = flipped ? 'AWAY' : 'HOME';
  const far = otherSide(near);
  // The far pair faces the scorer, so their left is on the right of the screen.
  const [farLeft, farRight] = slotsOf(far);
  const order: CourtSlot[] = [farRight, farLeft, ...slotsOf(near)];
  const choices = server ? [] : serverChoices(match);

  const played = pos.raw.home + pos.raw.away;
  const servesNear = server ? sideOf(server) === near : false;
  const ballRight = servesNear === (played % 2 === 0);
  const set = pos.sets[pos.sets.length - 1];
  const [serving, receiving] =
    server && sideOf(server) === 'HOME' ? [pos.raw.home, pos.raw.away] : [pos.raw.away, pos.raw.home];

  const changeEnds = pos.isTieBreak
    ? played > 0 && played % 6 === 0
    : played === 0 && (set.homeGames + set.awayGames) % 2 === 1;
  const note = !server
    ? t('Siapa yang servis?', 'Who serves?')
    : changeEnds
      ? t('Tukar sisi', 'Change ends')
      : pos.isDecider
        ? match.scoringRule === 'STAR_POINT' ? 'Star point' : 'Golden point'
        : pos.isTieBreak
          ? 'Tie-break'
          : receiving >= 3 && receiving > serving
            ? 'Break point'
            : attempt === 2
              ? t('Servis kedua', 'Second serve')
              : '';

  return (
    <div
      role="group"
      aria-label={t('Lapangan', 'Court')}
      className="relative grid grid-cols-2 grid-rows-2 h-[clamp(300px,calc(100dvh-480px),560px)] rounded-lg overflow-hidden bg-[#2B5B47] text-white select-none"
    >
      <svg
        viewBox="0 0 100 200"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="absolute inset-0 w-full h-full pointer-events-none"
        fill="none"
        stroke="#fff"
        strokeWidth="2"
      >
        <path vectorEffect="non-scaling-stroke" d="M0 30.5H100M0 169.5H100M50 27.5V172.5" />
      </svg>
      {server && (
        <>
          <i
            aria-hidden="true"
            className={`absolute w-1/2 h-[34.75%] bg-white/15 pointer-events-none ${
              servesNear ? 'top-[15.25%]' : 'bottom-[15.25%]'
            } ${ballRight ? 'left-0' : 'right-0'}`}
          />
          <i
            aria-hidden="true"
            className="absolute w-5 h-5 -ml-2.5 rounded-full bg-[#DDEB4F] pointer-events-none transition-[left,top] duration-200 motion-reduce:transition-none"
            style={{ top: servesNear ? 'calc(100% - 30px)' : 10, left: ballRight ? '58%' : '42%' }}
          />
        </>
      )}
      <div className="absolute inset-x-0 top-1/2 -translate-y-1/2 z-10 h-1 bg-[#1E2420] grid place-items-center pointer-events-none">
        {note && (
          <span role="status" className="px-4 py-1 rounded-md bg-[#DDEB4F] text-[#1E2420] text-sm font-bold">
            {note}
          </span>
        )}
      </div>
      {order.map((slot) => {
        const [given, ...rest] = match.players[slot].shortName.split(' ');
        return (
          <button
            key={slot}
            type="button"
            disabled={!server && !choices.includes(slot)}
            onClick={() => onTap(slot)}
            className={`relative min-w-0 px-2 ${sideOf(slot) === near ? 'pb-10' : 'pt-10'} flex flex-col items-center justify-center leading-tight cursor-pointer hover:bg-white/10 active:bg-white/25 disabled:opacity-40 disabled:cursor-default focus-visible:outline-3 focus-visible:-outline-offset-6 focus-visible:outline-[#DDEB4F]`}
          >
            <b className="max-w-full truncate text-2xl sm:text-3xl font-bold">{given}</b>
            {rest.length > 0 && <span className="max-w-full truncate text-base">{rest.join(' ')}</span>}
            {slot === server && (
              <em className="mt-1 not-italic text-sm font-semibold text-[#DDEB4F]">
                {attempt === 2 ? t('servis kedua', 'second serve') : t('servis', 'serving')}
              </em>
            )}
          </button>
        );
      })}
    </div>
  );
}

/** Covers the court on wide screens; slides over the bottom of the page on phones. */
function Sheet({ title, onClose, children }: { title: string; onClose: () => void; children: React.ReactNode }) {
  const { t } = useLanguage();
  const box = useRef<HTMLDivElement | null>(null);
  const close = useRef(onClose);
  close.current = onClose;

  useEffect(() => {
    const opener = document.activeElement as HTMLElement | null;
    box.current?.focus({ preventScroll: true });
    const onKey = (e: KeyboardEvent) => e.key === 'Escape' && close.current();
    document.addEventListener('keydown', onKey);
    return () => {
      document.removeEventListener('keydown', onKey);
      opener?.focus({ preventScroll: true });
    };
  }, []);

  return (
    <>
      <div className="lg:hidden fixed inset-0 z-40 bg-black/45" onClick={onClose} />
      <div
        ref={box}
        role="dialog"
        aria-label={title}
        tabIndex={-1}
        className="fixed inset-x-0 bottom-0 z-50 max-h-[88dvh] overflow-y-auto overscroll-contain rounded-t-3xl bg-white p-4 pb-[max(1rem,env(safe-area-inset-bottom))] space-y-4 outline-none lg:absolute lg:inset-0 lg:z-20 lg:max-h-none lg:rounded-3xl lg:p-6"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="font-serif-display text-xl font-semibold text-[#1E2420]">{title}</h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t('Tutup', 'Close')}
            className="grid place-items-center w-11 h-11 -mr-2 rounded-full hover:bg-[#F3EFE7] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        {children}
      </div>
    </>
  );
}

/** A row of options where tapping the chosen one clears it again. */
function Choices<T extends string>({
  label, options, value, onChange,
}: {
  label: string;
  options: Array<[T, string]>;
  value: T | undefined;
  onChange: (next: T | undefined) => void;
}) {
  return (
    <fieldset>
      <legend className="mb-1.5 text-sm font-medium text-[#525A54]">{label}</legend>
      <div className="flex flex-wrap gap-1.5">
        {options.map(([key, text]) => (
          <button
            key={key}
            type="button"
            aria-pressed={value === key}
            onClick={() => onChange(value === key ? undefined : key)}
            className={`min-h-10 px-3 rounded-lg border text-sm font-medium cursor-pointer ${
              value === key
                ? 'bg-[#1E2420] border-[#1E2420] text-white'
                : 'bg-white border-[#DCD5C7] text-[#1E2420] hover:bg-[#FAF8F4]'
            }`}
          >
            {text}
          </button>
        ))}
      </div>
    </fieldset>
  );
}

function PointForm({
  match, pos, slot, showDetails, onToggleDetails, onPoint,
}: {
  match: MatchRecord;
  pos: Position;
  slot: CourtSlot;
  showDetails: boolean;
  onToggleDetails: () => void;
  onPoint: (entry: Entry) => void;
}) {
  const { t, formatErrorReason, formatZone } = useLanguage();
  const [outcome, setOutcome] = useState<PointOutcome>('WINNER');
  const [error, setError] = useState<ErrorDirection>();
  const [forcedBy, setForcedBy] = useState<CourtSlot>();
  const [allShots, setAllShots] = useState(false);
  const [details, setDetails] = useState<PointDetails>({});
  const isError = outcome === 'UNFORCED_ERROR' || outcome === 'FORCED_ERROR';
  const patch = (next: PointDetails) => setDetails((d) => ({ ...d, ...next }));

  const submit = (entry: Pick<Entry, 'shot' | 'error' | 'forcedBy'>) => {
    // Drop anything left blank, and a ball path with only its first end marked.
    const given = Object.fromEntries(
      Object.entries(details).filter(([, v]) => v !== undefined && v !== 0)
    ) as PointDetails;
    const c = given.coords;
    if (c && c.fromX === c.toX && c.fromY === c.toY) delete given.coords;
    onPoint({ slot, outcome, details: given, ...entry });
  };

  const outcomes: Array<[PointOutcome, string, string]> = [
    ['WINNER', 'Winner', 'bg-[#216E4E]'],
    ['UNFORCED_ERROR', t('Error sendiri', 'Unforced'), 'bg-[#B84A32]'],
    ['FORCED_ERROR', t('Error dipaksa', 'Forced'), 'bg-[#2B6CB0]'],
    ['RULE_FAULT', t('Pelanggaran', 'Fault'), 'bg-[#6B4683]'],
  ];

  return (
    <>
      <div role="group" aria-label={t('Hasil', 'Outcome')} className="grid grid-cols-2 sm:grid-cols-4 gap-1.5">
        {outcomes.map(([key, text, color]) => (
          <button
            key={key}
            type="button"
            aria-pressed={outcome === key}
            onClick={() => setOutcome(key)}
            className={`min-h-12 px-2 rounded-xl text-sm font-semibold cursor-pointer ${
              outcome === key ? `${color} text-white` : 'bg-[#F3EFE7] text-[#1E2420] hover:bg-[#E6E0D4]'
            }`}
          >
            {text}
          </button>
        ))}
      </div>

      {pos.isDecider && (
        <Choices
          label={t('Sisi yang dipilih penerima (opsional)', 'Side the receivers chose (optional)')}
          options={[
            ['LEFT_REVES', t('Kiri (Revés)', 'Left (Revés)')],
            ['RIGHT_DRIVE', t('Kanan (Drive)', 'Right (Drive)')],
          ]}
          value={details.goldenPointReceiverChoice}
          onChange={(goldenPointReceiverChoice) => patch({ goldenPointReceiverChoice })}
        />
      )}

      {isError && (
        <Choices
          label={t('Bola ke mana? (opsional)', 'Where did it go? (optional)')}
          options={CORE_DIRECTIONAL_ERRORS.map((e) => [e, formatErrorReason(e).replace(/ \(Rule.*\)/, '')])}
          value={error}
          onChange={setError}
        />
      )}
      {outcome === 'FORCED_ERROR' && (
        <Choices
          label={t('Dipaksa oleh (opsional)', 'Forced by (optional)')}
          options={slotsOf(otherSide(sideOf(slot))).map((s) => [s, match.players[s].shortName])}
          value={forcedBy}
          onChange={setForcedBy}
        />
      )}

      <button type="button" aria-expanded={showDetails} className={LINK} onClick={onToggleDetails}>
        {showDetails
          ? t('Tutup detail tambahan', 'Hide extra details')
          : t('Tambah detail: servis, area, arah bola', 'Add details: serve, zone, ball path')}
      </button>
      {showDetails && (
        <div className="grid sm:grid-cols-2 gap-5 rounded-2xl bg-[#FAF8F4] border border-[#EAE4D9] p-4">
          <div className="space-y-4">
            <Choices<CourtTacticalZone>
              label={t('Area pukul', 'Court zone')}
              options={(['NET_ZONE', 'TRANSITION_ZONE', 'BACK_DEFENSE', 'OUT_OF_COURT'] as const).map((z) => [z, formatZone(z)])}
              value={details.tacticalZone}
              onChange={(tacticalZone) => patch({ tacticalZone })}
            />
            <Choices<ServeTarget>
              label={t('Arah servis', 'Serve target')}
              options={[
                ['Side Glass', t('Kaca samping', 'Side glass')],
                ['T-Line (Center)', t('Garis T', 'T-line')],
                ['Body', t('Badan', 'Body')],
              ]}
              value={details.serveTarget}
              onChange={(serveTarget) => patch({ serveTarget })}
            />
            <Choices<ServeFormation>
              label={t('Formasi servis', 'Serve formation')}
              options={[
                ['Traditional', t('Tradisional', 'Traditional')],
                ['Australian', 'Australian'],
              ]}
              value={details.serveFormation}
              onChange={(serveFormation) => patch({ serveFormation })}
            />
            <Counter
              label={t('Panjang reli (pukulan)', 'Rally length (shots)')}
              value={details.rallyLength ?? 0}
              onChange={(rallyLength) => patch({ rallyLength })}
            />
            <Counter
              label={t('Let servis', 'Serve lets')}
              value={details.letCount ?? 0}
              onChange={(letCount) => patch({ letCount })}
            />
          </div>
          <PadelCourtVisualizer
            match={match}
            points={[]}
            mode="RECORDER"
            recorderCoords={details.coords}
            onRecorderClick={(coords) => patch({ coords })}
          />
        </div>
      )}

      {outcome === 'RULE_FAULT' ? (
        <div>
          <h3 className="mb-2 text-sm font-semibold">
            {t('Pilih pelanggaran untuk menyimpan poin', 'Pick the fault to save the point')}
          </h3>
          <div className="grid sm:grid-cols-2 gap-2">
            {TECHNICAL_RULE_FAULTS.map((e) => (
              <button
                key={e}
                type="button"
                className="min-h-12 px-3 rounded-xl bg-[#6B4683] text-white text-sm font-semibold hover:bg-[#583A6C] cursor-pointer"
                onClick={() => submit({ shot: 'Serve Fault / Technical', error: e })}
              >
                {formatErrorReason(e)}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div>
          <h3 className="mb-2 text-sm font-semibold">
            {t('Pilih pukulan untuk menyimpan poin', 'Pick the shot to save the point')}
          </h3>
          <div className="grid grid-cols-3 sm:grid-cols-4 gap-2">
            {(allShots ? [...COMMON_SHOTS, ...OTHER_SHOTS] : COMMON_SHOTS).map((shot: ShotType) => (
              <button
                key={shot}
                type="button"
                disabled={shot === 'Out-of-Court Return' && match.outOfCourtAllowed === false}
                onClick={() =>
                  submit({
                    shot,
                    error: isError ? error : undefined,
                    forcedBy: outcome === 'FORCED_ERROR' ? forcedBy : undefined,
                  })
                }
                className="min-h-14 px-1.5 rounded-xl bg-[#214232] text-white text-sm font-semibold leading-tight hover:bg-[#183326] disabled:opacity-40 cursor-pointer disabled:cursor-default"
              >
                {shot}
              </button>
            ))}
          </div>
          {!allShots && (
            <button type="button" className={LINK} onClick={() => setAllShots(true)}>
              {t('Pukulan lain', 'More shots')}
            </button>
          )}
        </div>
      )}
    </>
  );
}

function Counter({ label, value, onChange }: { label: string; value: number; onChange: (n: number) => void }) {
  const step = 'grid place-items-center w-10 h-10 rounded-lg border border-[#DCD5C7] bg-white text-lg font-semibold cursor-pointer disabled:opacity-40';
  return (
    <div className="flex items-center justify-between gap-3 text-sm">
      <span className="font-medium text-[#525A54]">{label}</span>
      <span className="flex items-center gap-2">
        <button type="button" className={step} aria-label={`${label} −1`} disabled={value === 0} onClick={() => onChange(value - 1)}>−</button>
        <output className="w-7 text-center font-semibold tabular-nums">{value || '–'}</output>
        <button type="button" className={step} aria-label={`${label} +1`} onClick={() => onChange(value + 1)}>+</button>
      </span>
    </div>
  );
}

function Finished({
  match, pos, onSave, onDiscard, onUndo, onOpen,
}: {
  match: MatchRecord;
  pos: Position;
  onSave: () => void;
  onDiscard: () => void;
  onUndo: () => void;
  onOpen: () => void;
}) {
  const { t } = useLanguage();
  const [asking, setAsking] = useState(false);
  const won = setsWon(pos.sets);
  const winner = won.home > won.away ? match.homeTeamName : match.awayTeamName;
  const light = `${BTN} min-h-11 px-5 bg-white text-[#1E2420] hover:bg-[#F3EFE7]`;
  const outline = `${BTN} min-h-11 px-5 border border-white/50 hover:bg-white/10`;
  const count = match.points.length;
  return (
    <div className="rounded-2xl bg-[#214232] text-[#FAF8F4] px-5 py-10 text-center space-y-5">
      <h2 className="font-serif-display text-2xl sm:text-3xl font-semibold">
        {pos.finished ? t(`${winner} menang`, `${winner} win`) : t('Laga diakhiri', 'Match ended')}
      </h2>
      {!match.undecided ? (
        <>
          <p className="text-sm">{t(`Laga dengan ${count} poin sudah disimpan.`, `Match with ${count} points saved.`)}</p>
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" className={light} onClick={onOpen}>
              {t('Baca analisa', 'Read analysis')}
            </button>
            <ShareStats match={match} className={outline} />
          </div>
        </>
      ) : asking ? (
        <>
          <p className="text-sm" role="alert">
            {t(
              `Buang laga ini? ${count} poin hilang dan tidak bisa dikembalikan.`,
              `Discard this match? ${count} points will be gone for good.`
            )}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" className={`${BTN} min-h-11 px-5 bg-[#B84A32] text-white hover:bg-[#9E3D28]`} onClick={onDiscard}>
              <Trash2 className="w-4 h-4" />
              {t('Ya, buang', 'Yes, discard')}
            </button>
            <button type="button" className={outline} onClick={() => setAsking(false)}>
              {t('Kembali', 'Go back')}
            </button>
          </div>
        </>
      ) : (
        <>
          <p className="text-sm">
            {t(`${count} poin tercatat. Simpan hasil laga ini?`, `${count} points recorded. Save this result?`)}
          </p>
          <div className="flex flex-wrap justify-center gap-2">
            <button type="button" className={light} onClick={onSave}>
              <Save className="w-4 h-4" />
              {t('Simpan', 'Save')}
            </button>
            <button type="button" className={outline} onClick={() => setAsking(true)}>
              <Trash2 className="w-4 h-4" />
              {t('Buang', 'Discard')}
            </button>
          </div>
          <button type="button" className="inline-flex items-center gap-1.5 min-h-10 text-sm font-semibold hover:underline cursor-pointer" onClick={onUndo}>
            <RotateCcw className="w-4 h-4" />
            {pos.finished ? t('Batalkan poin terakhir', 'Undo last point') : t('Lanjut mencatat', 'Keep scoring')}
          </button>
        </>
      )}
    </div>
  );
}

function VideoCard({
  match, onSave, videoRef,
}: {
  match: MatchRecord;
  onSave: (match: MatchRecord) => void;
  videoRef: React.RefObject<HTMLVideoElement | null>;
}) {
  const { t } = useLanguage();
  const [draft, setDraft] = useState(match.videoUrl ?? '');
  const [file, setFile] = useState<string | null>(null);
  const yt = parseYouTubeUrl(match.videoUrl);
  const invalid = draft.trim() !== '' && !parseYouTubeUrl(draft);

  useEffect(() => () => {
    if (file) URL.revokeObjectURL(file);
  }, [file]);

  return (
    <section className="card-human rounded-3xl p-5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <h2 className="font-serif-display font-semibold text-base flex items-center gap-2">
          <Tv className="w-4 h-4 text-[#B84A32]" />
          {t('Video (opsional)', 'Video (optional)')}
        </h2>
        <label className={`${SOFT} focus-within:outline-2`}>
          <Upload className="w-4 h-4" />
          {t('File video', 'Video file')}
          <input
            type="file"
            accept="video/*"
            className="sr-only"
            onChange={(e) => {
              const f = e.target.files?.[0];
              if (f) setFile(URL.createObjectURL(f));
            }}
          />
        </label>
      </div>

      {file ? (
        <video ref={videoRef} src={file} controls className="w-full rounded-xl bg-black" />
      ) : yt ? (
        <>
          <div className="aspect-video w-full rounded-xl overflow-hidden bg-black">
            <iframe
              src={buildYouTubeEmbedUrl(yt.videoId, yt.startSeconds, false)}
              title={t('Siaran YouTube', 'YouTube stream')}
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
              allowFullScreen
              className="w-full h-full"
            />
          </div>
          <a href={yt.canonicalWatchUrl} target="_blank" rel="noreferrer" className={LINK}>
            {t('Buka di YouTube', 'Open on YouTube')} <ExternalLink className="w-4 h-4" />
          </a>
        </>
      ) : (
        <p className="text-sm text-[#68706A] flex gap-2">
          <Film className="w-4 h-4 shrink-0 mt-0.5" />
          {t(
            'Tempel tautan YouTube atau pilih file untuk menonton sambil mencatat.',
            'Paste a YouTube link or pick a file to watch while scoring.'
          )}
        </p>
      )}

      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          if (!invalid) onSave({ ...match, videoUrl: draft.trim() || undefined });
        }}
      >
        <div className="relative flex-1 min-w-0">
          <Link2 className="w-4 h-4 text-[#68706A] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            inputMode="url"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            aria-label={t('Tautan YouTube', 'YouTube link')}
            placeholder={t('Tautan YouTube', 'YouTube link')}
            className="w-full min-h-11 bg-[#FAF8F4] border border-[#DCD5C7] rounded-xl pl-9 pr-3 text-base sm:text-sm"
          />
        </div>
        <button type="submit" className={SOLID} disabled={invalid || draft.trim() === (match.videoUrl ?? '')}>
          {t('Simpan', 'Save')}
        </button>
      </form>
      {invalid && (
        <p className="text-sm text-[#9A6B19] flex gap-1.5">
          <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
          {t('Gunakan tautan dari youtube.com atau youtu.be.', 'Use a link from youtube.com or youtu.be.')}
        </p>
      )}
    </section>
  );
}

function RefereeCard({
  match, pos, onSave,
}: {
  match: MatchRecord;
  pos: Position;
  onSave: (match: MatchRecord) => void;
}) {
  const { t } = useLanguage();
  const set = pos.sets[pos.sets.length - 1];
  const log = (type: MatchIncidentLog['type'], teamSide: TeamSide, what: string) => {
    const entry: MatchIncidentLog = {
      id: `inc-${Date.now()}`,
      timestamp: clock(match.points[match.points.length - 1]?.videoSeconds ?? 0),
      setNumber: set.setNumber,
      gameNumber: set.homeGames + set.awayGames + 1,
      type,
      teamSide,
      description: `${what} (${teamSide === 'HOME' ? match.homeTeamName : match.awayTeamName})`,
    };
    onSave({ ...match, incidents: [entry, ...(match.incidents ?? [])] });
  };

  return (
    <section className="card-human rounded-3xl p-5 space-y-3">
      <h2 className="font-serif-display font-semibold text-base">
        {t('Catatan wasit', 'Referee notes')}
      </h2>
      {(['HOME', 'AWAY'] as const).map((side) => (
        <div key={side} className="space-y-1.5">
          <div className="text-sm text-[#525A54]">
            {side === 'HOME' ? match.homeTeamName : match.awayTeamName}
          </div>
          <div className="grid grid-cols-2 gap-2">
            <button type="button" className={SOFT} onClick={() => log('WARNING', side, 'Code Violation Warning')}>
              {t('Teguran', 'Warning')}
            </button>
            <button type="button" className={SOFT} onClick={() => log('MEDICAL_TIMEOUT', side, 'Medical Timeout 3m')}>
              {t('Jeda medis', 'Medical timeout')}
            </button>
          </div>
        </div>
      ))}
      {match.incidents && match.incidents.length > 0 && (
        <ul className="divide-y divide-[#F0EBE1] text-sm">
          {match.incidents.map((inc) => (
            <li key={inc.id} className="py-2 flex justify-between gap-3">
              <span>{inc.description}</span>
              <span className="shrink-0 text-[#68706A]">Set {inc.setNumber}, game {inc.gameNumber}</span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
