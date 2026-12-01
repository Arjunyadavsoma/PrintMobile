/**
 * Token storage port. React Native supplies the AsyncStorage-backed
 * implementation (`src/services/storage/asyncStorage.ts`); tests supply an
 * in-memory one. Tokens are the ONLY session secret persisted on-device.
 */
export interface TokenStorage {
  getAccessToken(): Promise<string | null>;
  setAccessToken(token: string | null): Promise<void>;
}

/** In-memory implementation for tests and pure contexts. */
export class InMemoryTokenStorage implements TokenStorage {
  private token: string | null = null;

  async getAccessToken(): Promise<string | null> {
    return this.token;
  }

  async setAccessToken(token: string | null): Promise<void> {
    this.token = token;
  }
}
