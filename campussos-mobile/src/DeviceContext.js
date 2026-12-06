import React, { createContext, useContext, useEffect, useMemo, useState } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import * as SecureStore from 'expo-secure-store';
import * as Crypto from 'expo-crypto';
import { colors } from './theme';

// There are no accounts in the app. Each phone keeps:
//  - deviceId: a random id that ties this phone to its own incident log and live status updates
//  - profile:  the name and mobile number the infirmary should call, entered once on the SOS form
const DeviceContext = createContext(null);
export const useDevice = () => useContext(DeviceContext);

// SecureStore does not exist on web, so fall back to localStorage there
const store = {
  get: async (k) => (Platform.OS === 'web' ? window.localStorage.getItem(k) : SecureStore.getItemAsync(k)),
  set: async (k, v) => (Platform.OS === 'web' ? window.localStorage.setItem(k, v) : SecureStore.setItemAsync(k, v)),
  del: async (k) => (Platform.OS === 'web' ? window.localStorage.removeItem(k) : SecureStore.deleteItemAsync(k)),
};

const EMPTY = { name: '', phone: '' };

export function DeviceProvider({ children }) {
  const [state, setState] = useState({ ready: false, deviceId: null, profile: EMPTY });

  useEffect(() => {
    (async () => {
      let deviceId = null;
      let profile = EMPTY;
      try {
        store.del('session').catch(() => {}); // forget the login token from older app versions
        deviceId = await store.get('deviceId');
        const raw = await store.get('profile');
        if (raw) profile = { ...EMPTY, ...JSON.parse(raw) };
        if (!deviceId) {
          deviceId = Crypto.randomUUID();
          await store.set('deviceId', deviceId);
        }
      } catch {
        // Storage failed: keep going with an id for this session so SOS still works
        deviceId = deviceId || Crypto.randomUUID();
      }
      setState({ ready: true, deviceId, profile });
    })();
  }, []);

  const value = useMemo(() => ({
    ...state,
    saveProfile: async (profile) => {
      setState((s) => ({ ...s, profile }));
      try { await store.set('profile', JSON.stringify(profile)); } catch { /* not critical */ }
    },
  }), [state]);

  if (!state.ready) {
    return (
      <View style={{ flex: 1, justifyContent: 'center', backgroundColor: colors.green }}>
        <ActivityIndicator size="large" color={colors.gold} />
      </View>
    );
  }
  return <DeviceContext.Provider value={value}>{children}</DeviceContext.Provider>;
}
