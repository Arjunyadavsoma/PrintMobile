/**
 * Shops feed: loading, pagination and honest state handling shared by the
 * home and discovery surfaces. Requests go through the registered shops
 * service — screens never call the HTTP client directly.
 */
import {useCallback, useRef, useState} from 'react';
import {toAppError, AppError} from '../../core/errors';
import {getServices} from '../../services/registry';
import type {Shop, ShopQuery} from '../../services/api/shops';

type Phase = 'loading' | 'ready' | 'error';

export interface ShopsFeed {
  items: Shop[];
  phase: Phase;
  error: AppError | null;
  refreshing: boolean;
  loadingMore: boolean;
  canLoadMore: boolean;
  load(query: ShopQuery): void;
  refresh(): void;
  loadMore(): void;
}

export function useShopsFeed(): ShopsFeed {
  const [items, setItems] = useState<Shop[]>([]);
  const [cursor, setCursor] = useState<string | null>(null);
  const [phase, setPhase] = useState<Phase>('loading');
  const [error, setError] = useState<AppError | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const queryRef = useRef<ShopQuery>({});
  const seqRef = useRef(0);

  const fetchPage = useCallback(
    async (mode: 'initial' | 'refresh' | 'more') => {
      const query = queryRef.current;
      const seq = ++seqRef.current;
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
        const page = await services.shops.listShops({...query, cursor: pageCursor, limit: 20});
        if (seq !== seqRef.current) {
          return; // a newer request superseded this one
        }
        setItems(prev => (pageCursor ? [...prev, ...page.items] : page.items));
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
    (query: ShopQuery) => {
      queryRef.current = query;
      fetchPage('initial');
    },
    [fetchPage],
  );

  const refresh = useCallback(() => {
    fetchPage('refresh');
  }, [fetchPage]);

  const loadMore = useCallback(() => {
    if (cursor === null || loadingMore || refreshing) {
      return;
    }
    fetchPage('more');
  }, [cursor, fetchPage, loadingMore, refreshing]);

  return {
    items,
    phase,
    error,
    refreshing,
    loadingMore,
    canLoadMore: cursor !== null,
    load,
    refresh,
    loadMore,
  };
}
