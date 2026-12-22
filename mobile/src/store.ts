import { getLeague } from '../../src/data/db';
import { openMatchStore, useMatchStore } from '../../src/data/useMatchStore';
import { downloadFile, shareFile } from '../../src/utils/shareFile';
import type { ClubTeam, MatchRecord } from '../../src/types/padel';

export const teamById = (id: string): ClubTeam | undefined => getLeague().teams.find((t) => t.id === id);

export { shortTeam } from '../../src/utils/statCard';

const store = openMatchStore('ipl_courtside_matches_v1');

export function useMatches() {
  const state = useMatchStore(store);
  return {
    ...state,
    save: store.save,
    remove: store.remove,
    importMany: store.addMany,
  };
}

/** Opens the phone's share sheet with a JSON file the web app can import, or downloads it. */
export async function shareMatches(matches: MatchRecord[], name: string) {
  const file = new File([JSON.stringify(matches, null, 2)], `${name}.json`, {
    type: 'application/json',
  });
  if (matchMedia('(pointer: coarse)').matches) await shareFile(file);
  else downloadFile(file);
}
