export type CourtSlot = 'HOME_LEFT' | 'HOME_RIGHT' | 'AWAY_LEFT' | 'AWAY_RIGHT';

export type TeamSide = 'HOME' | 'AWAY';

/**
 * 4 Complete FIP & Pro Padel Point Outcomes:
 * - WINNER: Clean untouched winner / Ace / x3 / x4 / Traída / Dormilona / Out-of-Court winner
 * - FORCED_ERROR: Opponent touched the ball but missed due to extreme pace/spin/depth pressure
 * - UNFORCED_ERROR: Technical/tactical miss on a playable ball (Net, Out Glass, Out Mesh, Own Mesh)
 * - RULE_FAULT: Official FIP Rule fault/penalty (Double Fault, Net Touch, Body Hit, Double Bounce, Double Hit, Code Violation)
 */
export type PointOutcome = 'WINNER' | 'FORCED_ERROR' | 'UNFORCED_ERROR' | 'RULE_FAULT';

export type ShotType =
  // Serve & Return
  | 'Ace (Saque Directo)'
  | 'Service Return'
  // Overheads & Smashes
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
  // Net & Volleys
  | 'Forehand Volley'
  | 'Backhand Volley'
  | 'Block Volley'
  | 'Drop Shot (Dejada)'
  | 'Dormilona'
  // Glass, Transition & Out-of-Court (FIP Rule 16)
  | 'Bajada'
  | 'Chikita'
  | 'Lob'
  | 'Doble Pared'
  | 'Contrapared'
  | 'Out-of-Court Return'
  // Groundstrokes & Fault Trigger
  | 'Forehand'
  | 'Backhand'
  | 'Serve Fault / Technical';

export type ShotCategory =
  | 'SERVE_RETURN'
  | 'OVERHEAD'
  | 'VOLLEY_NET'
  | 'TRANSITION'
  | 'GROUND_RETURN';

/**
 * Complete FIP Rule 7, 9, 13, 16 Error & Fault Classifications
 */
export type ErrorDirection =
  // Standard Directional Outs (FIP Rule 13)
  | 'Net'
  | 'Out Back'
  | 'Out Left'
  | 'Out Right'
  | 'Own Mesh (Kawat Sendiri)'
  | 'Out Direct Over Fence'
  // FIP Rule 7 Service Double Fault Reasons
  | 'Double Fault: Net'
  | 'Double Fault: Out Box'
  | 'Double Fault: Hit Mesh (Rule 7e)'
  | 'Double Fault: Foot Fault (Rule 7a)'
  | 'Double Fault: Above Waist (Rule 7b)'
  // FIP Rule 13 & 16 Technical Faults & Disciplinary Penalties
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
  fromX: number; // 0..100 (left to right across 10m width)
  fromY: number; // 0..100 (0 = Home back glass, 50 = Net, 100 = Away back glass across 20m length)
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
  setNumber: 1 | 2 | 3;
  gameNumber: number;
  isTieBreak?: boolean;
  homeGamesBefore: number;
  awayGamesBefore: number;
  homePointScoreBefore: string;
  awayPointScoreBefore: string;
  serverSlot: CourtSlot;
  servingSide: TeamSide;
  serveBoxSide?: 'RIGHT_DEUCE' | 'LEFT_AD';
  serveAttempt?: 1 | 2; // 1st Serve vs 2nd Serve
  letCount?: number; // FIP Rule 9 service lets replayed
  serveTarget?: ServeTarget;
  serveFormation?: ServeFormation;
  goldenPointReceiverChoice?: 'LEFT_REVES' | 'RIGHT_DRIVE';
  isBreakPoint: boolean;
  isGameWinningPoint: boolean;
  isGoldenPoint: boolean;
  actingSlot: CourtSlot;
  actingSide: TeamSide;
  forcedBySlot?: CourtSlot; // When outcome === 'FORCED_ERROR', which opponent forced the error
  outcome: PointOutcome;
  pointWinnerSide: TeamSide;
  shotType: ShotType;
  errorDirection?: ErrorDirection;
  tacticalZone?: CourtTacticalZone;
  rallyLength: number;
  coords: CourtCoordinates;
}

export interface MatchSlotPlayer {
  id: string;
  name: string;
  shortName: string;
  slot: CourtSlot;
  side: TeamSide;
  courtSideLabel: string;
  tacticalRole: 'Revés (Left)' | 'Drive (Right)';
  color: string;
}

export interface SetScoreSummary {
  setNumber: 1 | 2 | 3;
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

export interface ClubTeam {
  id: string;
  name: string;
  shortCode: string;
  monogram: string;
  city: string;
  homeVenue: string;
  coachName: string;
  primaryColor: string;
  secondaryColor: string;
  foundedYear: number;
  motto: string;
  menRoster: string[];
  womenRoster: string[];
  officialMen: OfficialDivisionStanding;
  officialWomen: OfficialDivisionStanding;
}

export interface UpcomingLeagueFixture {
  id: string;
  round: string;
  division: 'IPL - Men' | 'IPL - Women';
  tieLabel: string;
  homeTeamId: string;
  awayTeamId: string;
  venue: string;
  windowLabel: string;
}

export interface MatchRecord {
  id: string;
  competition: string;
  round: string;
  fixture: string;
  matchLabel: string;
  category: MatchCategory;
  venue: string;
  city: string;
  session: string;
  date: string;
  officialScorer: string;
  status: 'FINISHED' | 'LIVE';
  scoringRule: 'GOLDEN_POINT' | 'ADVANTAGE' | 'STAR_POINT';
  outOfCourtAllowed?: boolean; // FIP Rule 16 exterior play authorization
  /**
   * Manual 4-server sequence [Serve 1, Serve 2, Serve 3, Serve 4].
   * Games 1..4 let the inputter pick each slot manually; from Game 5+ it cycles from Serve 1 automatically!
   */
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
