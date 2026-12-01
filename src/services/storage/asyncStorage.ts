/**
 * AsyncStorage-backed token storage. The access token is the only session
 * secret persisted on-device, in the app's private storage sandbox.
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
