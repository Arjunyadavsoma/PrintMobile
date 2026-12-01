/**
 * AsyncStorage-backed token storage. The persisted secret is the ROTATING
 * REFRESH token (30 d, one-time use) — the access JWT (900 s) never touches
 * disk. Phase 14.3: verified against the real SaaS token model.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';
import {TokenStorage} from '../../core/tokenStorage';

const TOKEN_KEY = 'printelyx.session.token';

export const asyncStorageTokenStorage: TokenStorage = {
  async getAccessToken() {
    return AsyncStorage.getItem(TOKEN_KEY);
  },
  async setAccessToken(token) {
    if (token === null) {
      await AsyncStorage.removeItem(TOKEN_KEY);
    } else {
      await AsyncStorage.setItem(TOKEN_KEY, token);
    }
  },
};
