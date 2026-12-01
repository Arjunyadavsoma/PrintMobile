/**
 * Document upload (real chunked pipeline, Phase 14.5): the first
 * uploads/init creates the DRAFT order + token; chunks are checksummed
 * (SHA-256, server-verified); processing and PAGE COUNTS come only from
 * the server. needs_review files (page count not auto-extractable) are
 * shown as such — never silently "fixed".
 */
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {FlatList, StyleSheet, View} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import DocumentPicker from 'react-native-document-picker';
import {launchCamera} from 'react-native-image-picker';
import {
  Button,
  Card,
  Divider,
  EmptyState,
  IconButton,
  ProgressBar,
  Screen,
  StatusBadge,
  Text,
  TopAppBar,
  useTheme,
} from '../../design-system';
import {toAppError} from '../../core/errors';
import {validateUploadFile} from '../../core/uploadValidation';
import {getServices} from '../../services/registry';
import {uploadFileResumable} from '../../services/uploads/chunkUploader';
import {ordersApi} from '../../services/api/saas/ordersApi';
import {useOrderDraftStore, allFilesReady, anyFilePending, DraftFile} from '../../stores/orderDraft';
import type {NativeStackScreenProps} from '@react-navigation/native-stack';
import {ConsumerStackParamList} from '../../navigation/types';

type Props = NativeStackScreenProps<ConsumerStackParamList, 'DocumentUpload'>;

interface PickedFile {
  uri: string;
  name: string;
  size: number;
  type: string;
}

function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${Math.round(bytes / 1024)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function DocumentUploadScreen({navigation, route}: Props) {
  const theme = useTheme();
  const slug = route.params?.slug ?? '';
  const setSlug = useOrderDraftStore(s => s.setSlug);
  const attachInit = useOrderDraftStore(s => s.attachInit);
  const files = useOrderDraftStore(s => s.files);
  const addFile = useOrderDraftStore(s => s.addFile);
  const removeFile = useOrderDraftStore(s => s.removeFile);
  const updateFile = useOrderDraftStore(s => s.updateFile);
  const [banner, setBanner] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const pending = useMemo(() => anyFilePending(files), [files]);
  const canContinue = useMemo(() => allFilesReady(files), [files]);
  const inFlight = useRef<Set<string>>(new Set());

  useEffect(() => {
    setSlug(slug);
  }, [setSlug, slug]);

  const processFile = useCallback(
    async (file: PickedFile) => {
      const issue = validateUploadFile(file.name, file.size);
      if (issue !== null) {
        setBanner(issue);
        return;
      }
      const draft = useOrderDraftStore.getState();
      const placeholderId = `local-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
      addFile({
        fileId: placeholderId,
        fileName: file.name,
        sizeBytes: file.size,
        status: 'uploading',
        uploadProgress: 0,
        failReason: null,
        pageCount: null,
        localUri: file.uri,
        mimeType: file.type || 'application/octet-stream',
      });
      inFlight.current.add(placeholderId);
      setBusy(true);
      try {
        const services = getServices();
        const result = await uploadFileResumable({
          client: services.api,
          slug,
          filePath: file.uri,
          fileName: file.name,
          mimeType: file.type || 'application/octet-stream',
          sizeBytes: file.size,
          orderId: draft.orderId ?? undefined,
          orderToken: draft.orderToken ?? undefined,
          onProgress: progress =>
            updateFile(placeholderId, {
              uploadProgress: progress.totalBytes === 0 ? 1 : progress.uploadedBytes / progress.totalBytes,
            }),
        });
        attachInit(result.init.orderId, result.init.orderToken);
        removeFile(placeholderId);
        addFile({
          fileId: result.fileId,
          fileName: file.name,
          sizeBytes: file.size,
          status: result.status === 'ready' ? 'ready' : result.status === 'failed' ? 'failed' : 'needs_review',
          uploadProgress: null,
          failReason: result.failReason,
          pageCount: null,
          localUri: null,
          mimeType: file.type || 'application/octet-stream',
        });
        // Fetch the authoritative page count via the tracking payload.
        try {
          const tracked = await ordersApi.trackOrder(services.api, result.init.orderToken);
          const trackedFile = tracked.files.find(candidate => candidate.id === result.fileId);
          if (trackedFile) {
            updateFile(result.fileId, {
              pageCount: trackedFile.pageCount,
              status: trackedFile.pageCount === null ? 'needs_review' : useOrderDraftStore.getState().files.find(f => f.fileId === result.fileId)?.status === 'failed' ? 'failed' : 'ready',
            });
          }
        } catch {
          // Page count fetch failures surface as needs_review (honest).
          updateFile(result.fileId, {status: 'needs_review'});
        }
      } catch (e) {
        updateFile(placeholderId, {status: 'failed', failReason: toAppError(e).message, uploadProgress: null});
      } finally {
        inFlight.current.delete(placeholderId);
        setBusy(false);
      }
    },
    [addFile, attachInit, removeFile, slug, updateFile],
  );

  const pickDocuments = useCallback(async () => {
    setBanner(null);
    try {
      const picked = (await DocumentPicker.pick({
        allowMultiSelection: true,
        type: [DocumentPicker.types.pdf, DocumentPicker.types.images],
      })) as PickedFile[];
      for (const file of picked) {
        await processFile(file);
      }
    } catch (e) {
      const err = toAppError(e);
      if (!err.message.includes('cancel')) {
        setBanner(err.message);
      }
    }
  }, [processFile]);

  const scanWithCamera = useCallback(async () => {
    setBanner(null);
    try {
      const result = await launchCamera({mediaType: 'photo', quality: 0.9});
      const asset = result.assets?.[0];
      if (!asset?.uri) {
        return; // user cancelled
      }
      const fileName = asset.fileName ?? `scan-${Date.now()}.jpg`;
      const size = asset.fileSize ?? 0;
      const issue = validateUploadFile(fileName, size);
      if (issue !== null) {
        setBanner(issue);
        return;
      }
      await processFile({uri: asset.uri, name: fileName, size, type: asset.type ?? 'image/jpeg'});
    } catch (e) {
      setBanner(toAppError(e).message);
    }
  }, [processFile]);

  const retryFile = useCallback(
    async (file: DraftFile) => {
      if (!file.localUri) {
        setBanner('Re-select the file to retry — its local copy is no longer available.');
        return;
      }
      removeFile(file.fileId);
      await processFile({uri: file.localUri, name: file.fileName, size: file.sizeBytes, type: file.mimeType});
    },
    [processFile, removeFile],
  );

  return (
    <Screen scroll={false}>
      <TopAppBar title="Upload documents" onBack={() => navigation.goBack()} />
      <View style={styles.body}>
        <Text variant="body" color="secondary" style={styles.intro}>
          PDF, images and Office files up to 50 MB each. Page counts are verified by the shop's server after upload.
        </Text>
        <View style={styles.addActionRow}>
          <Button label="Add documents" icon="add" onPress={pickDocuments} loading={busy || pending} style={styles.addButtons} />
          <Button label="Scan" icon="photo-camera" variant="secondary" onPress={scanWithCamera} disabled={busy || pending} style={styles.addButtons} />
        </View>
        {banner ? (
          <Card elevation="none" style={[styles.bannerCard, {backgroundColor: theme.palette.semantic.dangerSoft}]}>
            <Text variant="caption" style={{color: theme.palette.semantic.danger}}>
              {banner}
            </Text>
          </Card>
        ) : null}
        <FlatList
          data={files}
          keyExtractor={file => file.fileId}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <EmptyState
              icon="upload-file"
              title="No documents yet"
              message="Add the files you want printed. The shop's server verifies every page count."
            />
          }
          renderItem={({item}) => (
            <Card style={styles.fileCard}>
              <View style={styles.fileRow}>
                <MaterialIcons name="description" size={24} color={theme.palette.inkSecondary} />
                <View style={styles.fileText}>
                  <Text variant="body" numberOfLines={1}>
                    {item.fileName}
                  </Text>
                  <Text variant="caption" color="muted">
                    {formatBytes(item.sizeBytes)}
                    {item.pageCount !== null ? ` · ${item.pageCount} pages (server-verified)` : ''}
                    {item.status === 'needs_review' ? ' · needs page-count review' : ''}
                  </Text>
                </View>
                <StatusBadge
                  label={item.status === 'needs_review' ? 'Needs review' : item.status === 'ready' ? 'Ready' : item.status === 'failed' ? 'Failed' : item.status === 'processing' ? 'Processing' : 'Uploading'}
                  tone={item.status === 'failed' ? 'danger' : item.status === 'needs_review' ? 'warning' : item.status === 'ready' ? 'success' : 'info'}
                />
                <IconButton icon="close" label="Remove document" tone="danger" onPress={() => removeFile(item.fileId)} />
              </View>
              {item.uploadProgress !== null ? <ProgressBar progress={item.uploadProgress} /> : null}
              {item.failReason ? (
                <View style={styles.errorRow}>
                  <Text variant="caption" style={{color: theme.palette.semantic.danger}}>
                    {item.failReason}
                  </Text>
                  {item.localUri ? (
                    <Button label="Retry" variant="secondary" onPress={() => retryFile(item)} block={false} />
                  ) : null}
                </View>
              ) : null}
            </Card>
          )}
        />
        <Divider />
        <Button
          label="Configure printing"
          onPress={() => navigation.navigate('PrintConfiguration', {slug})}
          disabled={!canContinue}
        />
        {!canContinue && files.length > 0 ? (
          <Text variant="caption" color="muted" align="center" style={styles.hint}>
            {pending
              ? 'Waiting for uploads and server verification…'
              : 'Files need a server-verified page count before continuing.'}
          </Text>
        ) : null}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  body: {
    flex: 1,
    marginTop: 16,
  },
  intro: {
    marginBottom: 16,
  },
  addActionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  addButtons: {
    flex: 1,
  },
  bannerCard: {
    marginTop: 12,
  },
  list: {
    paddingVertical: 16,
  },
  fileCard: {
    marginBottom: 12,
  },
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  fileText: {
    flex: 1,
  },
  errorRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginTop: 8,
  },
  hint: {
    marginTop: 8,
    marginBottom: 8,
  },
});
