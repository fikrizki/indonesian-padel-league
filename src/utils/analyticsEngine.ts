import {
  ERROR_DIRECTIONS,
  SHOT_CATEGORY_MAP,
  SHOT_TYPES,
  type ClubTeam,
  type CourtSlot,
  type CourtTacticalZone,
  type ErrorDirection,
  type MatchPeriod,
  type MatchPointEvent,
  type MatchRecord,
  type ShotType,
} from '../types/padel';

export interface PlayerMatchStatSummary {
  slot: CourtSlot;
  playerId: string;
  name: string;
  shortName: string;
  side: 'HOME' | 'AWAY';
  courtSideLabel: string;
  color: string;
  winners: number;
  aces: number;
  forcedErrorsInduced: number;
  forcedErrorsCommitted: number;
  unforcedErrors: number;
  ruleFaults: number;
  doubleFaults: number;
  diff: number;
  proImpactRating: number;
  isMvp: boolean;
  involvementShare: number;
  winnersByShot: Record<ShotType, number>;
  errorsByShot: Record<ShotType, number>;
  errorsByDirection: Record<ErrorDirection, number>;
  clutchDiff: number;
}

export interface PeriodTeamComparison {
  hasServeAttemptData: boolean;
  hasRallyLengthData: boolean;
  hasZoneData: boolean;
  hasCourtCoordsData: boolean;
  pointsWon: { home: number; away: number };
  winners: { home: number; away: number };
  aces: { home: number; away: number };
  forcedErrorsWon: { home: number; away: number };
  unforcedErrors: { home: number; away: number };
  ruleFaultsCommitted: { home: number; away: number };
  doubleFaults: { home: number; away: number };
  diff: { home: number; away: number };
  firstServeInPct: { home: number; away: number; homeRaw: string; awayRaw: string };
  firstServeWonPct: { home: number; away: number };
  secondServeWonPct: { home: number; away: number };
  pointsWonOnServePct: { home: number; away: number; homeRaw: string; awayRaw: string };
  serviceGamesWon: {
    homeWon: number;
    homeTotal: number;
    awayWon: number;
    awayTotal: number;
    homeLabel: string;
    awayLabel: string;
  };
  breakPoints: {
    homeConv: number;
    homeChances: number;
    awayConv: number;
    awayChances: number;
    homeLabel: string;
    awayLabel: string;
  };
  goldenPoints: {
    homeWon: number;
    awayWon: number;
    total: number;
  };
  rallyPhases: {
    short1to4: { home: number; away: number };
    medium5to8: { home: number; away: number };
    long9plus: { home: number; away: number };
  };
  zonePointsWon: Record<CourtTacticalZone, { home: number; away: number }>;
  overheadWinners: { home: number; away: number };
  netVolleyWinners: { home: number; away: number };
  avgRallyLength: number;
}

export interface EvolutionDataPoint {
  stepIndex: number;
  pointEvent?: MatchPointEvent;
  homePairDiff: number;
  awayPairDiff: number;
  playerDiffs: Record<CourtSlot, number>;
}

/**
 * Strictly returns a tactical zone ONLY if recorded or derivable from plotted coords.
 * Never assumes a court zone when neither tacticalZone nor coords exist.
 */
export function inferTacticalZone(pt: MatchPointEvent): CourtTacticalZone | null {
  if (pt.tacticalZone) return pt.tacticalZone;
  if (pt.shotType === 'Out-of-Court Return') return 'OUT_OF_COURT';
  if (!pt.coords) return null;
  const y = pt.coords.fromY;
  const distFromNet = Math.abs(50 - y);
  if (distFromNet <= 17) return 'NET_ZONE';
  if (distFromNet <= 31) return 'TRANSITION_ZONE';
  return 'BACK_DEFENSE';
}

export function filterPointsByPeriod(
  points: MatchPointEvent[],
  period: MatchPeriod
): MatchPointEvent[] {
  if (period === 'ALL') return points;
  const targetSet = period === 'SET_1' ? 1 : period === 'SET_2' ? 2 : 3;
  return points.filter((p) => p.setNumber === targetSet);
}

export function computePlayerMatchStats(
  match: MatchRecord,
  period: MatchPeriod = 'ALL'
): Record<CourtSlot, PlayerMatchStatSummary> {
  const pts = filterPointsByPeriod(match.points, period);
  const slots: CourtSlot[] = ['HOME_RIGHT', 'HOME_LEFT', 'AWAY_LEFT', 'AWAY_RIGHT'];

  const emptyShotCounts = (): Record<ShotType, number> =>
    SHOT_TYPES.reduce((acc, s) => ({ ...acc, [s]: 0 }), {} as Record<ShotType, number>);

  const emptyDirCounts = (): Record<ErrorDirection, number> =>
    ERROR_DIRECTIONS.reduce((acc, d) => ({ ...acc, [d]: 0 }), {} as Record<ErrorDirection, number>);

  const result = {} as Record<CourtSlot, PlayerMatchStatSummary>;

  for (const slot of slots) {
    const pl = match.players[slot];
    result[slot] = {
      slot,
      playerId: pl.id,
      name: pl.name,
      shortName: pl.shortName,
      side: pl.side,
      courtSideLabel: pl.courtSideLabel,
      color: pl.color,
      winners: 0,
      aces: 0,
      forcedErrorsInduced: 0,
      forcedErrorsCommitted: 0,
      unforcedErrors: 0,
      ruleFaults: 0,
      doubleFaults: 0,
      diff: 0,
      proImpactRating: 0,
      isMvp: false,
      involvementShare: 50,
      winnersByShot: emptyShotCounts(),
      errorsByShot: emptyShotCounts(),
      errorsByDirection: emptyDirCounts(),
      clutchDiff: 0,
    };
  }

  for (const pt of pts) {
    const rec = result[pt.actingSlot];
    if (!rec) continue;

    if (pt.outcome === 'WINNER') {
      rec.winners += 1;
      if (pt.shotType === 'Ace (Saque Directo)') rec.aces += 1;
      rec.winnersByShot[pt.shotType] = (rec.winnersByShot[pt.shotType] || 0) + 1;
      if (pt.isBreakPoint || pt.isGoldenPoint) rec.clutchDiff += 1;
    } else if (pt.outcome === 'FORCED_ERROR') {
      rec.forcedErrorsCommitted += 1;
      if (pt.errorDirection) {
        rec.errorsByDirection[pt.errorDirection] = (rec.errorsByDirection[pt.errorDirection] || 0) + 1;
      }
      if (pt.forcedBySlot && result[pt.forcedBySlot]) {
        result[pt.forcedBySlot].forcedErrorsInduced += 1;
      }
    } else {
      rec.unforcedErrors += 1;
      if (pt.outcome === 'RULE_FAULT') rec.ruleFaults += 1;
      if (pt.errorDirection?.startsWith('Double Fault')) rec.doubleFaults += 1;
      rec.errorsByShot[pt.shotType] = (rec.errorsByShot[pt.shotType] || 0) + 1;
      if (pt.errorDirection) {
        rec.errorsByDirection[pt.errorDirection] = (rec.errorsByDirection[pt.errorDirection] || 0) + 1;
      }
      if (pt.isBreakPoint || pt.isGoldenPoint) rec.clutchDiff -= 1;
    }
  }

  const homeInvolvement =
    result.HOME_LEFT.winners +
    result.HOME_LEFT.unforcedErrors +
    result.HOME_LEFT.forcedErrorsCommitted +
    result.HOME_RIGHT.winners +
    result.HOME_RIGHT.unforcedErrors +
    result.HOME_RIGHT.forcedErrorsCommitted;
  const awayInvolvement =
    result.AWAY_LEFT.winners +
    result.AWAY_LEFT.unforcedErrors +
    result.AWAY_LEFT.forcedErrorsCommitted +
    result.AWAY_RIGHT.winners +
    result.AWAY_RIGHT.unforcedErrors +
    result.AWAY_RIGHT.forcedErrorsCommitted;

  for (const slot of slots) {
    const r = result[slot];
    r.diff = r.winners - r.unforcedErrors;
    r.proImpactRating =
      Math.round((r.winners + r.forcedErrorsInduced * 0.5 - r.unforcedErrors) * 10) / 10;
    const teamTotal = r.side === 'HOME' ? homeInvolvement : awayInvolvement;
    r.involvementShare =
      teamTotal > 0
        ? Math.round(((r.winners + r.unforcedErrors + r.forcedErrorsCommitted) / teamTotal) * 100)
        : 0;
  }

  if (pts.length > 0) {
    let bestSlot: CourtSlot = 'AWAY_LEFT';
    for (const slot of slots) {
      const curr = result[slot];
      const best = result[bestSlot];
      if (curr.diff > best.diff || (curr.diff === best.diff && curr.winners > best.winners)) {
        bestSlot = slot;
      }
    }
    result[bestSlot].isMvp = true;
  }

  return result;
}

export function computePeriodTeamComparison(
  match: MatchRecord,
  period: MatchPeriod = 'ALL'
): PeriodTeamComparison {
  const pts = filterPointsByPeriod(match.points, period);

  const hasServeAttemptData = pts.some((p) => p.serveAttempt !== undefined);
  const hasRallyLengthData = pts.some((p) => p.rallyLength !== undefined);
  const hasCourtCoordsData = pts.some((p) => p.coords !== undefined);
  const hasZoneData = pts.some((p) => inferTacticalZone(p) !== null);

  let homePointsWon = 0;
  let awayPointsWon = 0;
  let homeWinners = 0;
  let awayWinners = 0;
  let homeAces = 0;
  let awayAces = 0;
  let homeForcedWon = 0;
  let awayForcedWon = 0;
  let homeUE = 0;
  let awayUE = 0;
  let homeRuleFaults = 0;
  let awayRuleFaults = 0;
  let homeDoubleFaults = 0;
  let awayDoubleFaults = 0;

  let homeServeTotal = 0;
  let homeServeWon = 0;
  let homeServeAttemptTotal = 0;
  let homeFirstServeIn = 0;
  let homeFirstServeWon = 0;
  let homeSecondServeTotal = 0;
  let homeSecondServeWon = 0;

  let awayServeTotal = 0;
  let awayServeWon = 0;
  let awayServeAttemptTotal = 0;
  let awayFirstServeIn = 0;
  let awayFirstServeWon = 0;
  let awaySecondServeTotal = 0;
  let awaySecondServeWon = 0;

  let homeBpChances = 0;
  let homeBpConv = 0;
  let awayBpChances = 0;
  let awayBpConv = 0;

  let gpHome = 0;
  let gpAway = 0;
  let gpTotal = 0;

  const rallyPhases = {
    short1to4: { home: 0, away: 0 },
    medium5to8: { home: 0, away: 0 },
    long9plus: { home: 0, away: 0 },
  };

  const zonePointsWon: Record<CourtTacticalZone, { home: number; away: number }> = {
    NET_ZONE: { home: 0, away: 0 },
    TRANSITION_ZONE: { home: 0, away: 0 },
    BACK_DEFENSE: { home: 0, away: 0 },
    OUT_OF_COURT: { home: 0, away: 0 },
  };

  let homeOverheadW = 0;
  let awayOverheadW = 0;
  let homeVolleyW = 0;
  let awayVolleyW = 0;
  let totalRally = 0;
  let rallyCount = 0;

  const gameMap = new Map<
    string,
    { servingSide: 'HOME' | 'AWAY'; winnerSide?: 'HOME' | 'AWAY'; isTieBreak?: boolean }
  >();

  for (const pt of pts) {
    if (pt.pointWinnerSide === 'HOME') homePointsWon++;
    else awayPointsWon++;

    // Rally Length Attribution ONLY when explicitly recorded
    if (pt.rallyLength !== undefined) {
      totalRally += pt.rallyLength;
      rallyCount++;
      if (pt.rallyLength <= 4) {
        if (pt.pointWinnerSide === 'HOME') rallyPhases.short1to4.home++;
        else rallyPhases.short1to4.away++;
      } else if (pt.rallyLength <= 8) {
        if (pt.pointWinnerSide === 'HOME') rallyPhases.medium5to8.home++;
        else rallyPhases.medium5to8.away++;
      } else {
        if (pt.pointWinnerSide === 'HOME') rallyPhases.long9plus.home++;
        else rallyPhases.long9plus.away++;
      }
    }

    // Court Zone Attribution ONLY when explicitly recorded or plotted
    const zone = inferTacticalZone(pt);
    if (zone) {
      if (pt.pointWinnerSide === 'HOME') zonePointsWon[zone].home++;
      else zonePointsWon[zone].away++;
    }

    // Golden / Star Point Clutch
    if (pt.isGoldenPoint) {
      gpTotal++;
      if (pt.pointWinnerSide === 'HOME') gpHome++;
      else gpAway++;
    }

    // Outcome Breakdown
    if (pt.outcome === 'WINNER') {
      const cat = SHOT_CATEGORY_MAP[pt.shotType];
      if (pt.actingSide === 'HOME') {
        homeWinners++;
        if (pt.shotType === 'Ace (Saque Directo)') homeAces++;
        if (cat === 'OVERHEAD') homeOverheadW++;
        if (cat === 'VOLLEY_NET') homeVolleyW++;
      } else {
        awayWinners++;
        if (pt.shotType === 'Ace (Saque Directo)') awayAces++;
        if (cat === 'OVERHEAD') awayOverheadW++;
        if (cat === 'VOLLEY_NET') awayVolleyW++;
      }
    } else if (pt.outcome === 'FORCED_ERROR') {
      if (pt.pointWinnerSide === 'HOME') homeForcedWon++;
      else awayForcedWon++;
    } else {
      const isDF = Boolean(pt.errorDirection?.startsWith('Double Fault'));
      if (pt.actingSide === 'HOME') {
        homeUE++;
        if (pt.outcome === 'RULE_FAULT') homeRuleFaults++;
        if (isDF) homeDoubleFaults++;
      } else {
        awayUE++;
        if (pt.outcome === 'RULE_FAULT') awayRuleFaults++;
        if (isDF) awayDoubleFaults++;
      }
    }

    // Serve & Break Point Telemetry (ZERO assumed serve attempts!)
    const isDoubleFaultPt = Boolean(pt.errorDirection?.startsWith('Double Fault'));

    if (pt.servingSide === 'HOME') {
      homeServeTotal++;
      if (pt.pointWinnerSide === 'HOME') homeServeWon++;

      if (pt.serveAttempt !== undefined) {
        homeServeAttemptTotal++;
        if (pt.serveAttempt === 1 && !isDoubleFaultPt) {
          homeFirstServeIn++;
          if (pt.pointWinnerSide === 'HOME') homeFirstServeWon++;
        } else {
          homeSecondServeTotal++;
          if (pt.pointWinnerSide === 'HOME') homeSecondServeWon++;
        }
      }

      if (pt.isBreakPoint) {
        awayBpChances++;
        if (pt.pointWinnerSide === 'AWAY' && pt.isGameWinningPoint) awayBpConv++;
      }
    } else {
      awayServeTotal++;
      if (pt.pointWinnerSide === 'AWAY') awayServeWon++;

      if (pt.serveAttempt !== undefined) {
        awayServeAttemptTotal++;
        if (pt.serveAttempt === 1 && !isDoubleFaultPt) {
          awayFirstServeIn++;
          if (pt.pointWinnerSide === 'AWAY') awayFirstServeWon++;
        } else {
          awaySecondServeTotal++;
          if (pt.pointWinnerSide === 'AWAY') awaySecondServeWon++;
        }
      }

      if (pt.isBreakPoint) {
        homeBpChances++;
        if (pt.pointWinnerSide === 'HOME' && pt.isGameWinningPoint) homeBpConv++;
      }
    }

    const gKey = `${pt.setNumber}-${pt.gameNumber}`;
    const existing = gameMap.get(gKey) || { servingSide: pt.servingSide, isTieBreak: pt.isTieBreak };
    if (pt.isGameWinningPoint) {
      existing.winnerSide = pt.pointWinnerSide;
    }
    gameMap.set(gKey, existing);
  }

  let homeSrvGamesTotal = 0;
  let homeSrvGamesWon = 0;
  let awaySrvGamesTotal = 0;
  let awaySrvGamesWon = 0;

  for (const g of gameMap.values()) {
    if (!g.winnerSide || g.isTieBreak) continue;
    if (g.servingSide === 'HOME') {
      homeSrvGamesTotal++;
      if (g.winnerSide === 'HOME') homeSrvGamesWon++;
    } else {
      awaySrvGamesTotal++;
      if (g.winnerSide === 'AWAY') awaySrvGamesWon++;
    }
  }

  const pct = (num: number, den: number) => (den > 0 ? Math.round((num / den) * 100) : 0);

  return {
    hasServeAttemptData,
    hasRallyLengthData,
    hasZoneData,
    hasCourtCoordsData,
    pointsWon: { home: homePointsWon, away: awayPointsWon },
    winners: { home: homeWinners, away: awayWinners },
    aces: { home: homeAces, away: awayAces },
    forcedErrorsWon: { home: homeForcedWon, away: awayForcedWon },
    unforcedErrors: { home: homeUE, away: awayUE },
    ruleFaultsCommitted: { home: homeRuleFaults, away: awayRuleFaults },
    doubleFaults: { home: homeDoubleFaults, away: awayDoubleFaults },
    diff: { home: homeWinners - homeUE, away: awayWinners - awayUE },
    firstServeInPct: {
      home: pct(homeFirstServeIn, homeServeAttemptTotal),
      away: pct(awayFirstServeIn, awayServeAttemptTotal),
      homeRaw: `${homeFirstServeIn}/${homeServeAttemptTotal}`,
      awayRaw: `${awayFirstServeIn}/${awayServeAttemptTotal}`,
    },
    firstServeWonPct: {
      home: pct(homeFirstServeWon, homeFirstServeIn),
      away: pct(awayFirstServeWon, awayFirstServeIn),
    },
    secondServeWonPct: {
      home: pct(homeSecondServeWon, homeSecondServeTotal),
      away: pct(awaySecondServeWon, awaySecondServeTotal),
    },
    pointsWonOnServePct: {
      home: pct(homeServeWon, homeServeTotal),
      away: pct(awayServeWon, awayServeTotal),
      homeRaw: `${homeServeWon}/${homeServeTotal}`,
      awayRaw: `${awayServeWon}/${awayServeTotal}`,
    },
    serviceGamesWon: {
      homeWon: homeSrvGamesWon,
      homeTotal: homeSrvGamesTotal,
      awayWon: awaySrvGamesWon,
      awayTotal: awaySrvGamesTotal,
      homeLabel: `${homeSrvGamesWon}/${homeSrvGamesTotal}`,
      awayLabel: `${awaySrvGamesWon}/${awaySrvGamesTotal}`,
    },
    breakPoints: {
      homeConv: homeBpConv,
      homeChances: homeBpChances,
      awayConv: awayBpConv,
      awayChances: awayBpChances,
      homeLabel: `${homeBpConv}/${homeBpChances}`,
      awayLabel: `${awayBpConv}/${awayBpChances}`,
    },
    goldenPoints: {
      homeWon: gpHome,
      awayWon: gpAway,
      total: gpTotal,
    },
    rallyPhases,
    zonePointsWon,
    overheadWinners: { home: homeOverheadW, away: awayOverheadW },
    netVolleyWinners: { home: homeVolleyW, away: awayVolleyW },
    avgRallyLength: rallyCount > 0 ? Math.round((totalRally / rallyCount) * 10) / 10 : 0,
  };
}

export function computePerformanceEvolution(
  match: MatchRecord,
  period: MatchPeriod = 'ALL'
): EvolutionDataPoint[] {
  const pts = filterPointsByPeriod(match.points, period);
  let homePairDiff = 0;
  let awayPairDiff = 0;
  const playerDiffs: Record<CourtSlot, number> = {
    HOME_LEFT: 0,
    HOME_RIGHT: 0,
    AWAY_LEFT: 0,
    AWAY_RIGHT: 0,
  };

  const series: EvolutionDataPoint[] = [
    {
      stepIndex: 0,
      homePairDiff: 0,
      awayPairDiff: 0,
      playerDiffs: { ...playerDiffs },
    },
  ];

  pts.forEach((pt, idx) => {
    const delta = pt.outcome === 'WINNER' ? 1 : pt.outcome === 'FORCED_ERROR' ? 0 : -1;
    playerDiffs[pt.actingSlot] += delta;
    if (pt.actingSide === 'HOME') homePairDiff += delta;
    else awayPairDiff += delta;

    series.push({
      stepIndex: idx + 1,
      pointEvent: pt,
      homePairDiff,
      awayPairDiff,
      playerDiffs: { ...playerDiffs },
    });
  });

  return series;
}

export interface LeagueStandingRow {
  team: ClubTeam;
  division: 'MEN' | 'WOMEN';
  officialRank: number;
  matchesPlayed: number;
  wins: number;
  losses: number;
  leaguePoints: number;
  matchDiff: number;
  setDiff: number;
  recordedMatchesCount: number;
  totalWinners: number;
  totalUE: number;
  netDiff: number;
  avgServeWonPct: number;
}

const SEED_MATCH_IDS = new Set(['ab139ee9-da71-436d-8597-8f6bb97b278b']);

export function computeLeagueStandings(
  teams: ClubTeam[],
  matches: MatchRecord[],
  division: 'MEN' | 'WOMEN' = 'MEN'
): LeagueStandingRow[] {
  const map = new Map<string, LeagueStandingRow>();
  for (const t of teams) {
    const base = division === 'MEN' ? t.officialMen : t.officialWomen;
    map.set(t.id, {
      team: t,
      division,
      officialRank: base.rank,
      matchesPlayed: base.totalPlay,
      wins: base.wins,
      losses: base.losses,
      leaguePoints: base.points,
      matchDiff: base.matchDiff,
      setDiff: base.setDiff,
      recordedMatchesCount: 0,
      totalWinners: 0,
      totalUE: 0,
      netDiff: 0,
      avgServeWonPct: 0,
    });
  }

  const serveAccum = new Map<string, { won: number; total: number }>();

  for (const m of matches) {
    if (m.status !== 'FINISHED') continue;
    const isWomenMatch = m.category === 'IPL - Women' || m.category === "Women's Open";
    const homeRow = map.get(m.homeTeamId);
    const awayRow = map.get(m.awayTeamId);
    if (!homeRow || !awayRow) continue;

    const matchMatchesDivision = division === 'WOMEN' ? isWomenMatch : !isWomenMatch;

    if (matchMatchesDivision) {
      homeRow.recordedMatchesCount++;
      awayRow.recordedMatchesCount++;

      if (!SEED_MATCH_IDS.has(m.id)) {
        let hSets = 0;
        let aSets = 0;
        for (const s of m.sets) {
          if (s.homeGames > s.awayGames) hSets++;
          else if (s.awayGames > s.homeGames) aSets++;
        }
        homeRow.matchesPlayed++;
        awayRow.matchesPlayed++;
        homeRow.setDiff += hSets - aSets;
        awayRow.setDiff += aSets - hSets;

        if (hSets >= aSets) {
          homeRow.wins++;
          homeRow.leaguePoints += 3;
          homeRow.matchDiff += 1;
          awayRow.losses++;
          awayRow.matchDiff -= 1;
        } else {
          awayRow.wins++;
          awayRow.leaguePoints += 3;
          awayRow.matchDiff += 1;
          homeRow.losses++;
          homeRow.matchDiff -= 1;
        }
      }

      const stats = computePeriodTeamComparison(m, 'ALL');
      homeRow.totalWinners += stats.winners.home;
      homeRow.totalUE += stats.unforcedErrors.home;
      awayRow.totalWinners += stats.winners.away;
      awayRow.totalUE += stats.unforcedErrors.away;

      for (const pt of m.points) {
        const srvTeamId = pt.servingSide === 'HOME' ? m.homeTeamId : m.awayTeamId;
        const cur = serveAccum.get(srvTeamId) || { won: 0, total: 0 };
        cur.total++;
        if (pt.pointWinnerSide === pt.servingSide) cur.won++;
        serveAccum.set(srvTeamId, cur);
      }
    }
  }

  const rows = Array.from(map.values()).map((r) => {
    const srv = serveAccum.get(r.team.id);
    return {
      ...r,
      netDiff: r.totalWinners - r.totalUE,
      avgServeWonPct: srv && srv.total > 0 ? Math.round((srv.won / srv.total) * 100) : 0,
    };
  });

  return rows.sort((a, b) => {
    if (b.leaguePoints !== a.leaguePoints) return b.leaguePoints - a.leaguePoints;
    if (b.matchDiff !== a.matchDiff) return b.matchDiff - a.matchDiff;
    if (b.setDiff !== a.setDiff) return b.setDiff - a.setDiff;
    return a.officialRank - b.officialRank;
  });
}

export interface LeaguePlayerAggregate {
  name: string;
  clubId: string;
  clubName: string;
  courtSideLabel: string;
  matchesPlayed: number;
  mvpCount: number;
  winners: number;
  unforcedErrors: number;
  diff: number;
  signatureShot: ShotType | null;
  signatureShotCount: number;
  mostCommonErrorDir: ErrorDirection | null;
  clutchDiff: number;
}

export function computeLeaguePlayerLeaderboard(
  matches: MatchRecord[],
  teams: ClubTeam[]
): LeaguePlayerAggregate[] {
  const byName = new Map<
    string,
    {
      name: string;
      clubId: string;
      clubName: string;
      courtSideLabel: string;
      matchesPlayed: number;
      mvpCount: number;
      winners: number;
      unforcedErrors: number;
      clutchDiff: number;
      shotMap: Record<string, number>;
      errDirMap: Record<string, number>;
    }
  >();

  for (const m of matches) {
    const pStats = computePlayerMatchStats(m, 'ALL');
    for (const slot of ['HOME_LEFT', 'HOME_RIGHT', 'AWAY_LEFT', 'AWAY_RIGHT'] as CourtSlot[]) {
      const ps = pStats[slot];
      const teamId = ps.side === 'HOME' ? m.homeTeamId : m.awayTeamId;
      const club = teams.find((t) => t.id === teamId);
      const existing = byName.get(ps.name) || {
        name: ps.name,
        clubId: teamId,
        clubName: club ? club.name : ps.side === 'HOME' ? m.homeTeamName : m.awayTeamName,
        courtSideLabel: ps.courtSideLabel,
        matchesPlayed: 0,
        mvpCount: 0,
        winners: 0,
        unforcedErrors: 0,
        clutchDiff: 0,
        shotMap: {},
        errDirMap: {},
      };

      existing.matchesPlayed += 1;
      if (ps.isMvp) existing.mvpCount += 1;
      existing.winners += ps.winners;
      existing.unforcedErrors += ps.unforcedErrors;
      existing.clutchDiff += ps.clutchDiff;

      for (const st of SHOT_TYPES) {
        existing.shotMap[st] = (existing.shotMap[st] || 0) + (ps.winnersByShot[st] || 0);
      }
      for (const ed of ERROR_DIRECTIONS) {
        existing.errDirMap[ed] = (existing.errDirMap[ed] || 0) + (ps.errorsByDirection[ed] || 0);
      }

      byName.set(ps.name, existing);
    }
  }

  return Array.from(byName.values())
    .map((item) => {
      let bestShot: ShotType | null = null;
      let bestShotCount = 0;
      for (const st of SHOT_TYPES) {
        const c = item.shotMap[st] || 0;
        if (c > bestShotCount) {
          bestShotCount = c;
          bestShot = st;
        }
      }

      let worstDir: ErrorDirection | null = null;
      let worstDirCount = 0;
      for (const ed of ERROR_DIRECTIONS) {
        const c = item.errDirMap[ed] || 0;
        if (c > worstDirCount) {
          worstDirCount = c;
          worstDir = ed;
        }
      }

      return {
        name: item.name,
        clubId: item.clubId,
        clubName: item.clubName,
        courtSideLabel: item.courtSideLabel,
        matchesPlayed: item.matchesPlayed,
        mvpCount: item.mvpCount,
        winners: item.winners,
        unforcedErrors: item.unforcedErrors,
        diff: item.winners - item.unforcedErrors,
        signatureShot: bestShot,
        signatureShotCount: bestShotCount,
        mostCommonErrorDir: worstDir,
        clutchDiff: item.clutchDiff,
      };
    })
    .sort((a, b) => b.diff - a.diff || b.winners - a.winners);
}

export interface TeamTacticalDossier {
  team: ClubTeam;
  hasPadlStatsData: boolean;
  matchesCount: number;
  totalPointsPlayed: number;
  winnersPerMatch: number;
  uePerMatch: number;
  avgDiffPerMatch: number;
  servePointsWonPct: number;
  serviceGamesHoldPct: number;
  breakPointConversionPct: number;
  leftSideWinners: number;
  leftSideUE: number;
  rightSideWinners: number;
  rightSideUE: number;
  topWeapons: Array<{ shot: ShotType; count: number }>;
  topErrorLeaks: Array<{ shot: ShotType; count: number }>;
  errorDirections: Record<ErrorDirection, number>;
  set3WinPct: number;
  radarAxes: {
    aerialPower: number;
    netPrecision: number;
    errorDiscipline: number;
    serveDominance: number;
    breakClutch: number;
    staminaSet3: number;
  };
}

export function computeTeamTacticalDossier(
  team: ClubTeam,
  matches: MatchRecord[]
): TeamTacticalDossier {
  const teamMatches = matches.filter(
    (m) => m.homeTeamId === team.id || m.awayTeamId === team.id
  );

  const errDirs: Record<ErrorDirection, number> = ERROR_DIRECTIONS.reduce(
    (a, d) => ({ ...a, [d]: 0 }),
    {} as Record<ErrorDirection, number>
  );

  if (teamMatches.length === 0) {
    return {
      team,
      hasPadlStatsData: false,
      matchesCount: 0,
      totalPointsPlayed: 0,
      winnersPerMatch: 0,
      uePerMatch: 0,
      avgDiffPerMatch: 0,
      servePointsWonPct: 0,
      serviceGamesHoldPct: 0,
      breakPointConversionPct: 0,
      leftSideWinners: 0,
      leftSideUE: 0,
      rightSideWinners: 0,
      rightSideUE: 0,
      topWeapons: [],
      topErrorLeaks: [],
      errorDirections: errDirs,
      set3WinPct: 0,
      radarAxes: {
        aerialPower: 0,
        netPrecision: 0,
        errorDiscipline: 0,
        serveDominance: 0,
        breakClutch: 0,
        staminaSet3: 0,
      },
    };
  }

  let totalPts = 0;
  let totalW = 0;
  let totalUE = 0;
  let srvPtsWon = 0;
  let srvPtsTot = 0;
  let srvGamesWon = 0;
  let srvGamesTot = 0;
  let bpConv = 0;
  let bpChances = 0;

  let leftW = 0;
  let leftUE = 0;
  let rightW = 0;
  let rightUE = 0;
  let set3PtsWon = 0;
  let set3PtsTot = 0;

  const weaponCounts: Record<ShotType, number> = SHOT_TYPES.reduce(
    (a, s) => ({ ...a, [s]: 0 }),
    {} as Record<ShotType, number>
  );
  const leakCounts: Record<ShotType, number> = SHOT_TYPES.reduce(
    (a, s) => ({ ...a, [s]: 0 }),
    {} as Record<ShotType, number>
  );

  for (const m of teamMatches) {
    const side: 'HOME' | 'AWAY' = m.homeTeamId === team.id ? 'HOME' : 'AWAY';
    const comp = computePeriodTeamComparison(m, 'ALL');

    totalPts += m.points.length;
    totalW += side === 'HOME' ? comp.winners.home : comp.winners.away;
    totalUE += side === 'HOME' ? comp.unforcedErrors.home : comp.unforcedErrors.away;

    srvGamesWon += side === 'HOME' ? comp.serviceGamesWon.homeWon : comp.serviceGamesWon.awayWon;
    srvGamesTot += side === 'HOME' ? comp.serviceGamesWon.homeTotal : comp.serviceGamesWon.awayTotal;

    bpConv += side === 'HOME' ? comp.breakPoints.homeConv : comp.breakPoints.awayConv;
    bpChances += side === 'HOME' ? comp.breakPoints.homeChances : comp.breakPoints.awayChances;

    const leftSlot: CourtSlot = side === 'HOME' ? 'HOME_LEFT' : 'AWAY_LEFT';
    const rightSlot: CourtSlot = side === 'HOME' ? 'HOME_RIGHT' : 'AWAY_RIGHT';

    for (const pt of m.points) {
      if (pt.servingSide === side) {
        srvPtsTot++;
        if (pt.pointWinnerSide === side) srvPtsWon++;
      }
      if (pt.setNumber === 3) {
        set3PtsTot++;
        if (pt.pointWinnerSide === side) set3PtsWon++;
      }
      if (pt.actingSide === side) {
        if (pt.outcome === 'WINNER') {
          weaponCounts[pt.shotType]++;
          if (pt.actingSlot === leftSlot) leftW++;
          if (pt.actingSlot === rightSlot) rightW++;
        } else if (pt.outcome === 'UNFORCED_ERROR' || pt.outcome === 'RULE_FAULT') {
          leakCounts[pt.shotType]++;
          if (pt.errorDirection) errDirs[pt.errorDirection] = (errDirs[pt.errorDirection] || 0) + 1;
          if (pt.actingSlot === leftSlot) leftUE++;
          if (pt.actingSlot === rightSlot) rightUE++;
        }
      }
    }
  }

  const mCount = teamMatches.length;
  const servePointsWonPct = srvPtsTot > 0 ? Math.round((srvPtsWon / srvPtsTot) * 100) : 0;
  const serviceGamesHoldPct = srvGamesTot > 0 ? Math.round((srvGamesWon / srvGamesTot) * 100) : 0;
  const breakPointConversionPct = bpChances > 0 ? Math.round((bpConv / bpChances) * 100) : 0;
  const set3WinPct = set3PtsTot > 0 ? Math.round((set3PtsWon / set3PtsTot) * 100) : 0;

  const topWeapons = SHOT_TYPES.map((shot) => ({ shot, count: weaponCounts[shot] }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const topErrorLeaks = SHOT_TYPES.map((shot) => ({ shot, count: leakCounts[shot] }))
    .filter((x) => x.count > 0)
    .sort((a, b) => b.count - a.count)
    .slice(0, 5);

  const overheadWinners =
    weaponCounts['Smash'] +
    weaponCounts['Smash for 3'] +
    weaponCounts['Smash for 4'] +
    weaponCounts['Smash Traída'] +
    weaponCounts['Vibora'] +
    weaponCounts['Bandeja'] +
    weaponCounts['Counter Smash'] +
    weaponCounts['Rulo'] +
    weaponCounts['Gancho'];

  const volleyWinners =
    weaponCounts['Forehand Volley'] +
    weaponCounts['Backhand Volley'] +
    weaponCounts['Block Volley'] +
    weaponCounts['Drop Shot (Dejada)'] +
    weaponCounts['Dormilona'];

  const clamp = (n: number) => Math.max(0, Math.min(100, Math.round(n)));

  return {
    team,
    hasPadlStatsData: true,
    matchesCount: mCount,
    totalPointsPlayed: totalPts,
    winnersPerMatch: Math.round((totalW / mCount) * 10) / 10,
    uePerMatch: Math.round((totalUE / mCount) * 10) / 10,
    avgDiffPerMatch: Math.round(((totalW - totalUE) / mCount) * 10) / 10,
    servePointsWonPct,
    serviceGamesHoldPct,
    breakPointConversionPct,
    leftSideWinners: leftW,
    leftSideUE: leftUE,
    rightSideWinners: rightW,
    rightSideUE: rightUE,
    topWeapons,
    topErrorLeaks,
    errorDirections: errDirs,
    set3WinPct,
    // Strictly actual percentages from recorded rallies — zero arbitrary offsets
    radarAxes: {
      aerialPower: totalW > 0 ? clamp((overheadWinners / totalW) * 100) : 0,
      netPrecision: totalW > 0 ? clamp((volleyWinners / totalW) * 100) : 0,
      errorDiscipline: totalPts > 0 ? clamp((1 - totalUE / totalPts) * 100) : 0,
      serveDominance: clamp(servePointsWonPct),
      breakClutch: clamp(breakPointConversionPct),
      staminaSet3: clamp(set3WinPct),
    },
  };
}
