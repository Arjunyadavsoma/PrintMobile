/**
 * Location state (React Native): permission status + last known
 * coordinates, shared by home, discovery and shop details. Location is
 * optional — a denied or unavailable location never blocks discovery.
 */
import {create} from 'zustand';
import Geolocation from '@react-native-community/geolocation';
import {PermissionsAndroid, Platform} from 'react-native';
import {LatLng} from '../../core/geo';

/** Structural types for the geolocation callbacks (package types are loose). */
interface PositionLike {
  coords: {latitude: number; longitude: number};
}

interface GeolocationErrorLike {
  message: string;
}

export type LocationStatus = 'idle' | 'requesting' | 'granted' | 'denied' | 'unavailable';

export interface LocationState {
  status: LocationStatus;
  coords: LatLng | null;
  lastError: string | null;
  /** Request permission (if needed) and fetch a position fix. */
  request(): Promise<void>;
  clear(): void;
}

async function hasLocationPermission(): Promise<boolean> {
  if (Platform.OS !== 'android') {
    return true;
  }
  const already = await PermissionsAndroid.check(
    PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
  );
  if (already) {
    return true;
  }
  const result = await PermissionsAndroid.request(
    PermissionsAndroid.PERMISSIONS.ACCESS_COARSE_LOCATION,
    {
      title: 'Location access',
      message: 'Printelyx uses your location to find print shops nearby. Discovery also works without it.',
      buttonPositive: 'Allow',
      buttonNegative: 'Not now',
    },
  );
  return result === PermissionsAndroid.RESULTS.GRANTED;
}

export const useLocationStore = create<LocationState>()(set => ({
  status: 'idle',
  coords: null,
  lastError: null,

  async request() {
    set({status: 'requesting', lastError: null});
    let granted: boolean;
    try {
      granted = await hasLocationPermission();
    } catch (e) {
      set({status: 'unavailable', lastError: String(e)});
      return;
    }
    if (!granted) {
      set({status: 'denied'});
      return;
    }
    await new Promise<void>(resolve => {
      Geolocation.getCurrentPosition(
        (position: PositionLike) => {
          const {latitude, longitude} = position.coords;
          set({status: 'granted', coords: {latitude, longitude}, lastError: null});
          resolve();
        },
        (error: GeolocationErrorLike) => {
          set({status: 'unavailable', lastError: error.message});
          resolve();
        },
        {timeout: 10000, maximumAge: 300000},
      );
    });
  },

  clear() {
    set({status: 'idle', coords: null, lastError: null});
  },
}));
