/**
 * Print configuration — the REAL spec contract (Phase 14.5/14.6):
 * `PUT /api/v1/s/[slug]/specs` with copies, sides, pagesPerSheet,
 * paperSize, paperType, collate, colorPages[], skipPages[]. The server
 * returns the authoritative `pageModes` for the file. Mixed color/B&W
 * selection maps color ranges to `colorPages` and B&W is everything else.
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
  useSnackbar,
  useTheme,
} from '../../design-system';
import {toAppError} from '../../core/errors';
import {parseRange, validateRanges} from '../../core/printConfig';
import {ordersApi, SpecResult} from '../../services/api/saas/ordersApi';
import {getServices} from '../../services/registry';
import {useOrderDraftStore, allFilesReady} from '../../stores/orderDraft';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {ConsumerStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<ConsumerStackParamList, 'PrintConfiguration'>;

const PAPER_SIZES = ['a4', 'a3', 'letter', 'legal'] as const;
const PAGES_PER_SHEET = [1, 2, 4, 6, 9] as const;

export function PrintConfigurationScreen({navigation, route}: Props) {
  const theme = useTheme();
  const {show: showSnackbar} = useSnackbar();
  const slug = route.params?.slug ?? '';
  const files = useOrderDraftStore(s => s.files);
  const orderId = useOrderDraftStore(s => s.orderId);
  const orderToken = useOrderDraftStore(s => s.orderToken);
  const updateSpec = useOrderDraftStore(s => s.updateSpec);
  const removeFile = useOrderDraftStore(s => s.removeFile);
  const [colorDialogFor, setColorDialogFor] = useState<string | null>(null);
  const [fromText, setFromText] = useState('');
  const [toText, setToText] = useState('');
  const [rangeError, setRangeError] = useState<string | null>(null);
  const [removalTarget, setRemovalTarget] = useState<string | null>(null);
  const [saving, setSaving] = useState<string | null>(null);
  const [specResults, setSpecResults] = useState<Record<string, SpecResult>>({});

  const canContinue = useMemo(() => allFilesReady(files), [files]);

  const sendSpec = async (fileId: string): Promise<boolean> => {
    const file = files.find(candidate => candidate.fileId === fileId);
    if (!file || !orderId || !orderToken || !file.spec) {
      return false;
    }
    setSaving(fileId);
    try {
      const services = getServices();
      const result = await ordersApi.putSpecs(services.api, slug, {
        orderId,
        orderToken,
        fileId,
        pageRangeText: file.spec.pageRangeText ?? '',
        copies: file.spec.copies,
        sides: file.spec.sides,
        pagesPerSheet: file.spec.pagesPerSheet,
        paperSize: file.spec.paperSize,
        paperType: file.spec.paperType ?? 'PLAIN',
        collate: file.spec.collate ?? true,
        colorPages: file.spec.colorPages ?? [],
        skipPages: file.spec.skipPages ?? [],
      });
      setSpecResults(prev => ({...prev, [fileId]: result}));
      showSnackbar('Options saved for this file.', 'success');
      return true;
    } catch (e) {
      showSnackbar(toAppError(e).message, 'error');
      return false;
    } finally {
      setSaving(null);
    }
  };

  const openColorDialog = (fileId: string) => {
    setFromText('');
    setToText('');
    setRangeError(null);
    setColorDialogFor(fileId);
  };

  const addColorRange = () => {
    if (!colorDialogFor) {
      return;
    }
    const file = files.find(candidate => candidate.fileId === colorDialogFor);
    if (!file) {
      return;
    }
    const range = parseRange(fromText, toText);
    if (range === null) {
      setRangeError('Enter whole numbers where "from" is at least 1 and not above "to".');
      return;
    }
    const colorPages = [...(file.spec?.colorPages ?? [])];
    for (let page = range.from; page <= range.to; page += 1) {
      if (!colorPages.includes(page)) {
        colorPages.push(page);
      }
    }
    const issues = validateRanges(
      colorPages.map(page => ({from: page, to: page})),
      file.pageCount,
    ).filter(issue => issue.type === 'out-of-bounds');
    if (issues.length > 0 && file.pageCount !== null) {
      setRangeError(issues[0]?.message ?? 'Range exceeds the page count.');
      return;
    }
    updateSpec(colorDialogFor, {colorPages});
    setColorDialogFor(null);
  };

  const clearColorPages = (fileId: string) => updateSpec(fileId, {colorPages: []});

  return (
    <Screen scroll={false}>
      <TopAppBar title="Configure printing" onBack={() => navigation.goBack()} />
      <View style={styles.body}>
        {files.length === 0 ? (
          <EmptyState
            icon="upload-file"
            title="No documents to configure"
            message="Go back and add the documents you want printed."
            actionLabel="Back to upload"
            onAction={() => navigation.goBack()}
          />
        ) : (
          <FlatList
            data={files}
            keyExtractor={file => file.fileId}
            contentContainerStyle={styles.list}
            ListFooterComponent={
              <View>
                <Button
                  label="See price summary"
                  onPress={() => navigation.navigate('PriceSummary', {slug})}
                  disabled={!canContinue}
                />
                {!canContinue ? (
                  <Text variant="caption" color="muted" align="center" style={styles.hint}>
                    Save options for every file before pricing.
                  </Text>
                ) : null}
              </View>
            }
            renderItem={({item}) => {
              const spec = item.spec;
              const colorPages = spec?.colorPages ?? [];
              const result = specResults[item.fileId];
              const saved = result !== undefined;
              return (
                <Card style={styles.fileCard}>
                  <View style={styles.fileHeader}>
                    <MaterialIcons name="description" size={20} color={theme.palette.inkSecondary} />
                    <View style={styles.fileHeaderText}>
                      <Text variant="subheading" numberOfLines={1}>
                        {item.fileName}
                      </Text>
                      <Text variant="caption" color="muted">
                        {item.pageCount ?? '…'} pages (server-verified)
                      </Text>
                    </View>
                    {saved ? <StatusBadge label="Options saved" tone="success" /> : null}
                    <IconButton icon="close" label="Remove document" tone="danger" onPress={() => setRemovalTarget(item.fileId)} />
                  </View>

                  <Text variant="caption" weight="600" style={styles.sectionLabel}>
                    SIDES
                  </Text>
                  <View style={styles.chipWrap}>
                    <SelectionChip label="Single-sided" value="SINGLE" selected={spec?.sides === 'SINGLE'} onSelect={value => updateSpec(item.fileId, {sides: value})} />
                    <SelectionChip label="Double-sided" value="DOUBLE" selected={spec?.sides === 'DOUBLE'} onSelect={value => updateSpec(item.fileId, {sides: value})} />
                  </View>

                  <Text variant="caption" weight="600" style={styles.sectionLabel}>
                    PAGES PER SHEET
                  </Text>
                  <View style={styles.chipWrap}>
                    {PAGES_PER_SHEET.map(count => (
                      <SelectionChip
                        key={count}
                        label={`${count}×`}
                        value={String(count) as `${number}`}
                        selected={spec?.pagesPerSheet === count}
                        onSelect={() => updateSpec(item.fileId, {pagesPerSheet: count})}
                      />
                    ))}
                  </View>

                  <Text variant="caption" weight="600" style={styles.sectionLabel}>
                    PAPER SIZE
                  </Text>
                  <View style={styles.chipWrap}>
                    {PAPER_SIZES.map(size => (
                      <SelectionChip key={size} label={size.toUpperCase()} value={size} selected={spec?.paperSize === size} onSelect={value => updateSpec(item.fileId, {paperSize: value})} />
                    ))}
                  </View>

                  <Text variant="caption" weight="600" style={styles.sectionLabel}>
                    COPIES
                  </Text>
                  <View style={styles.copiesRow}>
                    <IconButton icon="remove" label="One fewer copy" onPress={() => updateSpec(item.fileId, {copies: Math.max(1, (spec?.copies ?? 1) - 1)})} />
                    <Text variant="subheading" style={styles.copiesValue}>
                      {spec?.copies ?? 1}
                    </Text>
                    <IconButton icon="add" label="One more copy" onPress={() => updateSpec(item.fileId, {copies: Math.min(100, (spec?.copies ?? 1) + 1)})} />
                  </View>

                  <Text variant="caption" weight="600" style={styles.sectionLabel}>
                    COLOR PAGES (mixed printing)
                  </Text>
                  <View style={styles.chipWrap}>
                    <Button label="Add range" variant="secondary" onPress={() => openColorDialog(item.fileId)} block={false} />
                    {colorPages.length > 0 ? (
                      <Button label="Clear color pages" variant="ghost" onPress={() => clearColorPages(item.fileId)} block={false} />
                    ) : null}
                  </View>
                  {colorPages.length > 0 ? (
                <Text variant="caption" color="secondary" style={styles.colorSummary}>
                  Color: {colorPages.length} of {item.pageCount ?? '?'} pages. All other pages print black & white.
                </Text>
              ) : (
                <Text variant="caption" color="muted" style={styles.colorSummary}>
                  All pages black & white.
                </Text>
              )}
              {result ? (
                <View style={styles.pageModes}>
                  <Text variant="caption" color="muted">
                    Server-verified page modes: {result.pageModes.filter(mode => mode.mode === 'color').length} color,{' '}
                    {result.pageModes.filter(mode => mode.mode === 'bw').length} B&W,{' '}
                    {result.pageModes.filter(mode => mode.mode === 'skip').length} skipped.
                  </Text>
                </View>
              ) : null}

                  <Divider />
                  <Button
                    label={saved ? 'Re-save options' : 'Save options'}
                    onPress={() => sendSpec(item.fileId)}
                    loading={saving === item.fileId}
                  />
                </Card>
              );
            }}
          />
        )}
      </View>

      {colorDialogFor !== null ? (
        <Card style={styles.rangeDialogCard} elevation="high">
          <Text variant="heading">Add color pages</Text>
          <View style={styles.rangeInputs}>
            <View style={styles.rangeInput}>
              <TextInput label="From page" value={fromText} onChangeText={text => {setFromText(text); setRangeError(null);}} keyboardType="number-pad" placeholder="1" />
            </View>
            <View style={styles.rangeInput}>
              <TextInput label="To page" value={toText} onChangeText={text => {setToText(text); setRangeError(null);}} keyboardType="number-pad" placeholder={String(files.find(f => f.fileId === colorDialogFor)?.pageCount ?? 10)} error={rangeError} />
            </View>
          </View>
          <View style={styles.rangeDialogActions}>
            <Button label="Cancel" variant="secondary" onPress={() => setColorDialogFor(null)} style={{flex: 1}} />
            <Button label="Add" onPress={addColorRange} style={{flex: 1}} />
          </View>
        </Card>
      ) : null}

      <ConfirmationDialog
        visible={removalTarget !== null}
        title="Remove document?"
        message="This document will be removed from your order draft."
        confirmLabel="Remove"
        destructive
        onConfirm={() => {
          if (removalTarget) {
            removeFile(removalTarget);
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
  fileCard: {
    marginBottom: 16,
  },
  fileHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  fileHeaderText: {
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
    alignItems: 'center',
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
  colorSummary: {
    marginTop: 8,
  },
  pageModes: {
    marginTop: 8,
  },
  rangeDialogCard: {
    position: 'absolute',
    alignSelf: 'center',
    width: '92%',
    maxWidth: 420,
    top: '30%',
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
  hint: {
    marginTop: 8,
  },
  debugHidden: {
    display: 'none',
  },
});
