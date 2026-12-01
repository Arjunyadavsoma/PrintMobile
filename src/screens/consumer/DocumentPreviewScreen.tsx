/**
 * Document preview (real page plan, Phase 14.5): a page grid classified
 * from the file's draft spec (colorPages / skipPages) against the
 * server-verified page count. Thumbnails land when the SaaS publishes a
 * page-image endpoint — until then this is an honest plan view.
 */
import React, {useMemo} from 'react';
import {StyleSheet, View} from 'react-native';
import {
  Card,
  EmptyState,
  Screen,
  StatusBadge,
  Text,
  TopAppBar,
  useTheme,
} from '../../design-system';
import {useOrderDraftStore} from '../../stores/orderDraft';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {ConsumerStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<ConsumerStackParamList, 'DocumentPreview'>;

/** Guard against pathological page counts on small screens. */
const MAX_GRID_PAGES = 400;

export function DocumentPreviewScreen({navigation, route}: Props) {
  const theme = useTheme();
  const documentId = route.params?.documentId ?? '';
  const file = useOrderDraftStore(s => s.files.find(candidate => candidate.fileId === documentId) ?? null);

  const pages = useMemo(() => {
    if (!file || file.pageCount === null) {
      return [];
    }
    const count = Math.min(file.pageCount, MAX_GRID_PAGES);
    return Array.from({length: count}, (_, index) => index + 1);
  }, [file]);

  if (!file) {
    return (
      <Screen>
        <TopAppBar title="Preview" onBack={() => navigation.goBack()} />
        <EmptyState
          icon="error-outline"
          title="Document not in this draft"
          message="This document is no longer part of the current order."
          actionLabel="Back"
          onAction={() => navigation.goBack()}
        />
      </Screen>
    );
  }

  const spec = file.spec;
  const colorPages = spec?.colorPages ?? [];
  const skipPages = spec?.skipPages ?? [];
  const skipped = pages.filter(page => skipPages.includes(page)).length;
  const colored = pages.filter(page => colorPages.includes(page)).length;

  return (
    <Screen>
      <TopAppBar title="Page plan" subtitle={file.fileName} onBack={() => navigation.goBack()} />
      <Text variant="body" color="secondary" style={styles.intro}>
        {file.pageCount ?? '?'} server-verified pages · {spec?.copies ?? 1} cop
        {(spec?.copies ?? 1) === 1 ? 'y' : 'ies'} · {spec?.sides === 'DOUBLE' ? 'double' : 'single'}-sided ·{' '}
        {spec?.pagesPerSheet ?? 1}× pages per sheet — the shop's server re-verifies every count at pricing.
      </Text>
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, {backgroundColor: theme.palette.brand.primary}]} />
          <Text variant="caption">Color ({colored})</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, {backgroundColor: theme.palette.inkSecondary}]} />
          <Text variant="caption">Black & white ({pages.length - colored - skipped})</Text>
        </View>
        {skipped > 0 ? <StatusBadge label={`${skipped} skipped`} tone="neutral" /> : null}
      </View>
      <Card elevation="none" style={styles.gridCard}>
        <View style={styles.grid}>
          {pages.map(page => {
            const skippedPage = skipPages.includes(page);
            const color = colorPages.includes(page);
            return (
              <View
                key={page}
                accessibilityLabel={`Page ${page}, ${color ? 'color' : 'black and white'}${skippedPage ? ', skipped' : ''}`}
                style={[
                  styles.page,
                  {backgroundColor: color ? theme.palette.brand.primary : theme.palette.inkSecondary},
                  skippedPage ? styles.pageExcluded : null,
                ]}>
                <Text variant="micro" color="onBrand">
                  {page}
                </Text>
              </View>
            );
          })}
        </View>
        {file.pageCount !== null && file.pageCount > MAX_GRID_PAGES ? (
          <Text variant="caption" color="muted" style={styles.skipped}>
            +{file.pageCount - MAX_GRID_PAGES} more page{file.pageCount - MAX_GRID_PAGES === 1 ? '' : 's'} (grid shows
            the first {MAX_GRID_PAGES})
          </Text>
        ) : null}
      </Card>
    </Screen>
  );
}

const styles = StyleSheet.create({
  intro: {
    marginTop: 8,
  },
  legendRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
    flexWrap: 'wrap',
    marginVertical: 12,
  },
  legendItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  legendSwatch: {
    width: 12,
    height: 12,
    borderRadius: 3,
  },
  gridCard: {
    padding: 12,
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  page: {
    width: 32,
    height: 42,
    borderRadius: 4,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pageExcluded: {
    opacity: 0.25,
  },
  skipped: {
    marginTop: 12,
  },
});
