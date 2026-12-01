/**
 * Document preview (B6): the page plan — a page grid classifying every
 * page as color or B&W per the configured ranges, with legends and
 * summary. Thumbnails slot in when the backend publishes page images;
 * until then this is an honest configuration preview, not a fake render.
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
import {classifyPages, describePrintConfiguration, isColorPage} from '../../core/printConfig';
import {useOrderDraftStore} from '../../stores/orderDraft';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {ConsumerStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<ConsumerStackParamList, 'DocumentPreview'>;

/** Guard against pathological page counts on small screens. */
const MAX_GRID_PAGES = 400;

export function DocumentPreviewScreen({navigation, route}: Props) {
  const theme = useTheme();
  const documentId = route.params?.documentId ?? '';
  const entry = useOrderDraftStore(s => s.documents.find(doc => doc.document.id === documentId) ?? null);

  const pages = useMemo(() => {
    if (!entry || entry.document.pageCount === null) {
      return [];
    }
    const count = Math.min(entry.document.pageCount, MAX_GRID_PAGES);
    return Array.from({length: count}, (_, index) => index + 1);
  }, [entry]);

  if (!entry) {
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

  const {document: doc, configuration} = entry;
  const pageCount = doc.pageCount ?? 0;
  const classification = classifyPages(configuration, pageCount);
  const skipped = pageCount - pages.length;

  return (
    <Screen>
      <TopAppBar title="Page plan" subtitle={doc.fileName} onBack={() => navigation.goBack()} />
      <Text variant="body" color="secondary" style={styles.intro}>
        {describePrintConfiguration(configuration)} — the shop verifies the final billable count.
      </Text>
      <View style={styles.legendRow}>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, {backgroundColor: theme.palette.brand.primary}]} />
          <Text variant="caption">Color ({classification.colorPages})</Text>
        </View>
        <View style={styles.legendItem}>
          <View style={[styles.legendSwatch, {backgroundColor: theme.palette.inkSecondary}]} />
          <Text variant="caption">Black & white ({classification.bwPages})</Text>
        </View>
        {configuration.pageRange ? (
          <StatusBadge
            label={`Only pages ${configuration.pageRange.from}–${configuration.pageRange.to}`}
            tone="brand"
          />
        ) : null}
      </View>
      <Card elevation="none" style={styles.gridCard}>
        <View style={styles.grid}>
          {pages.map(page => {
            const color = isColorPage(configuration, page);
            const selected =
              configuration.pageRange === null ||
              (page >= configuration.pageRange.from && page <= configuration.pageRange.to);
            return (
              <View
                key={page}
                accessibilityLabel={`Page ${page}, ${color ? 'color' : 'black and white'}${selected ? '' : ', not printed'}`}
                style={[
                  styles.page,
                  {backgroundColor: color ? theme.palette.brand.primary : theme.palette.inkSecondary},
                  selected ? null : styles.pageExcluded,
                ]}>
                <Text variant="micro" color="onBrand">
                  {page}
                </Text>
              </View>
            );
          })}
        </View>
        {skipped > 0 ? (
          <Text variant="caption" color="muted" style={styles.skipped}>
            +{skipped} more page{skipped === 1 ? '' : 's'} (grid shows the first {MAX_GRID_PAGES})
          </Text>
        ) : null}
      </Card>
      {configuration.colorMode === 'mixed' && configuration.colorRanges.length === 0 ? (
        <Text variant="caption" color="muted" style={styles.note}>
          Mixed mode with no color ranges: every page prints black & white.
        </Text>
      ) : null}
      <View style={styles.rowBottom}>
        <Text variant="caption" color="muted">
          Total printable pages: {classification.totalPages} ({configuration.copies} cop
          {configuration.copies === 1 ? 'y' : 'ies'})
        </Text>
      </View>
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
  note: {
    marginTop: 12,
  },
  rowBottom: {
    marginTop: 12,
  },
});
