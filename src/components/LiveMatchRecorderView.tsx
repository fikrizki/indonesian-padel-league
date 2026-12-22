import React, { useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Check,
  ExternalLink,
  FastForward,
  Film,
  Link2,
  Plus,
  RefreshCw,
  RotateCcw,
  Save,
  Tv,
  Upload,
} from 'lucide-react';
import {
  CORE_DIRECTIONAL_ERRORS,
  SERVICE_DOUBLE_FAULT_ERRORS,
  SHOT_GROUPS,
  TECHNICAL_RULE_FAULTS,
  type ClubTeam,
  type CourtCoordinates,
  type CourtSlot,
  type CourtTacticalZone,
  type ErrorDirection,
  type MatchIncidentLog,
  type MatchPointEvent,
  type MatchRecord,
  type PointOutcome,
  type ServeFormation,
  type ServeTarget,
  type ShotType,
  type TeamSide,
  type UpcomingLeagueFixture,
} from '../types/padel';
import { PadelCourtVisualizer } from './PadelCourtVisualizer';
import {
  buildYouTubeEmbedUrl,
  parseClockInputToSeconds,
  parseYouTubeUrl,
} from '../utils/youtubeUtils';
import { useLanguage } from '../i18n/LanguageContext';
import { CourtLinesPattern, TeamMonogram } from './Brand';

interface LiveMatchRecorderViewProps {
  teams: ClubTeam[];
  matches: MatchRecord[];
  prefilledFixture?: UpcomingLeagueFixture | null;
  onSaveOrUpdateMatch: (match: MatchRecord) => void;
  onOpenMatchAnalysis: (matchId: string) => void;
}

const ALL_SLOTS: CourtSlot[] = ['HOME_LEFT', 'HOME_RIGHT', 'AWAY_LEFT', 'AWAY_RIGHT'];

function formatClock(sec: number): string {
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = Math.floor(sec % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export const LiveMatchRecorderView: React.FC<LiveMatchRecorderViewProps> = ({
  teams,
  matches,
  prefilledFixture,
  onSaveOrUpdateMatch,
  onOpenMatchAnalysis,
}) => {
  const { t, formatOutcome, formatErrorReason, formatZone, formatShotGroup } = useLanguage();

  const existingLive = useMemo(() => matches.find((m) => m.status === 'LIVE'), [matches]);

  const [activeMatch, setActiveMatch] = useState<MatchRecord | null>(
    prefilledFixture ? null : existingLive || null
  );

  const initialHomeId = prefilledFixture?.homeTeamId || 'yasika';
  const initialAwayId = prefilledFixture?.awayTeamId || 'aubry';
  const initialDiv = prefilledFixture?.division || 'IPL - Men';
  const initHomeTeam = teams.find((tm) => tm.id === initialHomeId) || teams[0];
  const initAwayTeam = teams.find((tm) => tm.id === initialAwayId) || teams[1];
  const initHomePool =
    initialDiv === 'IPL - Women' ? initHomeTeam.womenRoster : initHomeTeam.menRoster;
  const initAwayPool =
    initialDiv === 'IPL - Women' ? initAwayTeam.womenRoster : initAwayTeam.menRoster;

  const [homeTeamId, setHomeTeamId] = useState(initialHomeId);
  const [awayTeamId, setAwayTeamId] = useState(initialAwayId);
  const [homeLeftName, setHomeLeftName] = useState(
    initHomePool[0] || 'Made Eskar Bholenath Revilla'
  );
  const [homeRightName, setHomeRightName] = useState(initHomePool[1] || 'Irfandi Hendrawan');
  const [awayLeftName, setAwayLeftName] = useState(initAwayPool[0] || 'Miguel Melero Bernal');
  const [awayRightName, setAwayRightName] = useState(initAwayPool[1] || 'Mario Harley Alibasa');
  const [roundLabel, setRoundLabel] = useState(prefilledFixture?.round || 'ROUND 67');
  const [fixtureLabel, setFixtureLabel] = useState(
    prefilledFixture?.tieLabel.split(' · ')[0] || 'TIE 1'
  );
  const [category, setCategory] = useState<MatchRecord['category']>(initialDiv);
  const [venue, setVenue] = useState(prefilledFixture?.venue || 'Bandeja Padel Arena, Jakarta');
  const [scoringRule, setScoringRule] = useState<'GOLDEN_POINT' | 'ADVANTAGE' | 'STAR_POINT'>(
    'GOLDEN_POINT'
  );
  const [maxSetsFormat, setMaxSetsFormat] = useState<3 | 5>(3);
  const [outOfCourtAllowed, setOutOfCourtAllowed] = useState<boolean>(true);
  const [initialFirstServer, setInitialFirstServer] = useState<CourtSlot>('HOME_LEFT');
  const [youtubeSetupUrl, setYoutubeSetupUrl] = useState<string>('');
  const [youtubeStreamOffset, setYoutubeStreamOffset] = useState<string>('00:00:00');
  const [liveYoutubeDraft, setLiveYoutubeDraft] = useState<string>(existingLive?.videoUrl || '');

  const [serveAttempt, setServeAttempt] = useState<1 | 2>(1);
  const [letCount, setLetCount] = useState<number>(0);
  const [serveTarget, setServeTarget] = useState<ServeTarget>('Side Glass');
  const [serveFormation, setServeFormation] = useState<ServeFormation>('Traditional');
  const [gpReceiverChoice, setGpReceiverChoice] = useState<'LEFT_REVES' | 'RIGHT_DRIVE'>(
    'LEFT_REVES'
  );

  const [actingSlot, setActingSlot] = useState<CourtSlot>('HOME_LEFT');
  const [forcedBySlot, setForcedBySlot] = useState<CourtSlot>('AWAY_LEFT');
  const [outcome, setOutcome] = useState<PointOutcome>('WINNER');
  const [activeShotGroupIdx, setActiveShotGroupIdx] = useState<number>(0);
  const [shotType, setShotType] = useState<ShotType>('Smash for 3');
  const [errorDirection, setErrorDirection] = useState<ErrorDirection>('Net');
  const [tacticalZone, setTacticalZone] = useState<CourtTacticalZone>('NET_ZONE');
  const [rallyLength, setRallyLength] = useState<number>(6);
  const [coords, setCoords] = useState<CourtCoordinates>({
    fromX: 30,
    fromY: 36,
    toX: 88,
    toY: 78,
  });

  const [deuceCountInGame, setDeuceCountInGame] = useState<number>(0);
  const [recorderVideoUrl, setRecorderVideoUrl] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);

  const [rawGamePts, setRawGamePts] = useState<{ home: number; away: number }>({
    home: 0,
    away: 0,
  });

  const homeClubObj = useMemo(
    () => teams.find((tm) => tm.id === homeTeamId) || teams[0],
    [teams, homeTeamId]
  );
  const awayClubObj = useMemo(
    () => teams.find((tm) => tm.id === awayTeamId) || teams[1],
    [teams, awayTeamId]
  );
  const isWomenCategory = category === 'IPL - Women' || category === "Women's Open";
  const homeRosterOptions = isWomenCategory ? homeClubObj.womenRoster : homeClubObj.menRoster;
  const awayRosterOptions = isWomenCategory ? awayClubObj.womenRoster : awayClubObj.menRoster;

  const syncTeamDefaults = (
    nextHomeId: string,
    nextAwayId: string,
    nextCat: MatchRecord['category']
  ) => {
    const hc = teams.find((tm) => tm.id === nextHomeId) || teams[0];
    const ac = teams.find((tm) => tm.id === nextAwayId) || teams[1];
    const women = nextCat === 'IPL - Women' || nextCat === "Women's Open";
    const hp = women ? hc.womenRoster : hc.menRoster;
    const ap = women ? ac.womenRoster : ac.menRoster;
    if (hp[0]) setHomeLeftName(hp[0]);
    if (hp[1]) setHomeRightName(hp[1]);
    if (ap[0]) setAwayLeftName(ap[0]);
    if (ap[1]) setAwayRightName(ap[1]);
  };

  const completedGamesTotal = useMemo(() => {
    if (!activeMatch) return 0;
    return activeMatch.sets.reduce((acc, s) => acc + s.homeGames + s.awayGames, 0);
  }, [activeMatch]);

  const currentSetObj = activeMatch ? activeMatch.sets[activeMatch.sets.length - 1] : null;
  const isCurrentGameTieBreak = Boolean(
    currentSetObj && currentSetObj.homeGames === 6 && currentSetObj.awayGames === 6
  );

  const currentServeTurnIndex = useMemo(() => {
    if (!activeMatch) return 0;
    if (!isCurrentGameTieBreak) {
      return completedGamesTotal % 4;
    }
    const tbPts = rawGamePts.home + rawGamePts.away;
    const baseIdx = completedGamesTotal % 4;
    if (tbPts === 0) return baseIdx;
    const offset = Math.floor((tbPts + 1) / 2);
    return (baseIdx + offset) % 4;
  }, [activeMatch, completedGamesTotal, isCurrentGameTieBreak, rawGamePts]);

  const serviceOrder = useMemo<Array<CourtSlot | null>>(() => {
    if (!activeMatch) return [initialFirstServer, null, null, null];
    return activeMatch.serviceOrder || [activeMatch.currentServerSlot, null, null, null];
  }, [activeMatch, initialFirstServer]);

  const awaitingManualServerChoice =
    Boolean(activeMatch) &&
    completedGamesTotal < 4 &&
    serviceOrder[currentServeTurnIndex] === null;

  const suggestedSlotsForTurn = (turnIdx: number, order: Array<CourtSlot | null>): CourtSlot[] => {
    const s1 = order[0];
    const s2 = order[1];
    if (turnIdx === 0 || !s1) return ALL_SLOTS;
    const s1IsHome = s1.startsWith('HOME');
    if (turnIdx === 1) {
      return s1IsHome ? ['AWAY_LEFT', 'AWAY_RIGHT'] : ['HOME_LEFT', 'HOME_RIGHT'];
    }
    if (turnIdx === 2) {
      const partner: CourtSlot =
        s1 === 'HOME_LEFT'
          ? 'HOME_RIGHT'
          : s1 === 'HOME_RIGHT'
            ? 'HOME_LEFT'
            : s1 === 'AWAY_LEFT'
              ? 'AWAY_RIGHT'
              : 'AWAY_LEFT';
      return [partner];
    }
    if (turnIdx === 3 && s2) {
      const partner: CourtSlot =
        s2 === 'HOME_LEFT'
          ? 'HOME_RIGHT'
          : s2 === 'HOME_RIGHT'
            ? 'HOME_LEFT'
            : s2 === 'AWAY_LEFT'
              ? 'AWAY_RIGHT'
              : 'AWAY_LEFT';
      return [partner];
    }
    return ALL_SLOTS.filter((sl) => !order.includes(sl));
  };

  const handleAssignServiceOrderSlot = (turnIdx: number, chosenSlot: CourtSlot) => {
    if (!activeMatch) return;
    const nextOrder = [...serviceOrder];
    nextOrder[turnIdx] = chosenSlot;

    const activeServer = nextOrder[currentServeTurnIndex] || chosenSlot;
    const updated: MatchRecord = {
      ...activeMatch,
      serviceOrder: nextOrder,
      currentServerSlot: activeServer,
    };
    setActiveMatch(updated);
    onSaveOrUpdateMatch(updated);
  };

  const handleResetServiceOrderManual = () => {
    if (!activeMatch) return;
    const resetOrder: Array<CourtSlot | null> = [null, null, null, null];
    const updated: MatchRecord = {
      ...activeMatch,
      serviceOrder: resetOrder,
    };
    setActiveMatch(updated);
    onSaveOrUpdateMatch(updated);
  };

  const handleStartNewMatch = () => {
    const hTeam = teams.find((tm) => tm.id === homeTeamId) || teams[0];
    const aTeam = teams.find((tm) => tm.id === awayTeamId) || teams[1];
    const newId = `ipl-live-${Date.now()}`;

    const initialOrder: Array<CourtSlot | null> = [initialFirstServer, null, null, null];

    const freshMatch: MatchRecord = {
      id: newId,
      competition: 'INDONESIAN PADEL LEAGUE 2026',
      round: roundLabel,
      fixture: fixtureLabel,
      matchLabel: 'MATCH 1',
      category,
      venue,
      city: hTeam.city,
      session: 'Live Scorer Session',
      date: '2026-12-21',
      officialScorer: 'IPL Match Scorer',
      status: 'LIVE',
      scoringRule,
      outOfCourtAllowed,
      serviceOrder: initialOrder,
      homeTeamId: hTeam.id,
      awayTeamId: aTeam.id,
      homeTeamName: hTeam.name,
      awayTeamName: aTeam.name,
      players: {
        HOME_LEFT: {
          id: `${newId}-hl`,
          name: homeLeftName,
          shortName: homeLeftName.split(' ').slice(0, 2).join(' '),
          slot: 'HOME_LEFT',
          side: 'HOME',
          courtSideLabel: 'HOME LEFT',
          tacticalRole: 'Revés (Left)',
          color: '#EA580C',
        },
        HOME_RIGHT: {
          id: `${newId}-hr`,
          name: homeRightName,
          shortName: homeRightName.split(' ').slice(0, 2).join(' '),
          slot: 'HOME_RIGHT',
          side: 'HOME',
          courtSideLabel: 'HOME RIGHT',
          tacticalRole: 'Drive (Right)',
          color: '#7C3AED',
        },
        AWAY_LEFT: {
          id: `${newId}-al`,
          name: awayLeftName,
          shortName: awayLeftName.split(' ').slice(0, 2).join(' '),
          slot: 'AWAY_LEFT',
          side: 'AWAY',
          courtSideLabel: 'AWAY LEFT',
          tacticalRole: 'Revés (Left)',
          color: '#2563EB',
        },
        AWAY_RIGHT: {
          id: `${newId}-ar`,
          name: awayRightName,
          shortName: awayRightName.split(' ').slice(0, 2).join(' '),
          slot: 'AWAY_RIGHT',
          side: 'AWAY',
          courtSideLabel: 'AWAY RIGHT',
          tacticalRole: 'Drive (Right)',
          color: '#059669',
        },
      },
      sets: [{ setNumber: 1, homeGames: 0, awayGames: 0 }],
      currentPointScore: { home: '0', away: '0' },
      currentServerSlot: initialFirstServer,
      videoUrl: youtubeSetupUrl.trim() || undefined,
      incidents: [],
      points: [],
    };

    setLiveYoutubeDraft(youtubeSetupUrl.trim());
    setRawGamePts({ home: 0, away: 0 });
    setDeuceCountInGame(0);
    setActiveMatch(freshMatch);
    onSaveOrUpdateMatch(freshMatch);
  };

  const formatPadelGameScore = (
    hp: number,
    ap: number,
    rule: 'GOLDEN_POINT' | 'ADVANTAGE' | 'STAR_POINT',
    isTB: boolean,
    deuceReachedCount: number
  ): { home: string; away: string } => {
    if (isTB) {
      return { home: String(hp), away: String(ap) };
    }
    const map = ['0', '15', '30', '40'];
    if (hp <= 3 && ap <= 3) {
      return { home: map[hp], away: map[ap] };
    }
    if (rule === 'GOLDEN_POINT') {
      return { home: '40', away: '40' };
    }
    if (rule === 'STAR_POINT' && deuceReachedCount >= 3 && hp === ap) {
      return { home: '40*', away: '40*' };
    }
    if (hp === ap) return { home: '40', away: '40' };
    return hp > ap ? { home: 'AD', away: '40' } : { home: '40', away: 'AD' };
  };

  const currentServeBoxSide: 'RIGHT_DEUCE' | 'LEFT_AD' =
    (rawGamePts.home + rawGamePts.away) % 2 === 0 ? 'RIGHT_DEUCE' : 'LEFT_AD';

  const changeOfEndsAlert = useMemo(() => {
    if (!activeMatch || !currentSetObj) return null;
    if (isCurrentGameTieBreak) {
      const tbSum = rawGamePts.home + rawGamePts.away;
      if (tbSum > 0 && tbSum % 6 === 0) {
        return t(
          'Aturan FIP (6 poin Tie-Break): Pemain bertukar sisi lapangan (maks. 20 detik tanpa jeda duduk).',
          'FIP Rule (6 Tie-Break points): Players change ends (max 20 seconds, no seated rest).'
        );
      }
      return null;
    }
    const gamesInSet = currentSetObj.homeGames + currentSetObj.awayGames;
    if (rawGamePts.home === 0 && rawGamePts.away === 0 && gamesInSet > 0 && gamesInSet % 2 === 1) {
      return t(
        `Akhir game ganjil (${currentSetObj.homeGames}–${currentSetObj.awayGames}): Pergantian sisi lapangan & waktu coaching 90 detik.`,
        `Odd game total (${currentSetObj.homeGames}–${currentSetObj.awayGames}): Change of ends & 90-second coaching break.`
      );
    }
    return null;
  }, [activeMatch, currentSetObj, isCurrentGameTieBreak, rawGamePts, t]);

  const appendPointToMatch = (
    m: MatchRecord,
    curRaw: { home: number; away: number },
    curDeuces: number,
    params: {
      slot: CourtSlot;
      forcedBy?: CourtSlot;
      out: PointOutcome;
      shot: ShotType;
      errDir?: ErrorDirection;
      zone: CourtTacticalZone;
      rally: number;
      ptCoords: CourtCoordinates;
      srvAttempt: 1 | 2;
      lets: number;
      srvTarget: ServeTarget;
      srvFormation: ServeFormation;
      gpChoice?: 'LEFT_REVES' | 'RIGHT_DRIVE';
    }
  ) => {
    const actingSide: TeamSide = params.slot.startsWith('HOME') ? 'HOME' : 'AWAY';
    const pointWinnerSide: TeamSide =
      params.out === 'WINNER'
        ? actingSide
        : actingSide === 'HOME'
          ? 'AWAY'
          : 'HOME';

    const currentSet = m.sets[m.sets.length - 1];
    const setNumber = currentSet.setNumber;
    const isTB = currentSet.homeGames === 6 && currentSet.awayGames === 6;
    const gameNumber = currentSet.homeGames + currentSet.awayGames + 1;

    const order = m.serviceOrder || [m.currentServerSlot, null, null, null];
    const totalGamesDone = m.sets.reduce((acc, s) => acc + s.homeGames + s.awayGames, 0);
    let activeTurnIdx = totalGamesDone % 4;
    if (isTB) {
      const tbPts = curRaw.home + curRaw.away;
      const offset = tbPts === 0 ? 0 : Math.floor((tbPts + 1) / 2);
      activeTurnIdx = (totalGamesDone + offset) % 4;
    }

    const resolvedServer: CourtSlot = order[activeTurnIdx] || m.currentServerSlot;
    const servingSide: TeamSide = resolvedServer.startsWith('HOME') ? 'HOME' : 'AWAY';
    const receiverSide: TeamSide = servingSide === 'HOME' ? 'AWAY' : 'HOME';

    const isSuddenDeathDeuce =
      !isTB &&
      curRaw.home >= 3 &&
      curRaw.away >= 3 &&
      curRaw.home === curRaw.away &&
      (m.scoringRule === 'GOLDEN_POINT' ||
        (m.scoringRule === 'STAR_POINT' && curDeuces >= 3));

    const isBreakPoint =
      !isTB &&
      (receiverSide === 'HOME'
        ? isSuddenDeathDeuce
          ? true
          : curRaw.home >= 3 && curRaw.home > curRaw.away
        : isSuddenDeathDeuce
          ? true
          : curRaw.away >= 3 && curRaw.away > curRaw.home);

    const nextHp = curRaw.home + (pointWinnerSide === 'HOME' ? 1 : 0);
    const nextAp = curRaw.away + (pointWinnerSide === 'AWAY' ? 1 : 0);

    let homeWonGame = false;
    let awayWonGame = false;
    let nextDeuces = curDeuces;

    if (isTB) {
      homeWonGame = nextHp >= 7 && nextHp - nextAp >= 2;
      awayWonGame = nextAp >= 7 && nextAp - nextHp >= 2;
    } else {
      if (nextHp >= 3 && nextAp >= 3 && nextHp === nextAp) {
        nextDeuces += 1;
      }
      const margin = isSuddenDeathDeuce || m.scoringRule === 'GOLDEN_POINT' ? 1 : 2;
      homeWonGame = nextHp >= 4 && nextHp - nextAp >= margin;
      awayWonGame = nextAp >= 4 && nextAp - nextHp >= margin;
    }

    const isGameWinningPoint = homeWonGame || awayWonGame;
    const parsedYtOffset =
      parseYouTubeUrl(m.videoUrl)?.startSeconds || parseClockInputToSeconds(youtubeStreamOffset);
    const prevSec =
      m.points.length > 0
        ? m.points[m.points.length - 1].videoSeconds
        : parsedYtOffset > 0
          ? parsedYtOffset
          : 30;
    const videoSeconds =
      videoRef.current && recorderVideoUrl && videoRef.current.currentTime > 0
        ? Math.floor(videoRef.current.currentTime)
        : prevSec + 36;

    const scoreBefore = formatPadelGameScore(
      curRaw.home,
      curRaw.away,
      m.scoringRule,
      isTB,
      curDeuces
    );
    const nextIndex = m.points.length + 1;
    const boxSide: 'RIGHT_DEUCE' | 'LEFT_AD' =
      (curRaw.home + curRaw.away) % 2 === 0 ? 'RIGHT_DEUCE' : 'LEFT_AD';

    const newEvent: MatchPointEvent = {
      id: `${m.id}-pt-${nextIndex}`,
      pointIndex: nextIndex,
      displayNumber: nextIndex + 2,
      timestamp: formatClock(videoSeconds),
      videoSeconds,
      setNumber,
      gameNumber,
      isTieBreak: isTB,
      homeGamesBefore: currentSet.homeGames,
      awayGamesBefore: currentSet.awayGames,
      homePointScoreBefore: scoreBefore.home,
      awayPointScoreBefore: scoreBefore.away,
      serverSlot: resolvedServer,
      servingSide,
      serveBoxSide: boxSide,
      serveAttempt: params.srvAttempt,
      letCount: params.lets,
      serveTarget: params.srvTarget,
      serveFormation: params.srvFormation,
      goldenPointReceiverChoice: isSuddenDeathDeuce ? params.gpChoice : undefined,
      isBreakPoint,
      isGameWinningPoint,
      isGoldenPoint: isSuddenDeathDeuce,
      actingSlot: params.slot,
      actingSide,
      forcedBySlot: params.out === 'FORCED_ERROR' ? params.forcedBy : undefined,
      outcome: params.out,
      pointWinnerSide,
      shotType: params.shot,
      errorDirection: params.out !== 'WINNER' ? params.errDir || 'Net' : undefined,
      tacticalZone: params.zone,
      rallyLength: params.rally,
      coords: params.ptCoords,
    };

    const updatedSets = m.sets.map((s) => ({ ...s }));
    let nextRaw = { home: nextHp, away: nextAp };
    let nextStatus = m.status;
    let nextServer = resolvedServer;

    if (isTB && !isGameWinningPoint) {
      const nextTbSum = nextHp + nextAp;
      const nextOffset = nextTbSum === 0 ? 0 : Math.floor((nextTbSum + 1) / 2);
      const nextTbSlot = order[(totalGamesDone + nextOffset) % 4];
      if (nextTbSlot) nextServer = nextTbSlot;
    }

    if (isGameWinningPoint) {
      const lastSet = updatedSets[updatedSets.length - 1];
      if (isTB) {
        lastSet.tieBreakScore = { home: nextHp, away: nextAp };
      }
      if (homeWonGame) lastSet.homeGames += 1;
      else lastSet.awayGames += 1;

      nextRaw = { home: 0, away: 0 };
      nextDeuces = 0;

      const newTotalGames = updatedSets.reduce((acc, s) => acc + s.homeGames + s.awayGames, 0);
      const nextTurn = newTotalGames % 4;
      if (order[nextTurn]) {
        nextServer = order[nextTurn]!;
      } else {
        const suggestions = suggestedSlotsForTurn(nextTurn, order);
        nextServer = suggestions[0] || 'AWAY_LEFT';
      }

      const hG = lastSet.homeGames;
      const aG = lastSet.awayGames;
      const setDone =
        ((hG >= 6 || aG >= 6) && Math.abs(hG - aG) >= 2) || hG === 7 || aG === 7;

      if (setDone) {
        let hSetsWon = 0;
        let aSetsWon = 0;
        const setsNeededToWin = maxSetsFormat === 5 ? 3 : 2;
        for (const s of updatedSets) {
          if (s.homeGames > s.awayGames) hSetsWon++;
          else if (s.awayGames > s.homeGames) aSetsWon++;
        }
        if (
          hSetsWon >= setsNeededToWin ||
          aSetsWon >= setsNeededToWin ||
          updatedSets.length >= maxSetsFormat
        ) {
          nextStatus = 'FINISHED';
        } else {
          updatedSets.push({
            setNumber: Math.min(3, updatedSets.length + 1) as 1 | 2 | 3,
            homeGames: 0,
            awayGames: 0,
          });
          if (updatedSets.length === 5 && order[0]) {
            nextServer = order[0];
          }
        }
      }
    }

    const nextIsTB =
      updatedSets[updatedSets.length - 1].homeGames === 6 &&
      updatedSets[updatedSets.length - 1].awayGames === 6;

    const updatedMatch: MatchRecord = {
      ...m,
      status: nextStatus,
      sets: updatedSets,
      currentPointScore: formatPadelGameScore(
        nextRaw.home,
        nextRaw.away,
        m.scoringRule,
        nextIsTB,
        nextDeuces
      ),
      currentServerSlot: nextServer,
      points: [...m.points, newEvent],
    };

    return { updatedMatch, nextRaw, nextDeuces };
  };

  const handleRecordPoint = () => {
    if (!activeMatch) return;
    let matchToUse = activeMatch;
    if (completedGamesTotal < 4 && serviceOrder[currentServeTurnIndex] === null) {
      const nextOrder = [...serviceOrder];
      nextOrder[currentServeTurnIndex] = activeMatch.currentServerSlot;
      matchToUse = { ...activeMatch, serviceOrder: nextOrder };
    }

    const { updatedMatch, nextRaw, nextDeuces } = appendPointToMatch(
      matchToUse,
      rawGamePts,
      deuceCountInGame,
      {
        slot: actingSlot,
        forcedBy: forcedBySlot,
        out: outcome,
        shot: shotType,
        errDir: errorDirection,
        zone: tacticalZone,
        rally: rallyLength,
        ptCoords: coords,
        srvAttempt: serveAttempt,
        lets: letCount,
        srvTarget: serveTarget,
        srvFormation: serveFormation,
        gpChoice: gpReceiverChoice,
      }
    );

    setActiveMatch(updatedMatch);
    setRawGamePts(nextRaw);
    setDeuceCountInGame(nextDeuces);
    setServeAttempt(1);
    setLetCount(0);
    onSaveOrUpdateMatch(updatedMatch);
  };

  const handleQuickDoubleFault = (dfReason: ErrorDirection = 'Double Fault: Net') => {
    if (!activeMatch) return;
    const server = activeMatch.currentServerSlot;
    let matchToUse = activeMatch;
    if (completedGamesTotal < 4 && serviceOrder[currentServeTurnIndex] === null) {
      const nextOrder = [...serviceOrder];
      nextOrder[currentServeTurnIndex] = server;
      matchToUse = { ...activeMatch, serviceOrder: nextOrder };
    }

    const isHome = server.startsWith('HOME');
    const { updatedMatch, nextRaw, nextDeuces } = appendPointToMatch(
      matchToUse,
      rawGamePts,
      deuceCountInGame,
      {
        slot: server,
        out: 'RULE_FAULT',
        shot: 'Serve Fault / Technical',
        errDir: dfReason,
        zone: 'BACK_DEFENSE',
        rally: 1,
        ptCoords: {
          fromX: server.endsWith('LEFT') ? 30 : 70,
          fromY: isHome ? 12 : 88,
          toX: 50,
          toY: 50,
        },
        srvAttempt: 2,
        lets: letCount,
        srvTarget: serveTarget,
        srvFormation: serveFormation,
      }
    );

    setActiveMatch(updatedMatch);
    setRawGamePts(nextRaw);
    setDeuceCountInGame(nextDeuces);
    setServeAttempt(1);
    setLetCount(0);
    onSaveOrUpdateMatch(updatedMatch);
  };

  const handleQuickAce = () => {
    if (!activeMatch) return;
    const server = activeMatch.currentServerSlot;
    let matchToUse = activeMatch;
    if (completedGamesTotal < 4 && serviceOrder[currentServeTurnIndex] === null) {
      const nextOrder = [...serviceOrder];
      nextOrder[currentServeTurnIndex] = server;
      matchToUse = { ...activeMatch, serviceOrder: nextOrder };
    }

    const isHome = server.startsWith('HOME');
    const { updatedMatch, nextRaw, nextDeuces } = appendPointToMatch(
      matchToUse,
      rawGamePts,
      deuceCountInGame,
      {
        slot: server,
        out: 'WINNER',
        shot: 'Ace (Saque Directo)',
        zone: 'BACK_DEFENSE',
        rally: 1,
        ptCoords: {
          fromX: server.endsWith('LEFT') ? 30 : 70,
          fromY: isHome ? 12 : 88,
          toX: currentServeBoxSide === 'RIGHT_DEUCE' ? 18 : 82,
          toY: isHome ? 76 : 24,
        },
        srvAttempt: serveAttempt,
        lets: letCount,
        srvTarget: serveTarget,
        srvFormation: serveFormation,
      }
    );

    setActiveMatch(updatedMatch);
    setRawGamePts(nextRaw);
    setDeuceCountInGame(nextDeuces);
    setServeAttempt(1);
    setLetCount(0);
    onSaveOrUpdateMatch(updatedMatch);
  };

  const handleLogFipIncident = (
    type: MatchIncidentLog['type'],
    teamSide: TeamSide,
    description: string
  ) => {
    if (!activeMatch || !currentSetObj) return;
    const entry: MatchIncidentLog = {
      id: `inc-${Date.now()}`,
      timestamp: formatClock(
        activeMatch.points.length > 0
          ? activeMatch.points[activeMatch.points.length - 1].videoSeconds + 5
          : 15
      ),
      setNumber: currentSetObj.setNumber,
      gameNumber: currentSetObj.homeGames + currentSetObj.awayGames + 1,
      type,
      teamSide,
      description,
    };
    const updated: MatchRecord = {
      ...activeMatch,
      incidents: [entry, ...(activeMatch.incidents || [])],
    };
    setActiveMatch(updated);
    onSaveOrUpdateMatch(updated);
  };

  const handleQuickSimulateGame = () => {
    if (!activeMatch) return;
    let curM = activeMatch;
    if (completedGamesTotal < 4 && serviceOrder[currentServeTurnIndex] === null) {
      const nextOrder = [...serviceOrder];
      const suggested =
        suggestedSlotsForTurn(currentServeTurnIndex, nextOrder)[0] || curM.currentServerSlot;
      nextOrder[currentServeTurnIndex] = suggested;
      curM = { ...curM, serviceOrder: nextOrder, currentServerSlot: suggested };
    }

    let curRaw = { ...rawGamePts };
    let curDeuces = deuceCountInGame;
    const sampleWinners: ShotType[] = [
      'Smash for 3',
      'Vibora',
      'Forehand Volley',
      'Bajada',
      'Bandeja',
      'Dormilona',
    ];
    const sampleErrors: ShotType[] = [
      'Service Return',
      'Chikita',
      'Backhand Volley',
      'Lob',
      'Bajada',
    ];

    for (let i = 0; i < 16; i++) {
      const sl = ALL_SLOTS[Math.floor(Math.random() * ALL_SLOTS.length)];
      const roll = Math.random();
      const out: PointOutcome =
        roll < 0.48 ? 'WINNER' : roll < 0.62 ? 'FORCED_ERROR' : 'UNFORCED_ERROR';
      const sh =
        out === 'WINNER'
          ? sampleWinners[Math.floor(Math.random() * sampleWinners.length)]
          : sampleErrors[Math.floor(Math.random() * sampleErrors.length)];
      const ed =
        CORE_DIRECTIONAL_ERRORS[Math.floor(Math.random() * CORE_DIRECTIONAL_ERRORS.length)];
      const isHome = sl.startsWith('HOME');
      const oppSlot: CourtSlot = isHome ? 'AWAY_LEFT' : 'HOME_LEFT';

      const res = appendPointToMatch(curM, curRaw, curDeuces, {
        slot: sl,
        forcedBy: oppSlot,
        out,
        shot: sh,
        errDir: ed,
        zone: out === 'WINNER' ? 'NET_ZONE' : 'TRANSITION_ZONE',
        rally: 3 + Math.floor(Math.random() * 10),
        ptCoords: {
          fromX: 20 + Math.round(Math.random() * 60),
          fromY: isHome ? 30 : 70,
          toX: 15 + Math.round(Math.random() * 70),
          toY: out === 'WINNER' ? (isHome ? 78 : 22) : 50,
        },
        srvAttempt: Math.random() < 0.74 ? 1 : 2,
        lets: 0,
        srvTarget: 'Side Glass',
        srvFormation: 'Traditional',
      });
      curM = res.updatedMatch;
      curRaw = res.nextRaw;
      curDeuces = res.nextDeuces;
      if (curRaw.home === 0 && curRaw.away === 0) break;
    }

    setActiveMatch(curM);
    setRawGamePts(curRaw);
    setDeuceCountInGame(curDeuces);
    onSaveOrUpdateMatch(curM);
  };

  const handleUndoLastPoint = () => {
    if (!activeMatch || activeMatch.points.length === 0) return;
    const prevPoints = activeMatch.points.slice(0, -1);
    const lastRemoved = activeMatch.points[activeMatch.points.length - 1];

    const restoredSets: MatchRecord['sets'] = [{ setNumber: 1, homeGames: 0, awayGames: 0 }];
    for (const pt of prevPoints) {
      while (restoredSets.length < pt.setNumber) {
        restoredSets.push({
          setNumber: (restoredSets.length + 1) as 1 | 2 | 3,
          homeGames: 0,
          awayGames: 0,
        });
      }
      if (pt.isGameWinningPoint) {
        const s = restoredSets[pt.setNumber - 1];
        if (pt.pointWinnerSide === 'HOME') s.homeGames++;
        else s.awayGames++;
      }
    }

    let gHome = 0;
    let gAway = 0;
    for (let i = prevPoints.length - 1; i >= 0; i--) {
      if (prevPoints[i].isGameWinningPoint) break;
      if (prevPoints[i].pointWinnerSide === 'HOME') gHome++;
      else gAway++;
    }

    const lastSet = restoredSets[restoredSets.length - 1];
    const isTB = lastSet.homeGames === 6 && lastSet.awayGames === 6;

    const updated: MatchRecord = {
      ...activeMatch,
      status: 'LIVE',
      sets: restoredSets,
      currentServerSlot: lastRemoved.serverSlot,
      currentPointScore: formatPadelGameScore(gHome, gAway, activeMatch.scoringRule, isTB, 0),
      points: prevPoints,
    };

    setRawGamePts({ home: gHome, away: gAway });
    setActiveMatch(updated);
    onSaveOrUpdateMatch(updated);
  };

  const handleFinishMatchAndStudy = () => {
    if (!activeMatch) return;
    const finalized: MatchRecord = {
      ...activeMatch,
      status: 'FINISHED',
      currentPointScore: { home: '0', away: '0' },
    };
    setActiveMatch(finalized);
    onSaveOrUpdateMatch(finalized);
    onOpenMatchAnalysis(finalized.id);
  };

  const isCurrentGoldenPoint =
    Boolean(activeMatch) &&
    !isCurrentGameTieBreak &&
    rawGamePts.home >= 3 &&
    rawGamePts.away >= 3 &&
    rawGamePts.home === rawGamePts.away &&
    (activeMatch?.scoringRule === 'GOLDEN_POINT' ||
      (activeMatch?.scoringRule === 'STAR_POINT' && deuceCountInGame >= 3));

  return (
    <div className="space-y-7">
      {!activeMatch ? (
        /* HUMANIZED MATCH SETUP CARD */
        <section className="card-human rounded-3xl overflow-hidden p-6 sm:p-9 space-y-7">
          <div className="hero-stadium -mx-6 -mt-6 sm:-mx-9 sm:-mt-9 px-6 sm:px-9 py-7 sm:py-8">
            <CourtLinesPattern className="pointer-events-none absolute -right-16 -top-10 w-[560px] text-white/[0.08]" />
            <div className="relative flex flex-col lg:flex-row lg:items-end justify-between gap-6">
              <div className="max-w-2xl space-y-3">
                <div className="eyebrow text-[#ECC27A]">
                  {t('Lembar pencatatan pertandingan baru', 'New match recording sheet')}
                </div>
                <h1 className="font-serif-display text-3xl sm:text-[40px] font-semibold leading-[1.08] text-[#F6F3E9]">
                  {t('Siapkan pasangan pemain ', 'Set up player pairs ')}
                  <span className="italic text-[#ECC27A]">
                    {t('dan aturan pertandingan', 'and match rules')}
                  </span>
                </h1>
                <p className="text-sm text-[#DCE4DA]/75 leading-relaxed">
                  {t(
                    'Pilih kedua klub, tentukan siapa yang melakukan servis pertama (Serve 1), dan tempelkan link siaran YouTube bila pertandingan ini ditayangkan secara live.',
                    'Choose both clubs, pick who serves first (Serve 1), and optionally paste the YouTube Live link if the match is being streamed.'
                  )}
                </p>
              </div>

              <div className="flex flex-wrap items-center gap-2 shrink-0">
                {[
                  t('01 Klub dan pemain', '01 Clubs and players'),
                  t('02 Aturan dan siaran', '02 Rules and stream'),
                  t('03 Mulai mencatat', '03 Start logging'),
                ].map((step, idx) => (
                  <span
                    key={step}
                    className={`eyebrow px-3 py-1.5 rounded-full border text-[10px] ${
                      idx === 0
                        ? 'bg-[#ECC27A] text-[#17211B] border-[#ECC27A]'
                        : 'border-white/15 text-white/60 bg-white/[0.05]'
                    }`}
                  >
                    {step}
                  </span>
                ))}
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Home Pair */}
            <div className="bg-[#FAF8F4] border border-[#EAE4D9] rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <TeamMonogram team={homeClubObj} size="sm" />
                  <div>
                    <div className="eyebrow text-[10px] text-[#B84A32]">
                      {t('Pasangan tuan rumah (Home)', 'Home pair')}
                    </div>
                    <div className="text-xs font-semibold text-[#17211B]">{homeClubObj.name}</div>
                  </div>
                </div>
                <span className="eyebrow text-[10px] text-[#8A928C]">HOME</span>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#525A54] mb-1">
                  {t('Klub', 'Club')}
                </label>
                <select
                  value={homeTeamId}
                  onChange={(e) => {
                    setHomeTeamId(e.target.value);
                    syncTeamDefaults(e.target.value, awayTeamId, category);
                  }}
                  className="w-full bg-white border border-[#DCD5C7] rounded-xl px-3.5 py-2.5 text-sm font-semibold"
                >
                  {teams.map((tm) => (
                    <option key={tm.id} value={tm.id}>
                      {tm.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#525A54] mb-1">
                    {t('Pemain sisi kiri (Revés)', 'Left player (Revés)')}
                  </label>
                  <select
                    value={homeLeftName}
                    onChange={(e) => setHomeLeftName(e.target.value)}
                    className="w-full bg-white border border-[#DCD5C7] rounded-xl px-3 py-2 text-xs font-medium"
                  >
                    {homeRosterOptions.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#525A54] mb-1">
                    {t('Pemain sisi kanan (Drive)', 'Right player (Drive)')}
                  </label>
                  <select
                    value={homeRightName}
                    onChange={(e) => setHomeRightName(e.target.value)}
                    className="w-full bg-white border border-[#DCD5C7] rounded-xl px-3 py-2 text-xs font-medium"
                  >
                    {homeRosterOptions.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>

            {/* Away Pair */}
            <div className="bg-[#FAF8F4] border border-[#EAE4D9] rounded-2xl p-5 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <TeamMonogram team={awayClubObj} size="sm" />
                  <div>
                    <div className="eyebrow text-[10px] text-[#216E4E]">
                      {t('Pasangan tamu (Away)', 'Away pair')}
                    </div>
                    <div className="text-xs font-semibold text-[#17211B]">{awayClubObj.name}</div>
                  </div>
                </div>
                <span className="eyebrow text-[10px] text-[#8A928C]">AWAY</span>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#525A54] mb-1">
                  {t('Klub', 'Club')}
                </label>
                <select
                  value={awayTeamId}
                  onChange={(e) => {
                    setAwayTeamId(e.target.value);
                    syncTeamDefaults(homeTeamId, e.target.value, category);
                  }}
                  className="w-full bg-white border border-[#DCD5C7] rounded-xl px-3.5 py-2.5 text-sm font-semibold"
                >
                  {teams.map((tm) => (
                    <option key={tm.id} value={tm.id}>
                      {tm.name}
                    </option>
                  ))}
                </select>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#525A54] mb-1">
                    {t('Pemain sisi kiri (Revés)', 'Left player (Revés)')}
                  </label>
                  <select
                    value={awayLeftName}
                    onChange={(e) => setAwayLeftName(e.target.value)}
                    className="w-full bg-white border border-[#DCD5C7] rounded-xl px-3 py-2 text-xs font-medium"
                  >
                    {awayRosterOptions.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#525A54] mb-1">
                    {t('Pemain sisi kanan (Drive)', 'Right player (Drive)')}
                  </label>
                  <select
                    value={awayRightName}
                    onChange={(e) => setAwayRightName(e.target.value)}
                    className="w-full bg-white border border-[#DCD5C7] rounded-xl px-3 py-2 text-xs font-medium"
                  >
                    {awayRosterOptions.map((p) => (
                      <option key={p} value={p}>
                        {p}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            </div>
          </div>

          {/* Rules & Optional YouTube Live Stream */}
          <div className="surface-warm rounded-2xl p-5 sm:p-6 space-y-5">
            <div className="text-xs font-semibold text-[#1E2420]">
              {t(
                'Aturan FIP, pemilihan Serve 1 & siaran YouTube',
                'FIP rules, first server & YouTube broadcast'
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3.5 text-xs">
              <div>
                <label className="block font-medium text-[#525A54] mb-1">
                  {t('Pemegang Serve 1 (manual)', 'First server (Serve 1)')}
                </label>
                <select
                  value={initialFirstServer}
                  onChange={(e) => setInitialFirstServer(e.target.value as CourtSlot)}
                  className="w-full bg-white border border-[#214232] rounded-xl px-3 py-2 font-semibold text-[#1E2420]"
                >
                  <option value="HOME_LEFT">Home Left: {homeLeftName}</option>
                  <option value="HOME_RIGHT">Home Right: {homeRightName}</option>
                  <option value="AWAY_LEFT">Away Left: {awayLeftName}</option>
                  <option value="AWAY_RIGHT">Away Right: {awayRightName}</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-[#525A54] mb-1">
                  {t('Aturan skor 40–40', 'Deuce rule (40–40)')}
                </label>
                <select
                  value={scoringRule}
                  onChange={(e) =>
                    setScoringRule(
                      e.target.value as 'GOLDEN_POINT' | 'ADVANTAGE' | 'STAR_POINT'
                    )
                  }
                  className="w-full bg-white border border-[#DCD5C7] rounded-xl px-3 py-2 font-medium"
                >
                  <option value="GOLDEN_POINT">Punto de Oro (Golden Point)</option>
                  <option value="ADVANTAGE">Advantage</option>
                  <option value="STAR_POINT">FIP Star Point</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-[#525A54] mb-1">
                  {t('Jumlah set', 'Match format')}
                </label>
                <select
                  value={maxSetsFormat}
                  onChange={(e) => setMaxSetsFormat(Number(e.target.value) as 3 | 5)}
                  className="w-full bg-white border border-[#DCD5C7] rounded-xl px-3 py-2 font-medium"
                >
                  <option value={3}>Best of 3 Sets</option>
                  <option value={5}>Best of 5 Sets</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-[#525A54] mb-1">
                  {t('Aksi keluar pintu (Rule 16)', 'Out-of-court play (Rule 16)')}
                </label>
                <select
                  value={outOfCourtAllowed ? 'YES' : 'NO'}
                  onChange={(e) => setOutOfCourtAllowed(e.target.value === 'YES')}
                  className="w-full bg-white border border-[#DCD5C7] rounded-xl px-3 py-2 font-medium"
                >
                  <option value="YES">{t('Diizinkan', 'Authorized')}</option>
                  <option value="NO">{t('Tidak diizinkan', 'Not allowed')}</option>
                </select>
              </div>

              <div>
                <label className="block font-medium text-[#525A54] mb-1">
                  {t('Divisi', 'Division')}
                </label>
                <select
                  value={category}
                  onChange={(e) => {
                    const nextCat = e.target.value as MatchRecord['category'];
                    setCategory(nextCat);
                    syncTeamDefaults(homeTeamId, awayTeamId, nextCat);
                  }}
                  className="w-full bg-white border border-[#DCD5C7] rounded-xl px-3 py-2 font-medium"
                >
                  <option value="IPL - Men">IPL - Men</option>
                  <option value="IPL - Women">IPL - Women</option>
                  <option value="Men's Local">Men&apos;s Local</option>
                  <option value="Men's Pro">Men&apos;s Pro</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5 text-xs">
              <div>
                <label className="block font-medium text-[#525A54] mb-1">
                  {t('Putaran (Round)', 'Round')}
                </label>
                <input
                  type="text"
                  value={roundLabel}
                  onChange={(e) => setRoundLabel(e.target.value)}
                  className="w-full bg-white border border-[#DCD5C7] rounded-xl px-3 py-2 font-medium"
                />
              </div>
              <div>
                <label className="block font-medium text-[#525A54] mb-1">
                  {t('Nomor partai / Tie', 'Tie / Fixture')}
                </label>
                <input
                  type="text"
                  value={fixtureLabel}
                  onChange={(e) => setFixtureLabel(e.target.value)}
                  className="w-full bg-white border border-[#DCD5C7] rounded-xl px-3 py-2 font-medium"
                />
              </div>
              <div>
                <label className="block font-medium text-[#525A54] mb-1">
                  {t('Lokasi lapangan', 'Court venue')}
                </label>
                <input
                  type="text"
                  value={venue}
                  onChange={(e) => setVenue(e.target.value)}
                  className="w-full bg-white border border-[#DCD5C7] rounded-xl px-3 py-2 font-medium"
                />
              </div>
            </div>

            {/* Optional YouTube Live Streaming Link */}
            <div className="pt-4 border-t border-[#E4DECFE0] grid grid-cols-1 md:grid-cols-12 gap-3.5 text-xs">
              <div className="md:col-span-8">
                <label className="flex items-center gap-1.5 font-semibold text-[#1E2420] mb-1">
                  <Tv className="w-3.5 h-3.5 text-[#B84A32]" />
                  <span>
                    {t(
                      'Tautan live streaming atau video YouTube (opsional)',
                      'YouTube live stream or replay link (optional)'
                    )}
                  </span>
                </label>
                <input
                  type="url"
                  value={youtubeSetupUrl}
                  onChange={(e) => setYoutubeSetupUrl(e.target.value)}
                  placeholder="https://www.youtube.com/live/... atau https://youtu.be/..."
                  className="w-full bg-white border border-[#DCD5C7] rounded-xl px-3.5 py-2 text-[#1E2420]"
                />
                {youtubeSetupUrl.trim() && (
                  <div className="mt-1.5 text-[11px]">
                    {parseYouTubeUrl(youtubeSetupUrl) ? (
                      <span className="text-[#216E4E] font-semibold">
                        {t(
                          `Tautan YouTube dikenali (ID: ${parseYouTubeUrl(youtubeSetupUrl)?.videoId}). Video otomatis tampil di meja skor dan halaman analisa.`,
                          `YouTube link recognized (ID: ${parseYouTubeUrl(youtubeSetupUrl)?.videoId}). Player will embed automatically.`
                        )}
                      </span>
                    ) : (
                      <span className="text-[#9A6B19]">
                        {t(
                          'Pastikan alamat berasal dari youtube.com atau youtu.be.',
                          'Please check that the address is a valid youtube.com or youtu.be URL.'
                        )}
                      </span>
                    )}
                  </div>
                )}
              </div>

              <div className="md:col-span-4">
                <label className="block font-medium text-[#525A54] mb-1">
                  {t('Waktu mulai di tayangan (opsional)', 'Stream start offset (optional)')}
                </label>
                <input
                  type="text"
                  value={youtubeStreamOffset}
                  onChange={(e) => setYoutubeStreamOffset(e.target.value)}
                  placeholder="00:00:00"
                  className="w-full bg-white border border-[#DCD5C7] rounded-xl px-3 py-2 font-mono-num"
                />
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#EFEAE0] pt-5">
            <p className="text-xs text-[#68706A] max-w-md">
              {t(
                'Semua isian dapat diubah kembali kapan saja sebelum poin pertama dicatat.',
                'Every setting can still be adjusted before the first point is logged.'
              )}
            </p>
            <button
              type="button"
              onClick={handleStartNewMatch}
              className="inline-flex items-center gap-2 px-6 py-3.5 rounded-full bg-[#1B4232] text-[#F6F3E9] font-semibold text-sm hover:bg-[#122E22] shadow-sm transition-colors cursor-pointer"
            >
              <Plus className="w-4 h-4" />
              <span>
                {t('Mulai catat pertandingan ini', 'Start recording this match')}
              </span>
            </button>
          </div>
        </section>
      ) : (
        /* HUMANIZED LIVE SCORER WORKSPACE */
        <div className="space-y-6">
          {/* Warm Scoreboard & Manual Serve 1-4 Card */}
          <section className="card-human rounded-3xl p-5 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex flex-wrap items-center gap-2.5">
                <span className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#FBEAE5] text-[#B84A32] text-xs font-semibold">
                  <span className="w-2 h-2 rounded-full bg-[#B84A32] animate-pulse" />
                  {t('Sedang merekam', 'Recording')} · {activeMatch.points.length}{' '}
                  {t('poin', 'pts')}
                </span>
                <span className="text-xs text-[#68706A]">
                  {activeMatch.round} · {activeMatch.fixture} · {activeMatch.category}
                </span>
                {isCurrentGameTieBreak && (
                  <span className="px-2.5 py-0.5 rounded-full bg-[#FDF4E3] text-[#9A6B19] text-xs font-semibold">
                    {t('Tie-Break 7 poin (rotasi 1–2–2–2)', '7-pt Tie-Break (1–2–2–2 rotation)')}
                  </span>
                )}
              </div>

              <div className="flex flex-wrap items-center gap-2">
                <button
                  type="button"
                  onClick={handleQuickSimulateGame}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F3EFE7] hover:bg-[#E6E0D4] text-[#1E2420] text-xs font-semibold cursor-pointer"
                >
                  <FastForward className="w-3.5 h-3.5 text-[#214232]" />
                  <span>{t('Isi contoh 1 game', 'Simulate +1 game')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleUndoLastPoint}
                  disabled={activeMatch.points.length === 0}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-[#F3EFE7] hover:bg-[#E6E0D4] disabled:opacity-40 text-[#1E2420] text-xs font-semibold cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                  <span>{t('Batalkan poin', 'Undo')}</span>
                </button>
                <button
                  type="button"
                  onClick={handleFinishMatchAndStudy}
                  disabled={activeMatch.points.length === 0}
                  className="inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full bg-[#214232] text-[#FAF8F4] hover:bg-[#183326] disabled:opacity-40 text-xs font-semibold cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  <span>{t('Selesai & baca analisa', 'Finish & view study')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveMatch(null)}
                  className="px-3.5 py-1.5 rounded-full border border-[#DCD5C7] text-xs font-medium text-[#525A54] hover:bg-[#FAF8F4] cursor-pointer"
                >
                  {t('Laga baru', 'New match')}
                </button>
              </div>
            </div>

            {changeOfEndsAlert && (
              <div className="bg-[#FDF4E3] border border-[#E9D3A7] rounded-2xl px-4 py-3 flex items-center gap-2.5 text-xs text-[#8A5D12] font-medium">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{changeOfEndsAlert}</span>
              </div>
            )}

            {/* Broadcast Live Scoreboard */}
            <div className="hero-stadium rounded-2xl overflow-hidden border border-white/10">
              <CourtLinesPattern className="pointer-events-none absolute -right-10 -top-16 w-[460px] text-white/[0.07]" />
              <table className="relative w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/10 text-white/60">
                    <th className="py-2.5 px-4 eyebrow text-[10px]">{t('Pasangan klub', 'Club pair')}</th>
                    <th className="py-2.5 px-3 text-center w-16 eyebrow text-[10px]">Set 1</th>
                    <th className="py-2.5 px-3 text-center w-16 eyebrow text-[10px]">Set 2</th>
                    <th className="py-2.5 px-3 text-center w-16 eyebrow text-[10px]">Set 3</th>
                    <th className="py-2.5 px-4 text-center w-24 bg-[#ECC27A] text-[#17211B] eyebrow text-[10px] font-bold">
                      {isCurrentGameTieBreak ? 'TB' : t('Skor', 'Game')}
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/10 font-semibold text-sm">
                  <tr>
                    <td className="py-3 px-4 flex items-center gap-2.5 text-[#F6F3E9]">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          activeMatch.currentServerSlot.startsWith('HOME')
                            ? 'bg-[#ECC27A]'
                            : 'bg-transparent'
                        }`}
                      />
                      <span>{activeMatch.homeTeamName}</span>
                    </td>
                    {[1, 2, 3].map((sn) => {
                      const s = activeMatch.sets.find((x) => x.setNumber === sn);
                      return (
                        <td key={sn} className="py-3 px-3 text-center font-serif-display text-lg text-[#F6F3E9]">
                          {s ? s.homeGames : '—'}
                        </td>
                      );
                    })}
                    <td className="py-3 px-4 text-center font-mono-num text-xl bg-white/[0.08] text-[#ECC27A]">
                      {activeMatch.currentPointScore.home}
                    </td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 flex items-center gap-2.5 text-[#F6F3E9]">
                      <span
                        className={`w-2 h-2 rounded-full ${
                          activeMatch.currentServerSlot.startsWith('AWAY')
                            ? 'bg-[#ECC27A]'
                            : 'bg-transparent'
                        }`}
                      />
                      <span>{activeMatch.awayTeamName}</span>
                    </td>
                    {[1, 2, 3].map((sn) => {
                      const s = activeMatch.sets.find((x) => x.setNumber === sn);
                      return (
                        <td key={sn} className="py-3 px-3 text-center font-serif-display text-lg text-[#F6F3E9]">
                          {s ? s.awayGames : '—'}
                        </td>
                      );
                    })}
                    <td className="py-3 px-4 text-center font-mono-num text-xl bg-white/[0.08] text-[#ECC27A]">
                      {activeMatch.currentPointScore.away}
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Manual Serve 1 - 4 Tracker */}
            <div className="surface-warm rounded-2xl p-4 sm:p-5 space-y-3.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="text-xs font-semibold text-[#1E2420] flex items-center gap-1.5">
                  <RefreshCw className="w-3.5 h-3.5 text-[#214232]" />
                  <span>
                    {t(
                      'Urutan servis manual (Serve 1 – 4), lalu berputar ulang dari Serve 1',
                      'Manual service order (Serve 1 – 4), then loops automatically from Serve 1'
                    )}
                  </span>
                </div>
                <div className="flex items-center gap-3 text-xs text-[#68706A]">
                  <span>
                    {t('Kotak servis:', 'Service box:')}{' '}
                    <strong className="text-[#1E2420]">
                      {currentServeBoxSide === 'RIGHT_DEUCE'
                        ? t('Kanan (Deuce)', 'Right (Deuce)')
                        : t('Kiri (Ad)', 'Left (Ad)')}
                    </strong>
                  </span>
                  <button
                    type="button"
                    onClick={handleResetServiceOrderManual}
                    className="text-[#214232] font-semibold hover:underline cursor-pointer"
                  >
                    {t('Ubah urutan', 'Reset order')}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-2.5">
                {[0, 1, 2, 3].map((turnIdx) => {
                  const assignedSlot = serviceOrder[turnIdx];
                  const isCurrentTurn = currentServeTurnIndex === turnIdx;
                  return (
                    <div
                      key={turnIdx}
                      className={`rounded-xl p-3 border transition-all ${
                        isCurrentTurn
                          ? 'bg-white border-[#214232] shadow-2xs'
                          : 'bg-[#FAF8F4] border-[#E5DFD3]'
                      }`}
                    >
                      <div className="flex items-center justify-between text-[11px] font-medium mb-1.5">
                        <span className={isCurrentTurn ? 'text-[#214232] font-semibold' : 'text-[#68706A]'}>
                          Serve {turnIdx + 1}
                        </span>
                        {isCurrentTurn && (
                          <span className="px-2 py-0.2 rounded-full bg-[#DCE7DF] text-[#1D402E] text-[10px] font-semibold">
                            {completedGamesTotal >= 4
                              ? t('Putaran ulang', 'Cycling')
                              : t('Giliran', 'Active')}
                          </span>
                        )}
                      </div>

                      <select
                        aria-label={`Serve ${turnIdx + 1}`}
                        value={assignedSlot || ''}
                        onChange={(e) => {
                          if (e.target.value) {
                            handleAssignServiceOrderSlot(turnIdx, e.target.value as CourtSlot);
                          }
                        }}
                        className="w-full bg-white text-[#1E2420] border border-[#DCD5C7] rounded-lg px-2.5 py-1.5 text-xs font-medium"
                      >
                        <option value="">{t('— Pilih pemain —', '— Pick player —')}</option>
                        {ALL_SLOTS.map((sl) => (
                          <option key={sl} value={sl}>
                            {activeMatch.players[sl].shortName} ({activeMatch.players[sl].courtSideLabel})
                          </option>
                        ))}
                      </select>
                    </div>
                  );
                })}
              </div>

              {awaitingManualServerChoice ? (
                <div className="bg-white border border-[#214232]/30 rounded-xl p-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
                  <div className="text-xs font-medium text-[#1E2420]">
                    {t(
                      `Memasuki Serve ${currentServeTurnIndex + 1}: silakan pilih pemain yang melakukan servis ini:`,
                      `Entering Serve ${currentServeTurnIndex + 1}: please choose who serves this game:`
                    )}
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {suggestedSlotsForTurn(currentServeTurnIndex, serviceOrder).map((sl) => (
                      <button
                        key={sl}
                        type="button"
                        onClick={() => handleAssignServiceOrderSlot(currentServeTurnIndex, sl)}
                        className="px-3.5 py-1.5 rounded-full bg-[#214232] text-[#FAF8F4] text-xs font-semibold hover:bg-[#183326] cursor-pointer"
                      >
                        {activeMatch.players[sl].shortName} ({activeMatch.players[sl].courtSideLabel})
                      </button>
                    ))}
                  </div>
                </div>
              ) : (
                <div className="text-xs text-[#5B635D]">
                  {completedGamesTotal >= 4
                    ? t(
                        `Keempat pemain sudah tercatat — urutan servis kini otomatis berputar kembali dari Serve 1 (${serviceOrder[0] ? activeMatch.players[serviceOrder[0]].shortName : ''}).`,
                        `All four servers are set — rotation now loops automatically starting from Serve 1 (${serviceOrder[0] ? activeMatch.players[serviceOrder[0]].shortName : ''}).`
                      )
                    : t(
                        `Pemegang servis saat ini: ${activeMatch.players[activeMatch.currentServerSlot].name}.`,
                        `Currently serving: ${activeMatch.players[activeMatch.currentServerSlot].name}.`
                      )}
                </div>
              )}
            </div>
          </section>

          {/* 2-Column Conversational Inputter + Court/Video */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7 card-human rounded-3xl p-6 sm:p-7 space-y-6">
              {/* Pre-point Serve Context */}
              <div className="bg-[#FAF8F4] border border-[#EAE4D9] rounded-2xl p-4 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-[#1E2420]">
                    {t('Catatan servis', 'Service details')} ·{' '}
                    <span className="text-[#214232]">
                      {activeMatch.players[activeMatch.currentServerSlot].shortName}
                    </span>
                  </span>

                  <div className="flex flex-wrap items-center gap-1.5">
                    <button
                      type="button"
                      onClick={handleQuickAce}
                      className="px-3 py-1 rounded-full bg-[#DCE7DF] text-[#1D402E] text-xs font-semibold hover:bg-[#CBE0D1] cursor-pointer"
                    >
                      {t('Catat Ace langsung', 'Quick Ace')}
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickDoubleFault('Double Fault: Net')}
                      className="px-3 py-1 rounded-full bg-[#FBEAE5] text-[#B84A32] text-xs font-semibold hover:bg-[#F5D8CF] cursor-pointer"
                    >
                      Double Fault
                    </button>
                    <button
                      type="button"
                      onClick={() => handleQuickDoubleFault('Double Fault: Hit Mesh (Rule 7e)')}
                      className="px-3 py-1 rounded-full bg-white border border-[#E6CFC7] text-[#9E4731] text-xs font-medium hover:bg-[#FAF2EE] cursor-pointer"
                    >
                      {t('DF kena kawat (Rule 7e)', 'DF hit mesh (Rule 7e)')}
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
                  <div>
                    <span className="block text-[11px] text-[#68706A] mb-1">
                      {t('Servis ke-', 'Serve attempt')}
                    </span>
                    <div className="grid grid-cols-2 gap-1 bg-white p-0.5 rounded-xl border border-[#DCD5C7]">
                      <button
                        type="button"
                        onClick={() => setServeAttempt(1)}
                        className={`py-1 rounded-lg font-semibold text-xs cursor-pointer ${
                          serveAttempt === 1 ? 'bg-[#214232] text-white' : 'text-[#68706A]'
                        }`}
                      >
                        1st
                      </button>
                      <button
                        type="button"
                        onClick={() => setServeAttempt(2)}
                        className={`py-1 rounded-lg font-semibold text-xs cursor-pointer ${
                          serveAttempt === 2 ? 'bg-[#C85A32] text-white' : 'text-[#68706A]'
                        }`}
                      >
                        2nd
                      </button>
                    </div>
                  </div>

                  <div>
                    <span className="block text-[11px] text-[#68706A] mb-1">
                      {t('Arah servis', 'Target')}
                    </span>
                    <select
                      value={serveTarget}
                      onChange={(e) => setServeTarget(e.target.value as ServeTarget)}
                      className="w-full bg-white border border-[#DCD5C7] rounded-xl px-2.5 py-1.5 font-medium text-xs"
                    >
                      <option value="Side Glass">{t('Kaca samping', 'Side glass')}</option>
                      <option value="T-Line (Center)">{t('Garis T tengah', 'Center T-line')}</option>
                      <option value="Body">{t('Ke arah badan', 'Body')}</option>
                    </select>
                  </div>

                  <div>
                    <span className="block text-[11px] text-[#68706A] mb-1">
                      {t('Posisi rekan', 'Formation')}
                    </span>
                    <select
                      value={serveFormation}
                      onChange={(e) => setServeFormation(e.target.value as ServeFormation)}
                      className="w-full bg-white border border-[#DCD5C7] rounded-xl px-2.5 py-1.5 font-medium text-xs"
                    >
                      <option value="Traditional">{t('Tradisional', 'Traditional')}</option>
                      <option value="Australian">Australian</option>
                    </select>
                  </div>

                  <div>
                    <span className="block text-[11px] text-[#68706A] mb-1">
                      Let (Rule 9)
                    </span>
                    <button
                      type="button"
                      onClick={() => setLetCount((c) => c + 1)}
                      className="w-full bg-white border border-[#DCD5C7] rounded-xl px-2.5 py-1.5 font-medium text-xs hover:bg-[#F3EFE7] cursor-pointer"
                    >
                      Let: {letCount}× (+1)
                    </button>
                  </div>
                </div>

                {isCurrentGoldenPoint && (
                  <div className="bg-[#FDF4E3] border border-[#E9D3A7] rounded-xl p-3 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-semibold text-[#8A5D12]">
                      {t(
                        'Skor 40–40 penentu: sisi mana yang dipilih pasangan penerima?',
                        'Deciding 40–40 point: which side did the receivers choose?'
                      )}
                    </span>
                    <div className="inline-flex gap-1.5">
                      <button
                        type="button"
                        onClick={() => setGpReceiverChoice('LEFT_REVES')}
                        className={`px-3 py-1 rounded-lg font-semibold text-xs cursor-pointer ${
                          gpReceiverChoice === 'LEFT_REVES'
                            ? 'bg-[#9A6B19] text-white'
                            : 'bg-white text-[#8A5D12] border border-[#E9D3A7]'
                        }`}
                      >
                        {t('Sisi kiri (Revés)', 'Left (Revés)')}
                      </button>
                      <button
                        type="button"
                        onClick={() => setGpReceiverChoice('RIGHT_DRIVE')}
                        className={`px-3 py-1 rounded-lg font-semibold text-xs cursor-pointer ${
                          gpReceiverChoice === 'RIGHT_DRIVE'
                            ? 'bg-[#9A6B19] text-white'
                            : 'bg-white text-[#8A5D12] border border-[#E9D3A7]'
                        }`}
                      >
                        {t('Sisi kanan (Drive)', 'Right (Drive)')}
                      </button>
                    </div>
                  </div>
                )}
              </div>

              {/* Conversational Step 1 */}
              <div>
                <label className="block text-sm font-serif-display font-semibold text-[#1E2420] mb-2.5">
                  {t('1. Siapa yang mengakhiri reli ini?', '1. Who finished this rally?')}
                </label>
                <div className="grid grid-cols-2 gap-2.5">
                  {ALL_SLOTS.map((sl) => {
                    const pl = activeMatch.players[sl];
                    const selected = actingSlot === sl;
                    return (
                      <button
                        key={sl}
                        type="button"
                        onClick={() => {
                          setActingSlot(sl);
                          setForcedBySlot(sl.startsWith('HOME') ? 'AWAY_LEFT' : 'HOME_LEFT');
                        }}
                        style={{ borderColor: selected ? pl.color : '#E8E2D8' }}
                        className={`text-left p-3.5 rounded-2xl border-2 transition-all cursor-pointer ${
                          selected ? 'bg-[#FAF8F4]' : 'bg-white hover:bg-[#FCFBF8]'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="w-2.5 h-2.5 rounded-full"
                            style={{ backgroundColor: pl.color }}
                          />
                          <span className="font-semibold text-xs sm:text-sm text-[#1E2420] truncate">
                            {pl.name}
                          </span>
                        </div>
                        <div className="text-xs text-[#68706A] mt-0.5">
                          {pl.courtSideLabel} · {pl.tacticalRole}
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Conversational Step 2 */}
              <div>
                <label className="block text-sm font-serif-display font-semibold text-[#1E2420] mb-2.5">
                  {t('2. Bagaimana poin ini berakhir?', '2. How did the point end?')}
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {(
                    [
                      {
                        key: 'WINNER' as const,
                        activeClass: 'bg-[#216E4E] text-white border-[#216E4E]',
                        idleClass: 'bg-[#F3F8F5] text-[#216E4E] border-[#D4E4DA]',
                      },
                      {
                        key: 'FORCED_ERROR' as const,
                        activeClass: 'bg-[#2B6CB0] text-white border-[#2B6CB0]',
                        idleClass: 'bg-[#F3F7FA] text-[#2B6CB0] border-[#D5E2EC]',
                      },
                      {
                        key: 'UNFORCED_ERROR' as const,
                        activeClass: 'bg-[#B84A32] text-white border-[#B84A32]',
                        idleClass: 'bg-[#FBF5F3] text-[#B84A32] border-[#EEDAD3]',
                      },
                      {
                        key: 'RULE_FAULT' as const,
                        activeClass: 'bg-[#6B4683] text-white border-[#6B4683]',
                        idleClass: 'bg-[#F8F5FA] text-[#6B4683] border-[#E3DAE8]',
                      },
                    ] as const
                  ).map((item) => (
                    <button
                      key={item.key}
                      type="button"
                      onClick={() => {
                        setOutcome(item.key);
                        if (item.key === 'WINNER' && shotType === 'Serve Fault / Technical') {
                          setShotType('Smash for 3');
                        } else if (item.key === 'RULE_FAULT') {
                          setShotType('Serve Fault / Technical');
                          setErrorDirection('Net / Post Touch (Rule 13c)');
                        } else if (item.key !== 'WINNER') {
                          setErrorDirection('Net');
                        }
                      }}
                      className={`py-2.5 px-3 rounded-2xl font-semibold text-xs border transition-all cursor-pointer ${
                        outcome === item.key ? item.activeClass : item.idleClass
                      }`}
                    >
                      {formatOutcome(item.key)}
                    </button>
                  ))}
                </div>
              </div>

              {outcome === 'FORCED_ERROR' && (
                <div className="bg-[#F3F7FA] border border-[#D5E2EC] rounded-2xl p-4">
                  <label className="block text-xs font-semibold text-[#23538A] mb-2">
                    {t(
                      'Siapa pemain lawan yang memberikan bola sulit tersebut?',
                      'Which opponent hit the pressuring shot?'
                    )}
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    {(actingSlot.startsWith('HOME')
                      ? (['AWAY_LEFT', 'AWAY_RIGHT'] as CourtSlot[])
                      : (['HOME_LEFT', 'HOME_RIGHT'] as CourtSlot[])
                    ).map((oppSl) => (
                      <button
                        key={oppSl}
                        type="button"
                        onClick={() => setForcedBySlot(oppSl)}
                        className={`py-2 px-3 rounded-xl text-xs font-semibold border cursor-pointer ${
                          forcedBySlot === oppSl
                            ? 'bg-[#2B6CB0] text-white border-[#2B6CB0]'
                            : 'bg-white text-[#23538A] border-[#D5E2EC]'
                        }`}
                      >
                        {activeMatch.players[oppSl].shortName} ({activeMatch.players[oppSl].courtSideLabel})
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Step 3: Shot Type */}
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2 mb-2.5">
                  <label className="text-sm font-serif-display font-semibold text-[#1E2420]">
                    {t('3. Jenis pukulan yang dilakukan', '3. Stroke played')}
                  </label>
                  <div className="flex flex-wrap gap-1">
                    {SHOT_GROUPS.map((grp, gIdx) => (
                      <button
                        key={grp.groupLabel}
                        type="button"
                        onClick={() => setActiveShotGroupIdx(gIdx)}
                        className={`px-3 py-1 rounded-full text-xs font-medium cursor-pointer ${
                          activeShotGroupIdx === gIdx
                            ? 'bg-[#214232] text-[#FAF8F4]'
                            : 'bg-[#F3EFE7] text-[#525A54] hover:text-[#1E2420]'
                        }`}
                      >
                        {formatShotGroup(grp.groupLabel)}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                  {SHOT_GROUPS[activeShotGroupIdx].shots.map((st) => {
                    const disabledOutOfCourt =
                      st === 'Out-of-Court Return' && activeMatch.outOfCourtAllowed === false;
                    const active = shotType === st;
                    return (
                      <button
                        key={st}
                        type="button"
                        disabled={disabledOutOfCourt}
                        onClick={() => {
                          setShotType(st);
                          if (st === 'Out-of-Court Return') setTacticalZone('OUT_OF_COURT');
                        }}
                        className={`px-3 py-2 rounded-xl text-xs font-medium border transition-colors cursor-pointer disabled:opacity-40 ${
                          active
                            ? 'bg-[#214232] text-[#FAF8F4] border-[#214232]'
                            : 'bg-[#FAF8F4] text-[#1E2420] border-[#E8E2D8] hover:bg-[#F2EDE4]'
                        }`}
                      >
                        {st}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Step 4: Error / Fault Detail */}
              {outcome !== 'WINNER' && (
                <div className="space-y-3">
                  <label className="block text-sm font-serif-display font-semibold text-[#B84A32]">
                    {t('4. Detail arah bola mati atau pelanggaran FIP', '4. Miss direction or FIP fault detail')}
                  </label>

                  {outcome === 'RULE_FAULT' ? (
                    <div className="space-y-3">
                      <div className="text-xs font-medium text-[#5B3B73]">
                        {t(
                          'Pelanggaran permainan & etika (FIP Rule 13)',
                          'In-play & conduct faults (FIP Rule 13)'
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {TECHNICAL_RULE_FAULTS.map((tf) => (
                          <button
                            key={tf}
                            type="button"
                            onClick={() => setErrorDirection(tf)}
                            className={`py-2 px-3 rounded-xl text-xs font-medium border text-left cursor-pointer ${
                              errorDirection === tf
                                ? 'bg-[#6B4683] text-white border-[#6B4683]'
                                : 'bg-[#F8F5FA] text-[#5B3B73] border-[#E3DAE8]'
                            }`}
                          >
                            {formatErrorReason(tf)}
                          </button>
                        ))}
                      </div>

                      <div className="text-xs font-medium text-[#9E4731] pt-1">
                        {t('Double fault servis (FIP Rule 7)', 'Service double faults (FIP Rule 7)')}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {SERVICE_DOUBLE_FAULT_ERRORS.map((sf) => (
                          <button
                            key={sf}
                            type="button"
                            onClick={() => setErrorDirection(sf)}
                            className={`py-2 px-3 rounded-xl text-xs font-medium border text-left cursor-pointer ${
                              errorDirection === sf
                                ? 'bg-[#B84A32] text-white border-[#B84A32]'
                                : 'bg-[#FBF5F3] text-[#9E4731] border-[#EEDAD3]'
                            }`}
                          >
                            {formatErrorReason(sf)}
                          </button>
                        ))}
                      </div>
                    </div>
                  ) : (
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                      {CORE_DIRECTIONAL_ERRORS.map((ed) => (
                        <button
                          key={ed}
                          type="button"
                          onClick={() => setErrorDirection(ed)}
                          className={`py-2 px-3 rounded-xl text-xs font-medium border transition-colors cursor-pointer ${
                            errorDirection === ed
                              ? 'bg-[#B84A32] text-white border-[#B84A32]'
                              : 'bg-[#FBF5F3] text-[#9E4731] border-[#EEDAD3]'
                          }`}
                        >
                          {formatErrorReason(ed)}
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Step 5: Zone, Rally Length & Save */}
              <div className="pt-4 border-t border-[#F0EBE1] space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="text-[#68706A]">{t('Area pukul:', 'Court zone:')}</span>
                    {(
                      ['NET_ZONE', 'TRANSITION_ZONE', 'BACK_DEFENSE', 'OUT_OF_COURT'] as CourtTacticalZone[]
                    ).map((z) => (
                      <button
                        key={z}
                        type="button"
                        onClick={() => setTacticalZone(z)}
                        className={`px-2.5 py-1 rounded-full text-xs font-medium cursor-pointer ${
                          tacticalZone === z
                            ? 'bg-[#214232] text-white'
                            : 'bg-[#F3EFE7] text-[#525A54]'
                        }`}
                      >
                        {formatZone(z)}
                      </button>
                    ))}
                  </div>

                  <div className="inline-flex items-center gap-2 bg-[#FAF8F4] border border-[#DCD5C7] rounded-full px-3 py-1">
                    <button
                      type="button"
                      onClick={() => setRallyLength((r) => Math.max(1, r - 1))}
                      className="font-semibold text-sm px-1.5 cursor-pointer"
                    >
                      −
                    </button>
                    <span className="font-mono-num text-xs font-semibold w-16 text-center">
                      {rallyLength} {t('pukulan', 'shots')}
                    </span>
                    <button
                      type="button"
                      onClick={() => setRallyLength((r) => r + 1)}
                      className="font-semibold text-sm px-1.5 cursor-pointer"
                    >
                      +
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={handleRecordPoint}
                  className="w-full inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-full bg-[#214232] text-[#FAF8F4] font-semibold text-sm hover:bg-[#183326] shadow-xs cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  <span>{t('Simpan poin ini ke catatan laga', 'Save point to match log')}</span>
                </button>
              </div>
            </div>

            {/* Right 5 cols: Court Plotter + YouTube/Video + Referee Notes */}
            <div className="lg:col-span-5 space-y-5">
              <div className="card-human rounded-3xl p-5 sm:p-6">
                <h3 className="font-serif-display font-semibold text-base text-[#1E2420] mb-1">
                  {t('Tandai arah bola di lapangan', 'Plot ball path on court')}
                </h3>
                <p className="text-xs text-[#68706A] mb-3">
                  {t(
                    'Klik posisi pemain memukul, lalu klik titik jatuhnya bola.',
                    'Click where the player struck the ball, then click where it landed.'
                  )}
                </p>
                <PadelCourtVisualizer
                  match={activeMatch}
                  points={activeMatch.points}
                  mode="RECORDER"
                  recorderCoords={coords}
                  onRecorderClick={setCoords}
                />
              </div>

              {/* Optional YouTube Live Stream & Video */}
              <div className="card-human rounded-3xl p-5 sm:p-6 space-y-3.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="font-semibold text-xs sm:text-sm text-[#1E2420] flex items-center gap-1.5">
                    <Tv className="w-4 h-4 text-[#B84A32]" />
                    <span>
                      {t('Siaran YouTube / video (opsional)', 'YouTube stream / video (optional)')}
                    </span>
                  </span>
                  <label className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-[#FAF8F4] border border-[#DCD5C7] text-xs font-medium cursor-pointer">
                    <Upload className="w-3 h-3" /> .MP4
                    <input
                      type="file"
                      accept="video/*"
                      onChange={(e) => {
                        const f = e.target.files?.[0];
                        if (f) setRecorderVideoUrl(URL.createObjectURL(f));
                      }}
                      className="hidden"
                    />
                  </label>
                </div>

                <div className="flex gap-1.5">
                  <div className="relative flex-1">
                    <Link2 className="w-3.5 h-3.5 text-[#68706A] absolute left-3 top-1/2 -translate-y-1/2" />
                    <input
                      type="url"
                      value={liveYoutubeDraft}
                      onChange={(e) => setLiveYoutubeDraft(e.target.value)}
                      placeholder={t(
                        'Tempel tautan YouTube Live...',
                        'Paste YouTube Live URL...'
                      )}
                      className="w-full bg-[#FAF8F4] border border-[#DCD5C7] rounded-xl pl-8 pr-3 py-1.5 text-xs"
                    />
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const updated: MatchRecord = {
                        ...activeMatch,
                        videoUrl: liveYoutubeDraft.trim() || undefined,
                      };
                      setActiveMatch(updated);
                      onSaveOrUpdateMatch(updated);
                    }}
                    className="px-3.5 py-1.5 rounded-xl bg-[#214232] text-[#FAF8F4] text-xs font-semibold hover:bg-[#183326] cursor-pointer shrink-0"
                  >
                    {t('Simpan', 'Save')}
                  </button>
                </div>

                {(() => {
                  const yt = parseYouTubeUrl(activeMatch.videoUrl);
                  if (yt) {
                    return (
                      <div className="space-y-2">
                        <div className="aspect-video w-full rounded-2xl overflow-hidden bg-black border border-[#E8E2D8]">
                          <iframe
                            src={buildYouTubeEmbedUrl(yt.videoId, yt.startSeconds, false)}
                            title="IPL YouTube Stream"
                            allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                            allowFullScreen
                            className="w-full h-full"
                          />
                        </div>
                        <div className="flex items-center justify-between text-xs text-[#68706A]">
                          <span className="text-[#216E4E] font-medium">
                            YouTube ({yt.videoId})
                          </span>
                          <a
                            href={yt.canonicalWatchUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 font-semibold text-[#B84A32] hover:underline"
                          >
                            {t('Buka YouTube', 'Open YouTube')}{' '}
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>
                    );
                  }
                  if (recorderVideoUrl) {
                    return (
                      <video
                        ref={videoRef}
                        src={recorderVideoUrl}
                        controls
                        className="w-full rounded-xl bg-black max-h-[190px]"
                      />
                    );
                  }
                  return (
                    <p className="text-xs text-[#68706A] flex items-start gap-2 leading-relaxed">
                      <Film className="w-3.5 h-3.5 text-[#214232] shrink-0 mt-0.5" />
                      <span>
                        {t(
                          'Bila pertandingan disiarkan di YouTube, tempel tautannya agar video dapat ditonton sambil menginput poin.',
                          'If the match is streamed on YouTube, paste the URL above to watch alongside point entry.'
                        )}
                      </span>
                    </p>
                  );
                })()}
              </div>

              {/* Referee & Timeout Notes */}
              <div className="card-human rounded-3xl p-5 sm:p-6 space-y-3">
                <div className="text-xs font-semibold text-[#1E2420]">
                  {t('Catatan wasit & jeda medis', 'Referee notes & medical timeouts')}
                </div>
                <div className="grid grid-cols-2 gap-2 text-xs">
                  <button
                    type="button"
                    onClick={() =>
                      handleLogFipIncident(
                        'WARNING',
                        'HOME',
                        `Code Violation Warning (${activeMatch.homeTeamName})`
                      )
                    }
                    className="py-2 px-3 rounded-xl bg-[#FDF4E3] text-[#8A5D12] font-medium hover:bg-[#F9E9C8] cursor-pointer"
                  >
                    {t('Teguran Home', 'Warning Home')}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleLogFipIncident(
                        'WARNING',
                        'AWAY',
                        `Code Violation Warning (${activeMatch.awayTeamName})`
                      )
                    }
                    className="py-2 px-3 rounded-xl bg-[#FDF4E3] text-[#8A5D12] font-medium hover:bg-[#F9E9C8] cursor-pointer"
                  >
                    {t('Teguran Away', 'Warning Away')}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleLogFipIncident(
                        'MEDICAL_TIMEOUT',
                        'HOME',
                        `Medical Timeout 3m (${activeMatch.homeTeamName})`
                      )
                    }
                    className="py-2 px-3 rounded-xl bg-[#F3F7FA] text-[#23538A] font-medium hover:bg-[#E3EEF7] cursor-pointer"
                  >
                    {t('Jeda medis Home', 'Medical Home')}
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      handleLogFipIncident(
                        'MEDICAL_TIMEOUT',
                        'AWAY',
                        `Medical Timeout 3m (${activeMatch.awayTeamName})`
                      )
                    }
                    className="py-2 px-3 rounded-xl bg-[#F3F7FA] text-[#23538A] font-medium hover:bg-[#E3EEF7] cursor-pointer"
                  >
                    {t('Jeda medis Away', 'Medical Away')}
                  </button>
                </div>

                {activeMatch.incidents && activeMatch.incidents.length > 0 && (
                  <div className="space-y-1.5 pt-2 border-t border-[#F0EBE1] max-h-28 overflow-y-auto">
                    {activeMatch.incidents.map((inc) => (
                      <div
                        key={inc.id}
                        className="text-xs bg-[#FAF8F4] px-3 py-1.5 rounded-xl flex items-center justify-between"
                      >
                        <span className="text-[#1E2420] truncate">
                          S{inc.setNumber} G{inc.gameNumber}: {inc.description}
                        </span>
                        <span className="font-mono-num text-[11px] text-[#68706A] shrink-0 ml-2">
                          {inc.timestamp}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>

          {activeMatch.points.length > 0 && (
            <section className="card-human rounded-3xl p-5 sm:p-6">
              <div className="text-xs font-semibold text-[#1E2420] mb-3">
                {t('Lima poin terakhir yang baru tercatat', 'Last five points recorded')}
              </div>
              <div className="divide-y divide-[#F0EBE1] text-xs">
                {activeMatch.points
                  .slice(-5)
                  .reverse()
                  .map((pt) => (
                    <div key={pt.id} className="py-2.5 flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[11px] font-semibold ${
                            pt.outcome === 'WINNER'
                              ? 'bg-[#DCE7DF] text-[#1D402E]'
                              : pt.outcome === 'FORCED_ERROR'
                                ? 'bg-[#DCEAF5] text-[#23538A]'
                                : pt.outcome === 'RULE_FAULT'
                                  ? 'bg-[#EAE0F2] text-[#5B3B73]'
                                  : 'bg-[#FBEAE5] text-[#B84A32]'
                          }`}
                        >
                          {formatOutcome(pt.outcome)}
                        </span>
                        <strong>{activeMatch.players[pt.actingSlot].shortName}</strong>
                        <span>· {pt.shotType}</span>
                        {pt.errorDirection && (
                          <span className="text-[#B84A32]">
                            ({formatErrorReason(pt.errorDirection)})
                          </span>
                        )}
                      </div>
                      <div className="font-mono-num text-[#68706A]">
                        {activeMatch.players[pt.serverSlot].shortName} (
                        {pt.serveAttempt === 2 ? '2nd' : '1st'}) · S{pt.setNumber} G{pt.gameNumber}
                      </div>
                    </div>
                  ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};
