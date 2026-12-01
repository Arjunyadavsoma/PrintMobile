/**
 * Notifications API — contract v1 (see API_INTEGRATION_MATRIX.md).
 * The notification CENTER is fully functional against this contract;
 * push DELIVERY additionally needs FCM credentials (tracked in
 * RELEASE_BLOCKERS.md, Phase 12).
 */

import {ApiClient} from './client';

export type NotificationKind =
  | 'order_accepted'
  | 'order_rejected'
  | 'printing_started'
  | 'printing_completed'
  | 'order_ready'
  | 'payment_update'
  | 'refund_update'
  | 'account'
  | 'unknown';

export interface NotificationItem {
  id: string;
  kind: NotificationKind;
  title: string;
  body: string;
  read: boolean;
  createdAt: string;
  /** Related order, when the notification is order-scoped. */
  orderId: string | null;
}

export interface NotificationsPage {
  items: NotificationItem[];
  nextCursor: string | null;
  unreadCount: number | null;
}

export interface NotificationPreferences {
  orderUpdates: boolean;
  paymentUpdates: boolean;
  marketing: boolean;
}

const NOTIFICATION_KINDS = [
  'order_accepted',
  'order_rejected',
  'printing_started',
  'printing_completed',
  'order_ready',
  'payment_update',
  'refund_update',
  'account',
] as const;

function normalizeKind(value: unknown): NotificationKind {
  return NOTIFICATION_KINDS.includes(value as never) ? (value as NotificationKind) : 'unknown';
}

function requireNotification(value: unknown): NotificationItem {
  const item = value as Partial<NotificationItem> | null | undefined;
  if (!item || typeof item.id !== 'string' || typeof item.title !== 'string') {
    throw new TypeError('Notifications endpoint returned an invalid payload');
  }
  return {
    id: item.id,
    kind: normalizeKind(item.kind),
    title: item.title,
    body: typeof item.body === 'string' ? item.body : '',
    read: item.read === true,
    createdAt: typeof item.createdAt === 'string' ? item.createdAt : '',
    orderId: typeof item.orderId === 'string' ? item.orderId : null,
  };
}

export const notificationsApi = {
  async listNotifications(client: ApiClient, query: {cursor?: string; limit?: number} = {}): Promise<NotificationsPage> {
    const data = await client.get<unknown>('/notifications', {cursor: query.cursor, limit: query.limit});
    const page = data as Partial<NotificationsPage> | null | undefined;
    if (!page || !Array.isArray(page.items)) {
      throw new TypeError('Notifications endpoint returned an invalid page payload');
    }
    return {
      items: page.items.map(requireNotification),
      nextCursor: page.nextCursor ?? null,
      unreadCount: typeof page.unreadCount === 'number' ? page.unreadCount : null,
    };
  },

  async markRead(client: ApiClient, notificationId: string): Promise<void> {
    await client.post<unknown>(`/notifications/${encodeURIComponent(notificationId)}/read`);
  },

  async markAllRead(client: ApiClient): Promise<void> {
    await client.post<unknown>('/notifications/read-all');
  },

  async getPreferences(client: ApiClient): Promise<NotificationPreferences> {
    const data = await client.get<unknown>('/notifications/preferences');
    const prefs = data as Partial<NotificationPreferences> | null | undefined;
    return {
      orderUpdates: prefs?.orderUpdates !== false,
      paymentUpdates: prefs?.paymentUpdates !== false,
      marketing: prefs?.marketing === true,
    };
  },

  async updatePreferences(client: ApiClient, preferences: NotificationPreferences): Promise<NotificationPreferences> {
    const data = await client.patch<unknown>('/notifications/preferences', preferences);
    const prefs = data as Partial<NotificationPreferences> | null | undefined;
    return {
      orderUpdates: prefs?.orderUpdates !== false,
      paymentUpdates: prefs?.paymentUpdates !== false,
      marketing: prefs?.marketing === true,
    };
  },

  /**
   * Register this device for push. Called with the platform token when
   * one exists (push delivery requires FCM credentials — see
   * RELEASE_BLOCKERS.md).
   */
  async registerDevice(client: ApiClient, token: string): Promise<void> {
    await client.post<unknown>('/notifications/register-device', {platform: 'android', token});
  },
};
