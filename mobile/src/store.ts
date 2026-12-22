import { useCallback, useEffect, useRef, useState } from 'react';
import { INITIAL_IPL_MATCHES, IPL_TEAMS } from '../../src/data/iplSeedData';
import type { ClubTeam, MatchRecord } from '../../src/types/padel';

const KEY = 'ipl_courtside_matches_v1';
const OFFICIAL_IDS = new Set(INITIAL_IPL_MATCHES.map((m) => m.id));

export const teamById = (id: string): ClubTeam | undefined => IPL_TEAMS.find((t) => t.id === id);
export const isOfficial = (id: string) => OFFICIAL_IDS.has(id);

const FILLER = /\b(PADEL|CLUB|TEAM|INDONESIA)\b/g;
/** Club name without the words every club shares, so it fits a phone row. */
export const shortTeam = (name: string) => name.replace(FILLER, '').replace(/\s+/g, ' ').trim() || name;

const SLOTS = ['HOME_LEFT', 'HOME_RIGHT', 'AWAY_LEFT', 'AWAY_RIGHT'] as const;

export function isMatchRecord(x: unknown): x is MatchRecord {
  const m = x as MatchRecord | null;
  return Boolean(
    m && typeof m === 'object' && typeof m.id === 'string' && m.id &&
      typeof m.homeTeamName === 'string' && typeof m.awayTeamName === 'string' &&
      Array.isArray(m.points) && Array.isArray(m.sets) && m.sets.length > 0 &&
      m.points.every((p) => p && p.actingSlot && p.pointWinnerSide && p.outcome) &&
      m.players && SLOTS.every((s) => typeof m.players[s]?.name === 'string')
  );
}

/** Only matches added on this phone are stored; official ones ship with the app. */
function load(): MatchRecord[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(KEY) ?? '[]');
    return Array.isArray(saved) ? saved.filter(isMatchRecord) : [];
  } catch {
    return [];
  }
}

export function useMatches() {
  const [own, setOwn] = useState<MatchRecord[]>(load);
  const [saveFailed, setSaveFailed] = useState(false);
  const first = useRef(true);

  useEffect(() => {
    if (first.current) {
      first.current = false;
      return;
    }
    try {
      localStorage.setItem(KEY, JSON.stringify(own));
      setSaveFailed(false);
    } catch {
      setSaveFailed(true);
    }
  }, [own]);

  const save = useCallback((match: MatchRecord) => {
    setOwn((list) =>
      list.some((m) => m.id === match.id)
        ? list.map((m) => (m.id === match.id ? match : m))
        : [match, ...list]
    );
  }, []);

  const remove = useCallback((id: string) => {
    setOwn((list) => list.filter((m) => m.id !== id));
  }, []);

  const importMany = useCallback((incoming: MatchRecord[]) => {
    setOwn((list) => {
      const map = new Map(list.map((m) => [m.id, m]));
      for (const m of incoming) if (!isOfficial(m.id)) map.set(m.id, m);
      return [...map.values()];
    });
  }, []);

  return { matches: [...own, ...INITIAL_IPL_MATCHES], own, save, remove, importMany, saveFailed };
}

/** Opens the phone's share sheet with a JSON file the web app can import, or downloads it. */
export async function shareMatches(matches: MatchRecord[], name: string) {
  const file = new File([JSON.stringify(matches, null, 2)], `${name}.json`, {
    type: 'application/json',
  });
  if (navigator.canShare?.({ files: [file] }) && matchMedia('(pointer: coarse)').matches) {
    try {
      await navigator.share({ files: [file] });
      return;
    } catch (e) {
      if ((e as Error).name === 'AbortError') return;
    }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = file.name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 1000);
}
