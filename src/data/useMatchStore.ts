import { useEffect, useSyncExternalStore } from 'react';
import { followLeague, matchRemote, onAccountChange, useAccount } from './db';
import { INITIAL_IPL_MATCHES } from './iplSeedData';
import { createMatchStore, type MatchStore } from './matchStore';

export const openMatchStore = (key: string) =>
  createMatchStore({ key, official: INITIAL_IPL_MATCHES, remote: matchRemote, storage: localStorage });

/** Subscribes a component to the store and keeps it, and the league data, up to date. */
export function useMatchStore(store: MatchStore) {
  const state = useSyncExternalStore(store.subscribe, store.getState);
  const account = useAccount();
  useEffect(() => {
    const unfollow = followLeague();
    const stop = store.start();
    const off = onAccountChange(() => void store.sync());
    return () => {
      unfollow();
      stop();
      off();
    };
  }, [store]);
  return { ...state, account };
}
