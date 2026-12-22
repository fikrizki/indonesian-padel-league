export type CourtSlot = 'HOME_LEFT' | 'HOME_RIGHT' | 'AWAY_LEFT' | 'AWAY_RIGHT';

export type TeamSide = 'HOME' | 'AWAY';

export type PointOutcome = 'WINNER' | 'FORCED_ERROR' | 'UNFORCED_ERROR' | 'RULE_FAULT';

export type ShotType =
  | 'Ace (Saque Directo)'
  | 'Service Return'
  | 'Smash'
  | 'Smash for 3'
  | 'Smash for 4'
  | 'Smash Traída'
  | 'Counter Smash'
  | 'Fake Smash (Amago)'
  | 'Bandeja'
  | 'Vibora'
  | 'Rulo'
  | 'Gancho'
  | 'Forehand Volley'
  | 'Backhand Volley'
  | 'Block Volley'
  | 'Drop Shot (Dejada)'
  | 'Dormilona'
  | 'Bajada'
  | 'Chikita'
  | 'Lob'
  | 'Doble Pared'
  | 'Contrapared'
  | 'Out-of-Court Return'
  | 'Forehand'
  | 'Backhand'
  | 'Serve Fault / Technical';

export type ShotCategory =
  | 'SERVE_RETURN'
  | 'OVERHEAD'
  | 'VOLLEY_NET'
  | 'TRANSITION'
  | 'GROUND_RETURN';

export type ErrorDirection =
  | 'Net'
  | 'Out Back'
  | 'Out Left'
  | 'Out Right'
  | 'Own Mesh (Kawat Sendiri)'
  | 'Out Direct Over Fence'
  | 'Double Fault: Net'
  | 'Double Fault: Out Box'
  | 'Double Fault: Hit Mesh (Rule 7e)'
  | 'Double Fault: Foot Fault (Rule 7a)'
  | 'Double Fault: Above Waist (Rule 7b)'
  | 'Double Bounce (Pantul 2x)'
  | 'Body / Partner Hit (Rule 13f)'
  | 'Net / Post Touch (Rule 13c)'
  | 'Reach Over Net Early (Rule 13d)'
  | 'Double Hit / Carry (Rule 13i)'
  | 'Loose Racket / Strap (Rule 13k)'
  | 'Code Violation: Point Penalty';

export type ServeTarget = 'Side Glass' | 'T-Line (Center)' | 'Body';

export type ServeFormation = 'Traditional' | 'Australian';

export type CourtTacticalZone = 'NET_ZONE' | 'TRANSITION_ZONE' | 'BACK_DEFENSE' | 'OUT_OF_COURT';

export type MatchPeriod = 'ALL' | 'SET_1' | 'SET_2' | 'SET_3';

export type MatchCategory =
  | 'IPL - Men'
  | 'IPL - Women'
  | "Men's Local"
  | "Men's Pro"
  | "Women's Open";

export interface CourtCoordinates {
  fromX: number;
  fromY: number;
  toX: number;
  toY: number;
}

export interface MatchIncidentLog {
  id: string;
  timestamp: string;
  setNumber: number;
  gameNumber: number;
  type:
    | 'WARNING'
    | 'POINT_PENALTY'
    | 'MEDICAL_TIMEOUT'
    | 'EQUIPMENT_ADJUSTMENT'
    | 'SIDE_CHANGE_COACHING';
  slot?: CourtSlot;
  teamSide: TeamSide;
  description: string;
}

export interface MatchPointEvent {
  id: string;
  pointIndex: number;
  displayNumber: number;
  timestamp: string;
  videoSeconds: number;
  setNumber: 1 | 2 | 3 | 4 | 5;
  gameNumber: number;
  isTieBreak?: boolean;
  homeGamesBefore: number;
  awayGamesBefore: number;
  homePointScoreBefore?: string;
  awayPointScoreBefore?: string;
  serverSlot?: CourtSlot;
  servingSide: TeamSide;
  serveBoxSide?: 'RIGHT_DEUCE' | 'LEFT_AD';
  serveAttempt?: 1 | 2;
  letCount?: number;
  serveTarget?: ServeTarget;
  serveFormation?: ServeFormation;
  goldenPointReceiverChoice?: 'LEFT_REVES' | 'RIGHT_DRIVE';
  isBreakPoint: boolean;
  isGameWinningPoint: boolean;
  isGoldenPoint?: boolean;
  actingSlot: CourtSlot;
  actingSide: TeamSide;
  forcedBySlot?: CourtSlot;
  outcome: PointOutcome;
  pointWinnerSide: TeamSide;
  shotType: ShotType;
  errorDirection?: ErrorDirection;
  tacticalZone?: CourtTacticalZone;
  /** Optional: only present if explicitly logged by inputter */
  rallyLength?: number;
  /** Optional: only present if explicitly plotted by inputter */
  coords?: CourtCoordinates;
}

export interface MatchSlotPlayer {
  id: string;
  name: string;
  shortName: string;
  slot: CourtSlot;
  side: TeamSide;
  courtSideLabel: string;
  color: string;
}

export interface SetScoreSummary {
  setNumber: 1 | 2 | 3 | 4 | 5;
  homeGames: number;
  awayGames: number;
  tieBreakScore?: { home: number; away: number };
}

export interface OfficialDivisionStanding {
  rank: number;
  totalPlay: number;
  wins: number;
  losses: number;
  points: number;
  matchDiff: number;
  setDiff: number;
}

/**
 * Strictly real club fields extracted from https://event.skorapp.id/matches?id=ipl
 */
export interface ClubTeam {
  id: string;
  name: string;
  monogram: string;
  primaryColor: string;
  menRoster: string[];
  womenRoster: string[];
  officialMen: OfficialDivisionStanding;
  officialWomen: OfficialDivisionStanding;
}

/**
 * Real SkorApp completed match scorecards (set scores & pairs only — no shot data)
 */
export interface SkorAppMatchResult {
  id: string;
  round: string;
  division: 'IPL - Men' | 'IPL - Women';
  tieLabel: string;
  homeTeamId: string;
  homeTeamName: string;
  homePair: string;
  awayTeamId: string;
  awayTeamName: string;
  awayPair: string;
  setsScoreLabel: string;
  winnerSide: TeamSide;
}

export interface UpcomingLeagueFixture {
  id: string;
  round: string;
  division: 'IPL - Men' | 'IPL - Women';
  tieLabel: string;
  homeTeamId: string;
  awayTeamId: string;
}

export interface MatchRecord {
  id: string;
  competition: string;
  round: string;
  fixture: string;
  matchLabel: string;
  category: MatchCategory;
  venue: string;
  session?: string;
  date?: string;
  officialScorer: string;
  status: 'FINISHED' | 'LIVE';
  /** Finished, but the scorer has not chosen between saving and discarding; kept on this device. */
  undecided?: boolean;
  /** New matches are always STAR_POINT; the others are kept so older recordings still count right. */
  scoringRule: 'GOLDEN_POINT' | 'ADVANTAGE' | 'STAR_POINT';
  /** Match length in sets; 3 when absent. */
  bestOf?: 3 | 5;
  outOfCourtAllowed?: boolean;
  serviceOrder?: Array<CourtSlot | null>;
  homeTeamId: string;
  awayTeamId: string;
  homeTeamName: string;
  awayTeamName: string;
  players: Record<CourtSlot, MatchSlotPlayer>;
  sets: SetScoreSummary[];
  currentPointScore: {
    home: string;
    away: string;
  };
  currentServerSlot: CourtSlot;
  videoUrl?: string;
  /** Where the first ball is in the video, so point times line up with it. */
  videoStartSeconds?: number;
  incidents?: MatchIncidentLog[];
  points: MatchPointEvent[];
}

export interface CoachStudyBookmark {
  id: string;
  matchId: string;
  pointId: string;
  teamId: string;
  tag:
    | 'Pola Serangan'
    | 'Evaluasi Unforced Error'
    | 'Strategi Servis & Return'
    | 'Momen Break Point'
    | 'Target Kulkas (Isolasi)';
  note: string;
  createdAt: string;
}

export const SHOT_GROUPS: Array<{
  groupLabel: string;
  shots: ShotType[];
}> = [
  {
    groupLabel: 'Overhead & Smash',
    shots: [
      'Smash',
      'Smash for 3',
      'Smash for 4',
      'Smash Traída',
      'Counter Smash',
      'Fake Smash (Amago)',
      'Bandeja',
      'Vibora',
      'Rulo',
      'Gancho',
    ],
  },
  {
    groupLabel: 'Net & Volley',
    shots: [
      'Forehand Volley',
      'Backhand Volley',
      'Block Volley',
      'Drop Shot (Dejada)',
      'Dormilona',
    ],
  },
  {
    groupLabel: 'Dinding, Transisi & Rule 16',
    shots: [
      'Bajada',
      'Chikita',
      'Lob',
      'Doble Pared',
      'Contrapared',
      'Out-of-Court Return',
    ],
  },
  {
    groupLabel: 'Servis, Return & Groundstroke',
    shots: [
      'Ace (Saque Directo)',
      'Service Return',
      'Forehand',
      'Backhand',
      'Serve Fault / Technical',
    ],
  },
];

export const SHOT_TYPES: ShotType[] = SHOT_GROUPS.flatMap((g) => g.shots);

/** The shots that end most rallies, offered first when recording a point. */
export const COMMON_SHOTS: ShotType[] = [
  'Smash', 'Smash for 3', 'Smash for 4', 'Vibora', 'Bandeja', 'Bajada',
  'Forehand Volley', 'Backhand Volley', 'Lob', 'Forehand', 'Backhand', 'Service Return',
];

export const OTHER_SHOTS: ShotType[] = SHOT_TYPES.filter(
  (s) => !COMMON_SHOTS.includes(s) && s !== 'Ace (Saque Directo)' && s !== 'Serve Fault / Technical'
);

export const SHOT_CATEGORY_MAP: Record<ShotType, ShotCategory> = {
  'Ace (Saque Directo)': 'SERVE_RETURN',
  'Service Return': 'SERVE_RETURN',
  'Serve Fault / Technical': 'SERVE_RETURN',
  Smash: 'OVERHEAD',
  'Smash for 3': 'OVERHEAD',
  'Smash for 4': 'OVERHEAD',
  'Smash Traída': 'OVERHEAD',
  'Counter Smash': 'OVERHEAD',
  'Fake Smash (Amago)': 'OVERHEAD',
  Bandeja: 'OVERHEAD',
  Vibora: 'OVERHEAD',
  Rulo: 'OVERHEAD',
  Gancho: 'OVERHEAD',
  'Forehand Volley': 'VOLLEY_NET',
  'Backhand Volley': 'VOLLEY_NET',
  'Block Volley': 'VOLLEY_NET',
  'Drop Shot (Dejada)': 'VOLLEY_NET',
  Dormilona: 'VOLLEY_NET',
  Bajada: 'TRANSITION',
  Chikita: 'TRANSITION',
  Lob: 'TRANSITION',
  'Doble Pared': 'TRANSITION',
  Contrapared: 'TRANSITION',
  'Out-of-Court Return': 'TRANSITION',
  Forehand: 'GROUND_RETURN',
  Backhand: 'GROUND_RETURN',
};

export const CORE_DIRECTIONAL_ERRORS: ErrorDirection[] = [
  'Net',
  'Out Back',
  'Out Left',
  'Out Right',
  'Own Mesh (Kawat Sendiri)',
  'Out Direct Over Fence',
];

export const SERVICE_DOUBLE_FAULT_ERRORS: ErrorDirection[] = [
  'Double Fault: Net',
  'Double Fault: Out Box',
  'Double Fault: Hit Mesh (Rule 7e)',
  'Double Fault: Foot Fault (Rule 7a)',
  'Double Fault: Above Waist (Rule 7b)',
];

export const TECHNICAL_RULE_FAULTS: ErrorDirection[] = [
  'Double Bounce (Pantul 2x)',
  'Body / Partner Hit (Rule 13f)',
  'Net / Post Touch (Rule 13c)',
  'Reach Over Net Early (Rule 13d)',
  'Double Hit / Carry (Rule 13i)',
  'Loose Racket / Strap (Rule 13k)',
  'Code Violation: Point Penalty',
];

export const ERROR_DIRECTIONS: ErrorDirection[] = [
  ...CORE_DIRECTIONAL_ERRORS,
  ...SERVICE_DOUBLE_FAULT_ERRORS,
  ...TECHNICAL_RULE_FAULTS,
];
