/**
 * Document upload (B4): native file picker, per-file upload state
 * (progress, processing, page count), validation, retry and removal.
 * Page counts come only from the backend — never estimated.
 */
import React, {useCallback, useEffect, useMemo, useRef, useState} from 'react';
import {FlatList, StyleSheet, View} from 'react-native';
import MaterialIcons from 'react-native-vector-icons/MaterialIcons';
import DocumentPicker from 'react-native-document-picker';
import {launchCamera} from 'react-native-image-picker';
import {validateUploadFile} from '../../core/uploadValidation';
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
import {useOrderDraftStore, allDocumentsReady, anyDocumentPending} from '../../stores/orderDraft';
import {uploadAndProcessDocument, getUploadClient} from '../../services/documents/uploader';
import {documentsApi} from '../../services/api/documents';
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
  const shopId = route.params?.slug ?? '';
  const setShop = useOrderDraftStore(s => s.setShop);
  const documents = useOrderDraftStore(s => s.documents);
  const addDocument = useOrderDraftStore(s => s.addDocument);
  const removeDocument = useOrderDraftStore(s => s.removeDocument);
  const setUploadProgress = useOrderDraftStore(s => s.setUploadProgress);
  const setUploadError = useOrderDraftStore(s => s.setUploadError);
  const [pickerError, setPickerError] = useState<string | null>(null);
  const pending = useMemo(() => anyDocumentPending(documents), [documents]);
  const canContinue = useMemo(() => allDocumentsReady(documents), [documents]);
  const inFlightUploads = useRef<Set<string>>(new Set());

  useEffect(() => {
    setShop(shopId);
  }, [setShop, shopId]);

  const processFile = useCallback(
    async (file: PickedFile) => {
      const placeholderId = `local-${file.name}-${file.size}-${Date.now()}`;
      addDocument({
        id: placeholderId,
        fileName: file.name,
        sizeBytes: file.size,
        mimeType: file.type || 'application/octet-stream',
        status: 'uploaded',
        pageCount: null,
        uploadedAt: new Date().toISOString(),
      });
      inFlightUploads.current.add(placeholderId);
      setUploadProgress(placeholderId, 0);
      try {
        const client = getUploadClient();
        const uploaded = await uploadAndProcessDocument(
          client,
          {uri: file.uri, fileName: file.name, mimeType: file.type || 'application/octet-stream'},
          fraction => setUploadProgress(placeholderId, fraction),
        );
        inFlightUploads.current.delete(placeholderId);
        setUploadProgress(placeholderId, null);
        // Replace the local placeholder with the server record.
        removeDocument(placeholderId);
        addDocument(uploaded);
      } catch (e) {
        inFlightUploads.current.delete(placeholderId);
        const err = toAppError(e);
        setUploadProgress(placeholderId, null);
        setUploadError(placeholderId, err.message);
      }
    },
    [addDocument, removeDocument, setUploadError, setUploadProgress],
  );

  const scanWithCamera = useCallback(async () => {
    setPickerError(null);
    try {
      const result = await launchCamera({mediaType: 'photo', quality: 0.9});
      const asset = result.assets?.[0];
      if (!asset?.uri) {
        return; // user cancelled
      }
      const fileName = asset.fileName ?? `scan-${Date.now()}.jpg`;
      const size = asset.fileSize ?? 0;
      const issue = validateUploadFile(fileName, size, asset.type);
      if (issue !== null) {
        setPickerError(issue);
        return;
      }
      await processFile({uri: asset.uri, name: fileName, size, type: asset.type ?? 'image/jpeg'});
    } catch (e) {
      setPickerError(toAppError(e).message);
    }
  }, [processFile]);

  const noop = () => undefined;
  void noop;

  const pickDocuments = useCallback(async () => {
    setPickerError(null);
    try {
      const picked = (await DocumentPicker.pick({
        allowMultiSelection: true,
        type: [DocumentPicker.types.pdf, DocumentPicker.types.images],
      })) as PickedFile[];
      for (const file of picked) {
        const issue = validateUploadFile(file.name, file.size, file.type);
        if (issue !== null) {
          setPickerError(issue);
          continue;
        }
        await processFile(file);
      }
    } catch (e) {
      const err = toAppError(e);
      if (err.message.includes('cancel')) {
        return; // user cancelled the picker — not an error
      }
      setPickerError(err.message);
    }
  }, [processFile]);

  const retryDocument = useCallback(
    async (documentId: string) => {
      // Retrying requires re-picking the file (its local URI is not kept).
      setUploadError(documentId, null);
      try {
        const picked = (await DocumentPicker.pick({
          type: [DocumentPicker.types.pdf, DocumentPicker.types.images],
        })) as PickedFile[];
        const file = picked[0];
        if (!file) {
          return;
        }
        removeDocument(documentId);
        await processFile(file);
      } catch {
        // user cancelled the picker
      }
    },
    [processFile, removeDocument, setUploadError],
  );

  const deleteDocument = useCallback(
    async (documentId: string) => {
      // Server-side delete when the document has a real id.
      if (!documentId.startsWith('local-')) {
        try {
          const services = getUploadClient();
          await documentsApi.deleteDocument(services, documentId);
        } catch {
          // The local draft entry is removed regardless; the server record
          // expires on its own retention policy.
        }
      }
      removeDocument(documentId);
    },
    [removeDocument],
  );

  return (
    <Screen scroll={false}>
      <TopAppBar title="Upload documents" onBack={() => navigation.goBack()} />
      <View style={styles.body}>
        <Text variant="body" color="secondary" style={styles.intro}>
          Add PDFs or photos. Page counts are verified by the print shop's server after upload.
        </Text>
        <View style={styles.addActionRow}>
          <Button label="Add documents" icon="add" onPress={pickDocuments} loading={pending} style={styles.addButtons} />
          <Button label="Scan" icon="photo-camera" variant="secondary" onPress={scanWithCamera} disabled={pending} style={styles.addButtons} />
        </View>
        {pickerError ? (
          <Card elevation="none" style={[styles.errorCard, {backgroundColor: theme.palette.semantic.dangerSoft}]}>
            <Text variant="caption" style={{color: theme.palette.semantic.danger}}>
              {pickerError}
            </Text>
          </Card>
        ) : null}
        <FlatList
          data={documents}
          keyExtractor={entry => entry.document.id}
          contentContainerStyle={styles.list}
          ListEmptyComponent={
            <EmptyState
              icon="upload-file"
              title="No documents yet"
              message="Add the files you want printed. You can configure pages, paper and color next."
            />
          }
          renderItem={({item}) => {
            const doc = item.document;
            const statusBadge = () => {
              if (item.uploadError) {
                return <StatusBadge label="Failed" tone="danger" />;
              }
              if (item.uploadProgress !== null) {
                return <StatusBadge label="Uploading" tone="info" />;
              }
              if (doc.status === 'processing') {
                return <StatusBadge label="Processing" tone="warning" />;
              }
              if (doc.status === 'ready') {
                return <StatusBadge label="Ready" tone="success" />;
              }
              if (doc.status === 'failed') {
                return <StatusBadge label="Failed" tone="danger" />;
              }
              return <StatusBadge label={doc.status} tone="neutral" />;
            };
            return (
              <Card style={styles.fileCard}>
                <View style={styles.fileRow}>
                  <MaterialIcons name="description" size={24} color={theme.palette.inkSecondary} />
                  <View style={styles.fileText}>
                    <Text variant="body" numberOfLines={1}>
                      {doc.fileName}
                    </Text>
                    <Text variant="caption" color="muted">
                      {formatBytes(doc.sizeBytes)}
                      {doc.pageCount !== null ? ` · ${doc.pageCount} pages (server-verified)` : ''}
                    </Text>
                  </View>
                  {statusBadge()}
                  <IconButton icon="close" label="Remove document" tone="danger" onPress={() => deleteDocument(doc.id)} />
                </View>
                {item.uploadProgress !== null ? <ProgressBar progress={item.uploadProgress} /> : null}
                {item.uploadError ? (
                  <View style={styles.errorRow}>
                    <Text variant="caption" style={{color: theme.palette.semantic.danger}}>
                      {item.uploadError}
                    </Text>
                    <Button label="Retry" variant="secondary" onPress={() => retryDocument(doc.id)} block={false} />
                  </View>
                ) : null}
                {doc.status === 'processing' ? (
                  <Text variant="caption" color="muted" style={styles.processing}>
                    Verifying page count with the server…
                  </Text>
                ) : null}
              </Card>
            );
          }}
        />
        <Divider />
        <Button
          label="Configure printing"
          onPress={() => navigation.navigate('PrintConfiguration', {slug: shopId})}
          disabled={!canContinue}
        />
        {!canContinue && documents.length > 0 ? (
          <Text variant="caption" color="muted" align="center" style={styles.hint}>
            {pending ? 'Waiting for uploads and page verification…' : 'Every document needs a verified page count before continuing.'}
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
  addActionRow: {
    flexDirection: 'row',
    gap: 12,
  },
  addButtons: {
    flex: 1,
  },
  intro: {
    marginBottom: 16,
  },
  errorCard: {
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
  processing: {
    marginTop: 8,
  },
  hint: {
    marginTop: 8,
    marginBottom: 8,
  },
});
