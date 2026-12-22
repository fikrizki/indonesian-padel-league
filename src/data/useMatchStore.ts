import { useEffect, useSyncExternalStore } from 'react';
import { loadLeague, matchRemote, onUserChange, useDbUser } from './db';
import { INITIAL_IPL_MATCHES } from './iplSeedData';
import { createMatchStore, type MatchStore } from './matchStore';

export const openMatchStore = (key: string) =>
  createMatchStore({ key, official: INITIAL_IPL_MATCHES, remote: matchRemote, storage: localStorage });

/** Subscribes a component to the store and keeps it, and the league data, up to date. */
export function useMatchStore(store: MatchStore) {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const user = useDbUser();
  useEffect(() => {
    void loadLeague();
    const stop = store.start();
    const off = onUserChange(() => void store.sync());
    return () => {
      stop();
      off();
    };
  }, [store]);
  return { ...state, user };
}
