import { getLeague } from '../../src/data/db';
import { INITIAL_IPL_MATCHES } from '../../src/data/iplSeedData';
import { openMatchStore, useMatchStore } from '../../src/data/useMatchStore';
import type { ClubTeam, MatchRecord } from '../../src/types/padel';

const OFFICIAL_IDS = new Set(INITIAL_IPL_MATCHES.map((m) => m.id));

export const teamById = (id: string): ClubTeam | undefined => getLeague().teams.find((t) => t.id === id);
export const isOfficial = (id: string) => OFFICIAL_IDS.has(id);

const FILLER = /\b(PADEL|CLUB|TEAM|INDONESIA)\b/g;
/** Club name without the words every club shares, so it fits a phone row. */
export const shortTeam = (name: string) => name.replace(FILLER, '').replace(/\s+/g, ' ').trim() || name;

const store = openMatchStore('ipl_courtside_matches_v1');

export function useMatches() {
  const state = useMatchStore(store);
  return {
    ...state,
    /** Everything except the official matches that ship with the app. */
    own: state.matches.filter((m) => !isOfficial(m.id)),
    canEdit: store.canEdit,
    save: store.save,
    remove: store.remove,
    importMany: (incoming: MatchRecord[]) => store.addMany(incoming.filter((m) => !isOfficial(m.id))),
  };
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
