/**
 * Connectivity state (React Native): NetInfo-backed online/offline flag,
 * exposed as a tiny zustand store so any surface can render honest
 * offline indicators. `null` means "unknown" — never guessed as online.
 */
import {create} from 'zustand';
import NetInfo from '@react-native-community/netinfo';

export interface ConnectivityState {
  isOnline: boolean | null;
  start(): void;
  stop(): void;
}

export const useConnectivityStore = create<ConnectivityState>()((set, get) => ({
  isOnline: null,

  start() {
    const unsubscribe = NetInfo.addEventListener(state => {
      set({isOnline: state.isConnected === true && state.isInternetReachable !== false});
    });
    (get as unknown as {unsubscribe?: () => void}).unsubscribe = unsubscribe;
    NetInfo.fetch().then(state => {
      set({isOnline: state.isConnected === true && state.isInternetReachable !== false});
    });
  },

  stop() {
    (get as unknown as {unsubscribe?: () => void}).unsubscribe?.();
  },
}));
