/**
 * Printing configuration (B5): per-document configuration — color mode
 * (B&W / color / mixed with a validated page-range builder), paper size,
 * sides, copies, orientation and instructions. All display counts derive
 * from the pure, unit-tested logic in `src/core/printConfig.ts`.
 */
import React, {useMemo, useState} from 'react';
import {FlatList, StyleSheet, View} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import {
  Button,
  Card,
  ConfirmationDialog,
  Divider,
  EmptyState,
  IconButton,
  Screen,
  SelectionChip,
  StatusBadge,
  Text,
  TextInput,
  TopAppBar,
  useTheme,
} from '../../design-system';
import {
  classifyPages,
  describePrintConfiguration,
  parseRange,
  validateRanges,
} from '../../core/printConfig';
import {PAPER_SIZES, PRINT_COLOR_MODES} from '../../core/types';
import {useOrderDraftStore, allDocumentsReady} from '../../stores/orderDraft';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {ConsumerStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<ConsumerStackParamList, 'PrintConfiguration'>;

type RangeKind = 'color' | 'bw';

export function PrintConfigurationScreen({navigation, route}: Props) {
  const theme = useTheme();
  const shopId = route.params?.slug ?? '';
  const documents = useOrderDraftStore(s => s.documents);
  const updateConfiguration = useOrderDraftStore(s => s.updateConfiguration);
  const removeDocument = useOrderDraftStore(s => s.removeDocument);
  const [rangeDialogFor, setRangeDialogFor] = useState<{documentId: string; kind: RangeKind} | null>(null);
  const [fromText, setFromText] = useState('');
  const [toText, setToText] = useState('');
  const [rangeError, setRangeError] = useState<string | null>(null);
  const [removalTarget, setRemovalTarget] = useState<string | null>(null);

  const canContinue = useMemo(() => allDocumentsReady(documents), [documents]);

  const dialogEntry = rangeDialogFor ? documents.find(entry => entry.document.id === rangeDialogFor.documentId) : null;
  const dialogPageCount = dialogEntry?.document.pageCount ?? null;

  const openRangeDialog = (documentId: string, kind: RangeKind) => {
    setFromText('');
    setToText('');
    setRangeError(null);
    setRangeDialogFor({documentId, kind});
  };

  const addRange = () => {
    if (!rangeDialogFor) {
      return;
    }
    const range = parseRange(fromText, toText);
    if (range === null) {
      setRangeError('Enter numbers where "from" is at least 1 and not above "to".');
      return;
    }
    const entry = documents.find(doc => doc.document.id === rangeDialogFor.documentId);
    if (!entry) {
      return;
    }
    const {document: doc, configuration} = entry;
    const currentRanges = rangeDialogFor.kind === 'color' ? configuration.colorRanges : configuration.bwRanges;
    const nextRanges = [...currentRanges, range];
    const issues = validateRanges(nextRanges, doc.pageCount);
    if (issues.length > 0) {
      setRangeError(issues[0]?.message ?? 'Invalid range.');
      return;
    }
    updateConfiguration(entry.document.id, {
      ...(rangeDialogFor.kind === 'color' ? {colorRanges: nextRanges} : {bwRanges: nextRanges}),
    });
    setRangeDialogFor(null);
  };

  const removeRange = (documentId: string, kind: RangeKind, index: number) => {
    const entry = documents.find(doc => doc.document.id === documentId);
    if (!entry) {
      return;
    }
    const ranges = kind === 'color' ? entry.configuration.colorRanges : entry.configuration.bwRanges;
    updateConfiguration(documentId, {
      ...(kind === 'color' ? {colorRanges: ranges.filter((_, i) => i !== index)} : {bwRanges: ranges.filter((_, i) => i !== index)}),
    });
  };

  return (
    <Screen scroll={false}>
      <TopAppBar title="Configure printing" onBack={() => navigation.goBack()} />
      <View style={styles.body}>
        {documents.length === 0 ? (
          <EmptyState
            icon="upload-file"
            title="No documents to configure"
            message="Go back and add the documents you want printed."
            actionLabel="Back to upload"
            onAction={() => navigation.goBack()}
          />
        ) : (
          <FlatList
            data={documents}
            keyExtractor={entry => entry.document.id}
            contentContainerStyle={styles.list}
            ListFooterComponent={
              <View>
                <Button
                  label="See price summary"
                  onPress={() => navigation.navigate('PriceSummary', {slug: shopId})}
                  disabled={!canContinue}
                />
              </View>
            }
            renderItem={({item}) => {
              const {document: doc, configuration} = item;
              const pageCount = doc.pageCount ?? 0;
              const classification = classifyPages(configuration, pageCount);
              const rangeIssues = configuration.colorMode === 'mixed'
                ? [...validateRanges(configuration.colorRanges, doc.pageCount), ...validateRanges(configuration.bwRanges, doc.pageCount)]
                : [];
              const hasIssues = rangeIssues.length > 0;
              return (
                <Card style={styles.docCard}>
                  <View style={styles.docHeader}>
                    <MaterialIcons name="description" size={20} color={theme.palette.inkSecondary} />
                    <View style={styles.docHeaderText}>
                      <Text variant="subheading" numberOfLines={1}>
                        {doc.fileName}
                      </Text>
                      <Text variant="caption" color="muted">
                        {pageCount} pages (server-verified)
                      </Text>
                    </View>
                    <IconButton icon="visibility" label="Preview page plan" onPress={() => navigation.navigate('DocumentPreview', {slug: shopId, documentId: doc.id})} />
                    <IconButton icon="close" label="Remove document" tone="danger" onPress={() => setRemovalTarget(doc.id)} />
                  </View>

                  <Text variant="caption" weight="600" style={styles.sectionLabel}>
                    COLOR
                  </Text>
                  <View style={styles.chipWrap}>
                    {PRINT_COLOR_MODES.map(mode => (
                      <SelectionChip
                        key={mode}
                        label={mode === 'bw' ? 'Black & white' : mode === 'color' ? 'Full color' : 'Mixed (per page)'}
                        value={mode}
                        selected={configuration.colorMode === mode}
                        onSelect={selected =>
                          updateConfiguration(doc.id, {
                            colorMode: selected,
                            ...(selected !== 'mixed' ? {colorRanges: [], bwRanges: []} : null),
                          })
                        }
                      />
                    ))}
                  </View>

                  {configuration.colorMode === 'mixed' ? (
                    <View style={styles.mixedSection}>
                      {(['color', 'bw'] as const).map(kind => {
                        const ranges = kind === 'color' ? configuration.colorRanges : configuration.bwRanges;
                        return (
                          <View key={kind} style={styles.rangeGroup}>
                            <View style={styles.rangeGroupHeader}>
                              <Text variant="caption" weight="600">
                                {kind === 'color' ? 'Color pages' : 'Black & white pages'}
                              </Text>
                              <Button
                                label="Add range"
                                variant="ghost"
                                onPress={() => openRangeDialog(doc.id, kind)}
                                block={false}
                                style={styles.addRangeButton}
                              />
                            </View>
                            {ranges.length === 0 ? (
                              <Text variant="caption" color="muted">
                                {kind === 'color' ? 'No color ranges — pages not listed stay black & white.' : 'No B&W ranges needed — unlisted pages print black & white.'}
                              </Text>
                            ) : (
                              <View style={styles.chipWrap}>
                                {ranges.map((range, index) => (
                                  <View key={`${range.from}-${range.to}`} style={[styles.rangeChip, {borderColor: theme.palette.borderStrong}]}>
                                    <Text variant="caption">Pages {range.from}–{range.to}</Text>
                                    <MaterialIcons name="close" size={14} color={theme.palette.semantic.danger} onPress={() => removeRange(doc.id, kind, index)} />
                                  </View>
                                ))}
                              </View>
                            )}
                          </View>
                        );
                      })}
                      {hasIssues ? (
                        <Text variant="caption" style={{color: theme.palette.semantic.danger}}>
                          {rangeIssues[0]?.message}
                        </Text>
                      ) : null}
                      <View style={styles.summaryRow}>
                        <StatusBadge label={`${classification.colorPages} color`} tone="info" />
                        <StatusBadge label={`${classification.bwPages} B&W`} tone="neutral" />
                        <Text variant="caption" color="muted" style={styles.summaryText}>
                          {describePrintConfiguration(configuration)}
                        </Text>
                      </View>
                    </View>
                  ) : null}

                  <Text variant="caption" weight="600" style={styles.sectionLabel}>
                    PAPER SIZE
                  </Text>
                  <View style={styles.chipWrap}>
                    {PAPER_SIZES.map(size => (
                      <SelectionChip
                        key={size}
                        label={size.toUpperCase()}
                        value={size}
                        selected={configuration.paperSize === size}
                        onSelect={selected => updateConfiguration(doc.id, {paperSize: selected})}
                      />
                    ))}
                  </View>

                  <View style={styles.twoColumns}>
                    <View style={styles.column}>
                      <Text variant="caption" weight="600" style={styles.sectionLabel}>
                        SIDES
                      </Text>
                      <View style={styles.chipWrap}>
                        <SelectionChip
                          label="Single-sided"
                          value="single"
                          selected={configuration.sides === 'single'}
                          onSelect={() => updateConfiguration(doc.id, {sides: 'single'})}
                        />
                        <SelectionChip
                          label="Double-sided"
                          value="double"
                          selected={configuration.sides === 'double'}
                          onSelect={() => updateConfiguration(doc.id, {sides: 'double'})}
                        />
                      </View>
                    </View>
                    <View style={styles.column}>
                      <Text variant="caption" weight="600" style={styles.sectionLabel}>
                        ORIENTATION
                      </Text>
                      <View style={styles.chipWrap}>
                        <SelectionChip
                          label="Portrait"
                          value="portrait"
                          selected={configuration.orientation === 'portrait'}
                          onSelect={() => updateConfiguration(doc.id, {orientation: 'portrait'})}
                        />
                        <SelectionChip
                          label="Landscape"
                          value="landscape"
                          selected={configuration.orientation === 'landscape'}
                          onSelect={() => updateConfiguration(doc.id, {orientation: 'landscape'})}
                        />
                      </View>
                    </View>
                  </View>

                  <Text variant="caption" weight="600" style={styles.sectionLabel}>
                    COPIES
                  </Text>
                  <View style={styles.copiesRow}>
                    <IconButton
                      icon="remove"
                      label="One fewer copy"
                      onPress={() => updateConfiguration(doc.id, {copies: Math.max(1, configuration.copies - 1)})}
                    />
                    <Text variant="subheading" style={styles.copiesValue}>
                      {configuration.copies}
                    </Text>
                    <IconButton
                      icon="add"
                      label="One more copy"
                      onPress={() => updateConfiguration(doc.id, {copies: Math.min(99, configuration.copies + 1)})}
                    />
                  </View>

                  <Divider />
                  <TextInput
                    label="Instructions for the shop (optional)"
                    value={configuration.instructions}
                    onChangeText={text => updateConfiguration(doc.id, {instructions: text})}
                    placeholder="e.g. staple each copy"
                    multiline
                  />
                </Card>
              );
            }}
          />
        )}
      </View>

      {rangeDialogFor ? (
        <View style={StyleSheet.absoluteFill} pointerEvents="box-none" />
      ) : null}
      {/* Range builder as an inline dialog */}
      {rangeDialogFor ? (
        <Card style={styles.rangeDialogCard} elevation="high">
          <Text variant="heading">{rangeDialogFor.kind === 'color' ? 'Add color pages' : 'Add B&W pages'}</Text>
          <View style={styles.rangeInputs}>
            <View style={styles.rangeInput}>
              <TextInput label="From page" value={fromText} onChangeText={text => {setFromText(text); setRangeError(null);}} keyboardType="number-pad" placeholder="1" />
            </View>
            <View style={styles.rangeInput}>
              <TextInput label="To page" value={toText} onChangeText={text => {setToText(text); setRangeError(null);}} keyboardType="number-pad" placeholder={dialogPageCount !== null ? String(dialogPageCount) : '10'} error={rangeError} />
            </View>
          </View>
          {rangeError ? (
            <Text variant="caption" style={{color: theme.palette.semantic.danger}}>
              {rangeError}
            </Text>
          ) : null}
          <View style={styles.rangeDialogActions}>
            <Button label="Cancel" variant="secondary" onPress={() => setRangeDialogFor(null)} style={{flex: 1}} />
            <Button label="Add" onPress={addRange} style={{flex: 1}} />
          </View>
        </Card>
      ) : null}

      <ConfirmationDialog
        visible={removalTarget !== null}
        title="Remove document?"
        message="This document and its configuration will be removed from your order draft."
        confirmLabel="Remove"
        destructive
        onConfirm={() => {
          if (removalTarget) {
            removeDocument(removalTarget);
          }
          setRemovalTarget(null);
        }}
        onDismiss={() => setRemovalTarget(null)}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    marginTop: 8,
  },
  list: {
    paddingVertical: 8,
    paddingBottom: 24,
  },
  docCard: {
    marginBottom: 16,
  },
  docHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  docHeaderText: {
    flex: 1,
  },
  sectionLabel: {
    marginTop: 16,
    marginBottom: 8,
    letterSpacing: 0.5,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  mixedSection: {
    marginTop: 8,
  },
  rangeGroup: {
    marginTop: 8,
  },
  rangeGroupHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  addRangeButton: {
    minHeight: 40,
  },
  rangeChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    borderRadius: 999,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderWidth: 1,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    flexWrap: 'wrap',
    marginTop: 12,
  },
  summaryText: {
    flex: 1,
    minWidth: 120,
  },
  twoColumns: {
    flexDirection: 'row',
    gap: 16,
  },
  column: {
    flex: 1,
  },
  copiesRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 16,
  },
  copiesValue: {
    minWidth: 40,
    textAlign: 'center',
  },
  rangeDialogCard: {
    position: 'absolute',
    alignSelf: 'center',
    width: '92%',
    maxWidth: 420,
    top: '30%',
    borderColor: 'transparent',
  },
  rangeInputs: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
  rangeInput: {
    flex: 1,
  },
  rangeDialogActions: {
    flexDirection: 'row',
    gap: 12,
    marginTop: 8,
  },
});
