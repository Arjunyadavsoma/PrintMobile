/**
 * Guest order history (Phase 14.5): the SaaS keeps server-side order
 * history only for signed-in customers (Clerk, web-only). Guest orders are
 * tracked by their per-order tokens — Android stores the tokens it placed
 * on this device and tracks each via `GET /api/v1/o/[token]`. Deleting the
 * app deletes guest history; that is the real server model, honestly
 * represented.
 */
import AsyncStorage from '@react-native-async-storage/async-storage';

const KEY = 'printelyx.guestOrders';

export interface GuestOrder {
  /** The 128-bit order token — the credential for /api/v1/o/[token]. */
  token: string;
  orderNumber: string | null;
  shopName: string | null;
  placedAt: string;
}

export async function loadGuestOrders(): Promise<GuestOrder[]> {
  try {
    const raw = await AsyncStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as GuestOrder[]) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export async function rememberGuestOrder(order: GuestOrder): Promise<void> {
  const existing = await loadGuestOrders();
  if (existing.some(candidate => candidate.token === order.token)) {
    return;
  }
  const next = [order, ...existing].slice(0, 100);
  await AsyncStorage.setItem(KEY, JSON.stringify(next));
}

export async function forgetGuestOrder(token: string): Promise<void> {
  const existing = await loadGuestOrders();
  await AsyncStorage.setItem(KEY, JSON.stringify(existing.filter(candidate => candidate.token !== token)));
}
