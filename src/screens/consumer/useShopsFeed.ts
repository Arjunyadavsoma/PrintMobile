/**
 * Shops feed — the REAL discovery contract (Phase 14.4).
 * `GET /api/shops/nearby` (note: NOT under /v1) with page-based pagination;
 * the server computes distance (distanceKm), open status, queue counts and
 * pricing summaries. Without coordinates, search + sort=name still work.
 */
import {useCallback, useRef, useState} from 'react';
import {AppError, toAppError} from '../../core/errors';
import {getServices} from '../../services/registry';
import {shopsApi, NearbyShop, NearbyQuery} from '../../services/api/saas/shopsApi';

export interface ShopsFeed {
  items: NearbyShop[];
  phase: 'loading' | 'ready' | 'error';
  error: AppError | null;
  refreshing: boolean;
  loadingMore: boolean;
  canLoadMore: boolean;
  load(query: NearbyQuery): void;
  refresh(): void;
  loadMore(): void;
}

export function useShopsFeed(): ShopsFeed {
  const [items, setItems] = useState<NearbyShop[]>([]);
  const [phase, setPhase] = useState<'loading' | 'ready' | 'error'>('loading');
  const [error, setError] = useState<AppError | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const queryRef = useRef<NearbyQuery>({});
  const pageRef = useRef(1);
  const hasMoreRef = useRef(false);
  const seqRef = useRef(0);

  const fetchPage = useCallback(async (mode: 'initial' | 'refresh' | 'more') => {
    const query = queryRef.current;
    const page = mode === 'more' ? (pageRef.current ?? 1) + 1 : 1;
    const seq = ++seqRef.current;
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
      const result = await shopsApi.nearbyShops(services.api, {...query, page, limit: query.limit ?? 20});
      if (seq !== seqRef.current) {
        return; // superseded by a newer request
      }
      setItems(prev => (page > 1 ? [...prev, ...result.shops] : result.shops));
      pageRef.current = page;
      hasMoreRef.current = result.pagination.hasNext;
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
  }, []);

  const load = useCallback(
    (query: NearbyQuery) => {
      queryRef.current = query;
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
    canLoadMore: hasMoreRef.current,
    load,
    refresh: useCallback(() => {
      fetchPage('refresh');
    }, [fetchPage]),
    loadMore: useCallback(() => {
      if (!hasMoreRef.current && pageRef.current === 1) {
        return;
      }
      if (!hasMoreRef.current) {
        return;
      }
      fetchPage('more');
    }, [fetchPage]),
  };
}
