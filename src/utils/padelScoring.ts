/**
 * Padel scoring, derived entirely from the list of points. Used by both the web app and mobile/.
 *
 * Nothing about the running score is kept outside the match record, so closing
 * the app, reloading or undoing always lands on the right score.
 */
import type {
  CourtSlot,
  ErrorDirection,
  MatchPointEvent,
  MatchRecord,
  PointOutcome,
  SetScoreSummary,
  ShotType,
  TeamSide,
} from '../types/padel';

type Rule = MatchRecord['scoringRule'];
type Tally = { home: number; away: number };

export interface Position {
  sets: SetScoreSummary[];
  /** Points in the current game, as plain counts. */
  raw: Tally;
  /** How many times the current game has reached deuce. */
  deuces: number;
  /** Games completed in the whole match. */
  games: number;
  isTieBreak: boolean;
  /** The next point decides the game (golden point, or third deuce on star point). */
  isDecider: boolean;
  /** Times the teams have changed ends. */
  endChanges: number;
  finished: boolean;
}

export interface PointInput {
  slot: CourtSlot;
  outcome: PointOutcome;
  shot: ShotType;
  error?: ErrorDirection;
  forcedBy?: CourtSlot;
  serveAttempt: 1 | 2;
  /** Seconds since the first ball, or the position in the video being scored. */
  elapsed: number;
  /** Optional observations, stored only when the scorer entered them. */
  details?: PointDetails;
}

export type PointDetails = Pick<
  MatchPointEvent,
  | 'letCount'
  | 'serveTarget'
  | 'serveFormation'
  | 'goldenPointReceiverChoice'
  | 'tacticalZone'
  | 'rallyLength'
  | 'coords'
>;

export const sideOf = (slot: CourtSlot): TeamSide => (slot.startsWith('HOME') ? 'HOME' : 'AWAY');
export const otherSide = (side: TeamSide): TeamSide => (side === 'HOME' ? 'AWAY' : 'HOME');
export const partnerOf = (slot: CourtSlot): CourtSlot =>
  `${sideOf(slot)}_${slot.endsWith('LEFT') ? 'RIGHT' : 'LEFT'}` as CourtSlot;
export const slotsOf = (side: TeamSide): CourtSlot[] =>
  side === 'HOME' ? ['HOME_LEFT', 'HOME_RIGHT'] : ['AWAY_LEFT', 'AWAY_RIGHT'];

export const setsWon = (sets: SetScoreSummary[]): Tally => ({
  home: sets.filter((s) => s.homeGames > s.awayGames).length,
  away: sets.filter((s) => s.awayGames > s.homeGames).length,
});

const isSetOver = ({ homeGames: h, awayGames: a }: SetScoreSummary) =>
  h === 7 || a === 7 || (Math.max(h, a) >= 6 && Math.abs(h - a) >= 2);

const isDeciderAt = (raw: Tally, deuces: number, rule: Rule, tieBreak: boolean) =>
  !tieBreak &&
  raw.home >= 3 &&
  raw.home === raw.away &&
  (rule === 'GOLDEN_POINT' || (rule === 'STAR_POINT' && deuces >= 3));

export function replay(winners: TeamSide[], rule: Rule, bestOf: 3 | 5 = 3): Position {
  const setsToWin = bestOf === 5 ? 3 : 2;
  const sets: SetScoreSummary[] = [{ setNumber: 1, homeGames: 0, awayGames: 0 }];
  let raw: Tally = { home: 0, away: 0 };
  let deuces = 0;
  let games = 0;
  let endChanges = 0;
  let finished = false;

  for (const winner of winners) {
    if (finished) break;
    const set = sets[sets.length - 1];
    const tieBreak = set.homeGames === 6 && set.awayGames === 6;
    const decider = isDeciderAt(raw, deuces, rule, tieBreak);
    raw = {
      home: raw.home + (winner === 'HOME' ? 1 : 0),
      away: raw.away + (winner === 'AWAY' ? 1 : 0),
    };
    const lead = Math.abs(raw.home - raw.away);
    const top = Math.max(raw.home, raw.away);
    const gameOver = tieBreak ? top >= 7 && lead >= 2 : top >= 4 && (decider || lead >= 2);

    if (!gameOver) {
      if (!tieBreak && raw.home >= 3 && raw.home === raw.away) deuces += 1;
      if (tieBreak && (raw.home + raw.away) % 6 === 0) endChanges += 1;
      continue;
    }

    if (tieBreak) set.tieBreakScore = raw;
    if (winner === 'HOME') set.homeGames += 1;
    else set.awayGames += 1;
    games += 1;
    raw = { home: 0, away: 0 };
    deuces = 0;
    if ((set.homeGames + set.awayGames) % 2 === 1) endChanges += 1;

    if (isSetOver(set)) {
      const won = setsWon(sets);
      if (won.home === setsToWin || won.away === setsToWin) finished = true;
      else sets.push({ setNumber: (sets.length + 1) as SetScoreSummary['setNumber'], homeGames: 0, awayGames: 0 });
    }
  }

  const set = sets[sets.length - 1];
  const isTieBreak = !finished && set.homeGames === 6 && set.awayGames === 6;
  return {
    sets,
    raw,
    deuces,
    games,
    isTieBreak,
    isDecider: isDeciderAt(raw, deuces, rule, isTieBreak),
    endChanges,
    finished,
  };
}

export const positionOf = (match: MatchRecord): Position =>
  replay(match.points.map((p) => p.pointWinnerSide), match.scoringRule, match.bestOf);

export function gameScore(pos: Position): { home: string; away: string } {
  const { home: h, away: a } = pos.raw;
  if (pos.isTieBreak) return { home: String(h), away: String(a) };
  const names = ['0', '15', '30', '40'];
  if (h <= 3 && a <= 3) return { home: names[h], away: names[a] };
  if (h === a) return { home: '40', away: '40' };
  return h > a ? { home: 'AD', away: '40' } : { home: '40', away: 'AD' };
}

/** Which of the four service turns is up. Tie-breaks rotate 1–2–2–2. */
const turnOf = (pos: Position) => {
  const tb = pos.isTieBreak ? Math.floor((pos.raw.home + pos.raw.away + 1) / 2) : 0;
  return (pos.games + tb) % 4;
};

/**
 * The four service turns. Setup stores only the first server, so a turn without one of its own
 * goes to the partner of whoever has the pair's other turn; null while a pair has not chosen.
 */
export function serviceTurns(match: MatchRecord): Array<CourtSlot | null> {
  const order = match.serviceOrder ?? [match.currentServerSlot];
  const partner = (slot?: CourtSlot | null) => (slot ? partnerOf(slot) : null);
  return [0, 1, 2, 3].map((turn) => order[turn] ?? partner(order[(turn + 2) % 4]));
}

/** The server for the next point, or null while the second pair has not chosen yet. */
export function serverOf(match: MatchRecord, pos = positionOf(match)): CourtSlot | null {
  return serviceTurns(match)[turnOf(pos)];
}

/** Side that must choose its first server (only happens once, before game two). */
export const sideChoosingServer = (match: MatchRecord): TeamSide =>
  otherSide(sideOf(match.serviceOrder?.[0] ?? match.currentServerSlot));

/** A pair may pick who serves first only before each side's opening game of a set. */
export function canSwapServer(pos: Position): boolean {
  const set = pos.sets[pos.sets.length - 1];
  return (
    !pos.finished && pos.raw.home + pos.raw.away === 0 && set.homeGames + set.awayGames < 2
  );
}

const sync = ({ undecided: _, ...match }: MatchRecord): MatchRecord => {
  const pos = positionOf(match);
  return {
    ...match,
    status: pos.finished ? 'FINISHED' : 'LIVE',
    ...(pos.finished && { undecided: true }),
    sets: pos.sets,
    currentPointScore: gameScore(pos),
    currentServerSlot: serverOf(match, pos) ?? match.currentServerSlot,
  };
};

/** Ends a match before the score has decided it. */
export const endEarly = (match: MatchRecord): MatchRecord => ({
  ...match, status: 'FINISHED', undecided: true, currentPointScore: { home: '0', away: '0' },
});

/** Back to scoring from the finish screen: takes back the last point, or the early end. */
export const reopen = (match: MatchRecord): MatchRecord =>
  positionOf(match).finished ? undoPoint(match) : sync(match);

/** The scorer chose to save: the match may go to the database. */
export const confirmResult = ({ undecided: _, ...match }: MatchRecord): MatchRecord => match;

/** Makes `slot` serve the current turn; the partner takes the pair's other turn. */
export function setServer(match: MatchRecord, slot: CourtSlot): MatchRecord {
  const turn = turnOf(positionOf(match));
  const order: Array<CourtSlot | null> = [0, 1, 2, 3].map((i) => match.serviceOrder?.[i] ?? null);
  order[turn] = slot;
  order[(turn + 2) % 4] = partnerOf(slot);
  return sync({ ...match, serviceOrder: order });
}

/** Clears the order so the scorer can say again who serves; recorded points keep their server. */
export const askServer = (match: MatchRecord): MatchRecord =>
  sync({ ...match, serviceOrder: [null, null, null, null] });

/** Slots that may serve the next point: one pair once the other has served, else anyone. */
export function serverChoices(match: MatchRecord): CourtSlot[] {
  const last = match.points[match.points.length - 1];
  if (!match.serviceOrder?.some(Boolean)) return [...slotsOf('HOME'), ...slotsOf('AWAY')];
  return last ? slotsOf(sideChoosingServer(match)) : [];
}

export const clock = (sec: number) =>
  [Math.floor(sec / 3600), Math.floor((sec % 3600) / 60), Math.floor(sec % 60)]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');

export function addPoint(match: MatchRecord, input: PointInput): MatchRecord {
  const pos = positionOf(match);
  const server = serverOf(match, pos);
  if (pos.finished || !server) return match;

  const servingSide = sideOf(server);
  const actingSide = sideOf(input.slot);
  const winner = input.outcome === 'WINNER' ? actingSide : otherSide(actingSide);
  const set = pos.sets[pos.sets.length - 1];
  const before = gameScore(pos);
  const after = replay([...match.points.map((p) => p.pointWinnerSide), winner], match.scoringRule, match.bestOf);
  const [serving, receiving] =
    servingSide === 'HOME' ? [pos.raw.home, pos.raw.away] : [pos.raw.away, pos.raw.home];
  const index = match.points.length + 1;

  const point: MatchPointEvent = {
    ...input.details,
    id: `${match.id}-pt-${index}`,
    pointIndex: index,
    displayNumber: index,
    timestamp: clock(input.elapsed),
    videoSeconds: input.elapsed,
    setNumber: set.setNumber,
    gameNumber: set.homeGames + set.awayGames + 1,
    isTieBreak: pos.isTieBreak || undefined,
    homeGamesBefore: set.homeGames,
    awayGamesBefore: set.awayGames,
    homePointScoreBefore: before.home,
    awayPointScoreBefore: before.away,
    serverSlot: server,
    servingSide,
    serveBoxSide: (pos.raw.home + pos.raw.away) % 2 === 0 ? 'RIGHT_DEUCE' : 'LEFT_AD',
    serveAttempt: input.serveAttempt,
    isBreakPoint:
      !pos.isTieBreak && (pos.isDecider || (receiving >= 3 && receiving > serving)),
    isGameWinningPoint: after.games > pos.games,
    isGoldenPoint: pos.isDecider || undefined,
    actingSlot: input.slot,
    actingSide,
    forcedBySlot: input.outcome === 'FORCED_ERROR' ? input.forcedBy : undefined,
    outcome: input.outcome,
    pointWinnerSide: winner,
    shotType: input.shot,
    errorDirection: input.outcome === 'WINNER' ? undefined : input.error,
  };
  return sync({ ...match, points: [...match.points, point] });
}

export function undoPoint(match: MatchRecord): MatchRecord {
  const removed = match.points[match.points.length - 1];
  if (!removed) return match;
  const back = sync({ ...match, points: match.points.slice(0, -1) });
  // The pair may have swapped servers since; put back whoever really served that point.
  return removed.serverSlot && serverOf(back) !== removed.serverSlot
    ? setServer(back, removed.serverSlot)
    : back;
}
