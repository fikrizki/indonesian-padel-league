import { useState } from 'react';
import {
  COMMON_SHOTS, CORE_DIRECTIONAL_ERRORS, OTHER_SHOTS, SERVICE_DOUBLE_FAULT_ERRORS, TECHNICAL_RULE_FAULTS,
  type CourtSlot, type ErrorDirection, type MatchRecord, type PointOutcome,
} from '../../../src/types/padel';
import { hasDatabase, mayDelete } from '../../../src/data/db';
import { useLanguage } from '../../../src/i18n/LanguageContext';
import type { Store } from '../App';
import {
  addPoint, canSwapServer, confirmResult, gameScore, otherSide, partnerOf, positionOf, reopen, serverOf, setServer, setsWon,
  sideChoosingServer, sideOf, slotsOf, undoPoint, type PointInput, type Position,
} from '../../../src/utils/padelScoring';
import { livePlayers } from '../../../src/utils/livePlayers';
import { useWakeLock } from '../../../src/utils/useWakeLock';
import { shareMatches, shortTeam } from '../store';
import { Crest, Icon, Segments, Sheet, go } from '../ui';
import { LivePlayers } from './LivePlayers';
import { ShareStats } from './ShareStats';
import { round, tie } from './Home';

const elapsedFor = (match: MatchRecord) => {
  const started = Number(match.id.match(/(\d{13})/)?.[1]);
  const last = match.points[match.points.length - 1]?.videoSeconds ?? 0;
  return started ? Math.max(last, Math.floor((Date.now() - started) / 1000)) : last;
};

export function Score({ match, store }: { match: MatchRecord; store: Store }) {
  const { t, formatErrorReason } = useLanguage();
  const [picked, setPicked] = useState<CourtSlot | null>(null);
  const [attempt, setAttempt] = useState<1 | 2>(1);
  const [sheet, setSheet] = useState<'menu' | 'double' | 'delete' | 'players' | null>(null);
  const [mirror, setMirror] = useState(() => sessionStorage.getItem(`mirror-${match.id}`) === '1');

  const pos = positionOf(match);
  const server = serverOf(match, pos);
  const ended = pos.finished || match.status === 'FINISHED';
  useWakeLock(!ended);

  const save = (next: MatchRecord) => {
    store.save(next);
    setPicked(null);
    setSheet(null);
    setAttempt(1);
  };
  const point = (input: Omit<PointInput, 'serveAttempt' | 'elapsed'>, serveAttempt = attempt) => {
    navigator.vibrate?.(15);
    save(addPoint(match, { ...input, serveAttempt, elapsed: elapsedFor(match) }));
  };

  const last = match.points[match.points.length - 1];
  const lastText = last
    ? [
        match.players[last.actingSlot].shortName,
        last.outcome === 'WINNER'
          ? last.shotType === 'Ace (Saque Directo)' ? 'ace' : `winner, ${last.shotType}`
          : last.errorDirection
            ? formatErrorReason(last.errorDirection).toLowerCase()
            : `error, ${last.shotType}`,
      ].join(': ')
    : t('Ketuk pemain yang mengakhiri reli.', 'Tap the player who ended the rally.');

  return (
    <div className="score-page">
      <header className="topbar">
        <button type="button" className="icon-button" onClick={() => go('/')} aria-label={t('Simpan dan tutup', 'Save and close')}>
          <Icon name="close" />
        </button>
        <h1>{[match.round && round(match.round, t), tie(match.matchLabel)].filter(Boolean).join(', ')}</h1>
        <span className="topbar-end">
          <button type="button" className="icon-button" onClick={() => setSheet('menu')} aria-label={t('Pilihan', 'Options')}>
            <Icon name="more" />
          </button>
        </span>
      </header>

      <Board match={match} pos={pos} server={ended ? null : server} />

      {ended ? (
        <Finished
          match={match}
          pos={pos}
          sent={hasDatabase && !store.dirty.has(match.id)}
          onSave={() => save(confirmResult(match))}
          onDiscard={() => setSheet('delete')}
          onUndo={() => save(reopen(match))}
        />
      ) : (
        <>
          <Court
            match={match}
            pos={pos}
            server={server}
            attempt={attempt}
            flipped={(pos.endChanges % 2 === 1) !== mirror}
            onTap={(slot) => (server ? setPicked(slot) : save(setServer(match, slot)))}
          />
          <footer className="score-actions">
            <div className="score-last">
              <p role="status">{lastText}</p>
              {last && (
                <button type="button" className="link" onClick={() => setSheet('players')}>
                  {t('Statistik pemain', 'Player stats')}
                </button>
              )}
            </div>
            <button type="button" className="button" disabled={!last} onClick={() => save(undoPoint(match))}>
              <Icon name="undo" />
              {t('Batal', 'Undo')}
            </button>
            <button
              type="button"
              className="button"
              disabled={!server}
              onClick={() => (attempt === 1 ? setAttempt(2) : setSheet('double'))}
            >
              {attempt === 1 ? 'Fault' : 'Double fault'}
            </button>
            <button
              type="button"
              className="button"
              disabled={!server}
              onClick={() => server && point({ slot: server, outcome: 'WINNER', shot: 'Ace (Saque Directo)' })}
            >
              Ace
            </button>
          </footer>
        </>
      )}

      {picked && <PointSheet match={match} slot={picked} onClose={() => setPicked(null)} onPoint={point} />}

      {sheet === 'players' && (
        <LivePlayers match={match} setNumber={pos.sets.length} onClose={() => setSheet(null)} />
      )}

      {sheet === 'double' && server && (
        <Sheet title={t('Kenapa double fault?', 'Why the double fault?')} onClose={() => setSheet(null)}>
          <div className="stack">
            {SERVICE_DOUBLE_FAULT_ERRORS.map((e) => (
              <button
                key={e}
                type="button"
                className="button"
                onClick={() => point({ slot: server, outcome: 'RULE_FAULT', shot: 'Serve Fault / Technical', error: e }, 2)}
              >
                {formatErrorReason(e).replace(/^Double fault: /, '')}
              </button>
            ))}
            <button type="button" className="button quiet" onClick={() => { setAttempt(1); setSheet(null); }}>
              {t('Bukan fault, ulangi servis pertama', 'Not a fault, replay first serve')}
            </button>
          </div>
        </Sheet>
      )}

      {sheet === 'menu' && (
        <Sheet title={t('Pilihan', 'Options')} onClose={() => setSheet(null)}>
          <div className="stack">
            {!ended && (
              <button
                type="button"
                className="button"
                onClick={() => {
                  sessionStorage.setItem(`mirror-${match.id}`, mirror ? '0' : '1');
                  setMirror(!mirror);
                  setSheet(null);
                }}
              >
                <Icon name="flip" />
                {t('Balik tampilan lapangan', 'Turn the court around')}
              </button>
            )}
            {server && canSwapServer(pos) && (
              <button type="button" className="button" onClick={() => save(setServer(match, partnerOf(server)))}>
                {t(`${match.players[partnerOf(server)].shortName} yang servis`, `${match.players[partnerOf(server)].shortName} serves instead`)}
              </button>
            )}
            {match.points.length > 0 && !match.undecided && (
              <button type="button" className="button" onClick={() => go(`/match/${match.id}`)}>
                {t('Lihat statistik', 'See stats')}
              </button>
            )}
            <button type="button" className="button" onClick={() => shareMatches([match], match.id)}>
              <Icon name="share" />
              {t('Bagikan file pertandingan', 'Share match file')}
            </button>
            {mayDelete(store.account.role, match) && (
              <button type="button" className="button danger" onClick={() => setSheet('delete')}>
                <Icon name="trash" />
                {t('Hapus pertandingan', 'Delete match')}
              </button>
            )}
          </div>
        </Sheet>
      )}

      {sheet === 'delete' && (
        <DeleteSheet
          match={match}
          onClose={() => setSheet(null)}
          onDelete={() => {
            store.remove(match.id);
            location.replace('#/');
          }}
        />
      )}
    </div>
  );
}

export function DeleteSheet({ match, onClose, onDelete }: { match: MatchRecord; onClose: () => void; onDelete: () => void }) {
  const { t } = useLanguage();
  return (
    <Sheet title={match.undecided ? t('Buang pertandingan?', 'Discard match?') : t('Hapus pertandingan?', 'Delete match?')} onClose={onClose}>
      <p>
        {t(
          `${match.points.length} poin akan hilang dari ${hasDatabase ? 'database dan semua perangkat' : 'ponsel ini'}, dan tidak bisa dikembalikan.`,
          `${match.points.length} points will be gone from ${hasDatabase ? 'the database and every device' : 'this phone'} for good.`
        )}
      </p>
      <div className="stack">
        <button type="button" className="button danger" onClick={onDelete}>
          {match.undecided ? t('Ya, buang', 'Yes, discard') : t('Hapus pertandingan', 'Delete match')}
        </button>
        <button type="button" className="button" onClick={onClose}>{t('Kembali', 'Go back')}</button>
      </div>
    </Sheet>
  );
}

function Board({ match, pos, server }: { match: MatchRecord; pos: Position; server: CourtSlot | null }) {
  const { t } = useLanguage();
  const points = gameScore(pos);
  return (
    <div className="board">
      {(['HOME', 'AWAY'] as const).map((side) => {
        const home = side === 'HOME';
        const name = home ? match.homeTeamName : match.awayTeamName;
        return (
          <div key={side} className="board-row">
            <Crest teamId={home ? match.homeTeamId : match.awayTeamId} name={name} />
            <span className="board-name">
              {shortTeam(name)}
              {server && sideOf(server) === side && (
                <i className="ball" role="img" aria-label={t('sedang servis', 'serving')} />
              )}
            </span>
            {pos.sets.map((s, i) => {
              const [mine, theirs] = home ? [s.homeGames, s.awayGames] : [s.awayGames, s.homeGames];
              const current = i === pos.sets.length - 1 && !pos.finished;
              return (
                <span key={i} className={`board-set ${current ? 'is-current' : mine > theirs ? 'is-won' : ''}`}>{mine}</span>
              );
            })}
            {!pos.finished && <span className="board-points">{home ? points.home : points.away}</span>}
          </div>
        );
      })}
    </div>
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
  const near = flipped ? 'AWAY' : 'HOME';
  const far = otherSide(near);
  // Seen from the scorer's chair: the far pair faces us, so their left is on our right.
  const [farLeft, farRight] = slotsOf(far);
  const [nearLeft, nearRight] = slotsOf(near);
  const order: CourtSlot[] = [farRight, farLeft, nearLeft, nearRight];

  const played = pos.raw.home + pos.raw.away;
  const deuceSide = played % 2 === 0;
  const servesNear = server ? sideOf(server) === near : false;
  // Serving from your right means screen right for the near pair, screen left for the far pair.
  const ballRight = servesNear === deuceSide;
  const set = pos.sets[pos.sets.length - 1];
  const setGames = set.homeGames + set.awayGames;

  const receiving = server && (otherSide(sideOf(server)) === 'HOME'
    ? [pos.raw.home, pos.raw.away]
    : [pos.raw.away, pos.raw.home]);
  const note = !server
    ? t('Siapa yang servis?', 'Who serves?')
    : played === 0 && setGames % 2 === 1
      ? t('Tukar sisi', 'Change ends')
      : pos.isTieBreak && played > 0 && played % 6 === 0
        ? t('Tukar sisi', 'Change ends')
        : pos.isDecider
          ? match.scoringRule === 'STAR_POINT' ? 'Star point' : 'Golden point'
          : receiving && !pos.isTieBreak && receiving[0] >= 3 && receiving[0] > receiving[1]
            ? 'Break point'
            : pos.isTieBreak
              ? 'Tie-break'
              : attempt === 2
                ? t('Servis kedua', 'Second serve')
                : '';
  const chooser = sideChoosingServer(match);
  const tally = livePlayers(match);

  return (
    <div className="court" role="group" aria-label={t('Lapangan', 'Court')}>
      <svg className="court-lines" viewBox="0 0 100 200" preserveAspectRatio="none" aria-hidden="true">
        <path d="M0 30.5H100M0 169.5H100M50 27.5V172.5" />
      </svg>
      {server && (
        <>
          <i className={`target ${servesNear ? 'is-far' : 'is-near'} ${ballRight ? 'is-left' : 'is-right'}`} aria-hidden="true" />
          <i className={`ball court-ball ${servesNear ? 'is-near' : 'is-far'} ${ballRight ? 'is-right' : 'is-left'}`} aria-hidden="true" />
        </>
      )}
      <div className="net">{note && <span role="status">{note}</span>}</div>
      {order.map((slot) => {
        const p = match.players[slot];
        const { winners, errors } = tally.find((x) => x.slot === slot)!;
        const [given, ...rest] = (p.shortName || p.name).split(' ');
        return (
          <button
            key={slot}
            type="button"
            disabled={!server && sideOf(slot) !== chooser}
            className={`spot ${sideOf(slot) === far ? 'spot-far' : 'spot-near'}`}
            onClick={() => onTap(slot)}
          >
            <b>{given}</b>
            {rest.length > 0 && <span>{rest.join(' ')}</span>}
            {match.points.length > 0 && (
              <span className="spot-tally">
                {t(`${winners} winner, ${errors} error`, `${winners} winners, ${errors} errors`)}
              </span>
            )}
            {slot === server && <em>{attempt === 2 ? t('servis kedua', 'second serve') : t('servis', 'serving')}</em>}
          </button>
        );
      })}
    </div>
  );
}

function PointSheet({
  match, slot, onClose, onPoint,
}: {
  match: MatchRecord;
  slot: CourtSlot;
  onClose: () => void;
  onPoint: (input: Omit<PointInput, 'serveAttempt' | 'elapsed'>) => void;
}) {
  const { t, formatErrorReason } = useLanguage();
  const [outcome, setOutcome] = useState<PointOutcome>('WINNER');
  const [error, setError] = useState<ErrorDirection>();
  const [forcedBy, setForcedBy] = useState<CourtSlot>();
  const [all, setAll] = useState(false);
  const isError = outcome === 'UNFORCED_ERROR' || outcome === 'FORCED_ERROR';

  return (
    <Sheet title={match.players[slot].name} onClose={onClose}>
      <Segments
        label={t('Hasil', 'Outcome')}
        value={outcome}
        options={[
          ['WINNER', 'Winner'],
          ['UNFORCED_ERROR', t('Error sendiri', 'Unforced')],
          ['FORCED_ERROR', t('Error dipaksa', 'Forced')],
          ['RULE_FAULT', t('Pelanggaran', 'Fault')],
        ]}
        onChange={setOutcome}
      />

      {isError && (
        <>
          <h3>{t('Bola ke mana? (opsional)', 'Where did it go? (optional)')}</h3>
          <div className="choices">
            {CORE_DIRECTIONAL_ERRORS.map((e) => (
              <button key={e} type="button" className="choice" aria-pressed={error === e} onClick={() => setError(error === e ? undefined : e)}>
                {formatErrorReason(e).replace(/ \(Rule.*\)/, '')}
              </button>
            ))}
          </div>
        </>
      )}
      {outcome === 'FORCED_ERROR' && (
        <>
          <h3>{t('Dipaksa oleh (opsional)', 'Forced by (optional)')}</h3>
          <div className="choices">
            {slotsOf(otherSide(sideOf(slot))).map((s) => (
              <button key={s} type="button" className="choice" aria-pressed={forcedBy === s} onClick={() => setForcedBy(forcedBy === s ? undefined : s)}>
                {match.players[s].shortName}
              </button>
            ))}
          </div>
        </>
      )}

      {outcome === 'RULE_FAULT' ? (
        <>
          <h3>{t('Pilih pelanggaran untuk menyimpan poin', 'Pick the fault to save the point')}</h3>
          <div className="stack">
            {TECHNICAL_RULE_FAULTS.map((e) => (
              <button key={e} type="button" className="button" onClick={() => onPoint({ slot, outcome, shot: 'Serve Fault / Technical', error: e })}>
                {formatErrorReason(e)}
              </button>
            ))}
          </div>
        </>
      ) : (
        <>
          <h3>{t('Pilih pukulan untuk menyimpan poin', 'Pick the shot to save the point')}</h3>
          <div className="shots">
            {(all ? [...COMMON_SHOTS, ...OTHER_SHOTS] : COMMON_SHOTS).map((shot) => (
              <button key={shot} type="button" onClick={() => onPoint({ slot, outcome, shot, error, forcedBy })}>{shot}</button>
            ))}
          </div>
          {!all && (
            <button type="button" className="button quiet wide" onClick={() => setAll(true)}>
              {t('Pukulan lain', 'More shots')}
            </button>
          )}
        </>
      )}
    </Sheet>
  );
}

function Finished({
  match, pos, sent, onSave, onDiscard, onUndo,
}: {
  match: MatchRecord;
  pos: Position;
  sent: boolean;
  onSave: () => void;
  onDiscard: () => void;
  onUndo: () => void;
}) {
  const { t } = useLanguage();
  const won = setsWon(pos.sets);
  const winner = won.home > won.away ? match.homeTeamName : match.awayTeamName;
  return (
    <main className="finished">
      <h2>{pos.finished ? t(`${shortTeam(winner)} menang`, `${shortTeam(winner)} win`) : t('Pertandingan diakhiri', 'Match ended')}</h2>
      <p>
        {match.undecided
          ? t(`${match.points.length} poin tercatat. Simpan hasil ini?`, `${match.points.length} points recorded. Save this result?`)
          : sent
          ? t(`${match.points.length} poin tersimpan di database.`, `${match.points.length} points saved in the database.`)
          : t(`${match.points.length} poin tersimpan di ponsel ini.`, `${match.points.length} points saved on this phone.`)}
      </p>
      <div className="stack">
        {match.undecided ? (
          <>
            <button type="button" className="button primary" onClick={onSave}>{t('Simpan', 'Save')}</button>
            <button type="button" className="button danger" onClick={onDiscard}>
              <Icon name="trash" />
              {t('Buang', 'Discard')}
            </button>
            <button type="button" className="button quiet" onClick={onUndo}>
              <Icon name="undo" />
              {pos.finished ? t('Batalkan poin terakhir', 'Undo last point') : t('Lanjut mencatat', 'Keep scoring')}
            </button>
          </>
        ) : (
          <>
            <a className="button primary" href={`#/match/${match.id}`}>{t('Lihat statistik', 'See stats')}</a>
            <ShareStats match={match} />
            <a className="button" href="#/">{t('Selesai', 'Done')}</a>
          </>
        )}
      </div>
    </main>
  );
}
