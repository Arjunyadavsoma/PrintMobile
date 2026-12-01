/**
 * Orders feed for the consumer Orders tab (B11): tab filters, search and
 * cursor pagination with honest loading/empty/error states.
 */
import {useCallback, useRef, useState} from 'react';
import {AppError, toAppError} from '../../core/errors';
import {getServices} from '../../services/registry';
import {ordersApi, Order, ListOrdersQuery} from '../../services/api/orders';
import {normalizeOrderStatus, OrderStatus} from '../../core/types';

export type OrdersTab = 'active' | 'completed' | 'cancelled';

/** Tab → server status filter (pure, unit-tested). */
export function tabToStatuses(tab: OrdersTab): OrderStatus[] | undefined {
  switch (tab) {
    case 'active':
      return ['pending', 'accepted', 'processing', 'ready'];
    case 'completed':
      return ['completed'];
    case 'cancelled':
      return ['cancelled', 'rejected'];
    default:
      return undefined;
  }
}

/** Does an order belong to the tab? (client-side re-filter, defense in depth) */
export function orderMatchesTab(order: Order, tab: OrdersTab): boolean {
  const statuses = tabToStatuses(tab);
  if (!statuses) {
    return true;
  }
  const status = normalizeOrderStatus(order.status);
  return status !== 'unknown' && statuses.includes(status);
}

export interface OrdersFeed {
  items: Order[];
  phase: 'loading' | 'ready' | 'error';
  error: AppError | null;
  refreshing: boolean;
  loadingMore: boolean;
  canLoadMore: boolean;
  load(tab: OrdersTab): void;
  refresh(): void;
  loadMore(): void;
}

export function useOrdersFeed(): OrdersFeed {
  const [items, setItems] = useState<Order[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<AppError | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const tabRef = useRef<OrdersTab>('active');
  const seqRef = useRef(0);

  const fetchPage = useCallback(
    async (mode: 'initial' | 'refresh' | 'more') => {
      const tab = tabRef.current;
      const statuses = tabToStatuses(tab);
      const seq = ++seqRef.current;
      // The API takes a single status filter; active tabs need several —
      // fetch without a status filter and re-filter client-side.
      const query: ListOrdersQuery =
        tab === 'active' ? {} : {status: statuses?.[0]};
      const pageCursor = mode === 'more' && cursor !== null ? cursor : undefined;
      if (mode === 'initial') {
        setPhase('loading');
        setError(null);
      } else if (mode === 'refresh') {
        setRefreshing(true);
        setError(null);
      } else {
        setLoadingMore(true);
      }
      try {
        const services = getServices();
        const page = await ordersApi.listOrders(services.api, {...query, cursor: pageCursor, limit: 20});
        if (seq !== seqRef.current) {
          return;
        }
        setItems(prev => {
          const merged = pageCursor ? [...prev, ...page.items] : page.items;
          return tab === 'active' ? merged.filter(order => orderMatchesTab(order, 'active')) : merged;
        });
        setCursor(page.nextCursor);
        setPhase('ready');
      } catch (e) {
        if (seq !== seqRef.current) {
          return;
        }
        setError(toAppError(e));
        setPhase('error');
      } finally {
        if (seq === seqRef.current) {
          setRefreshing(false);
          setLoadingMore(false);
        }
      }
    },
    [cursor],
  );

  const load = useCallback(
    (tab: OrdersTab) => {
      tabRef.current = tab;
      fetchPage('initial');
    },
    [fetchPage],
  );

  return {
    items,
    phase,
    error,
    refreshing,
    loadingMore,
    canLoadMore: cursor !== null,
    load,
    refresh: useCallback(() => {
      fetchPage('refresh');
    }, [fetchPage]),
    loadMore: useCallback(() => {
      if (cursor !== null && !loadingMore && !refreshing) {
        fetchPage('more');
      }
    }, [cursor, fetchPage, loadingMore, refreshing]),
  };
}
