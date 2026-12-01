/**
 * Order draft store: the in-progress consumer order — uploaded documents
 * each carrying their own print configuration. Pure zustand; unit tested.
 * State survives navigation within the app run (never persisted to disk:
 * a killed app restarts the draft, honestly).
 */
import {create} from 'zustand';
import {DocumentRecord} from '../services/api/documents';
import {
  DEFAULT_PRINT_CONFIGURATION,
  PrintConfiguration,
} from '../core/printConfig';

export interface DraftDocument {
  document: DocumentRecord;
  configuration: PrintConfiguration;
  /** Client-side upload state (0..1), null when not uploading. */
  uploadProgress: number | null;
  uploadError: string | null;
}

export interface OrderDraftState {
  shopId: string | null;
  documents: DraftDocument[];
  setShop(shopId: string): void;
  addDocument(document: DocumentRecord): void;
  removeDocument(documentId: string): void;
  setUploadProgress(documentId: string, progress: number | null): void;
  setUploadError(documentId: string, error: string | null): void;
  replaceDocument(document: DocumentRecord): void;
  updateConfiguration(documentId: string, patch: Partial<PrintConfiguration>): void;
  reset(): void;
}

export const useOrderDraftStore = create<OrderDraftState>()(set => ({
  shopId: null,
  documents: [],

  setShop(shopId) {
    set(state => (state.shopId === shopId ? state : {shopId, documents: []}));
  },

  addDocument(document) {
    set(state => ({
      documents: [
        ...state.documents,
        {document, configuration: {...DEFAULT_PRINT_CONFIGURATION}, uploadProgress: null, uploadError: null},
      ],
    }));
  },

  removeDocument(documentId) {
    set(state => ({documents: state.documents.filter(entry => entry.document.id !== documentId)}));
  },

  setUploadProgress(documentId, progress) {
    set(state => ({
      documents: state.documents.map(entry =>
        entry.document.id === documentId ? {...entry, uploadProgress: progress, uploadError: null} : entry,
      ),
    }));
  },

  setUploadError(documentId, error) {
    set(state => ({
      documents: state.documents.map(entry =>
        entry.document.id === documentId ? {...entry, uploadError: error, uploadProgress: null} : entry,
      ),
    }));
  },

  replaceDocument(document) {
    set(state => ({
      documents: state.documents.map(entry =>
        entry.document.id === document.id ? {...entry, document} : entry,
      ),
    }));
  },

  updateConfiguration(documentId, patch) {
    set(state => ({
      documents: state.documents.map(entry =>
        entry.document.id === documentId
          ? {...entry, configuration: {...entry.configuration, ...patch}}
          : entry,
      ),
    }));
  },

  reset() {
    set({shopId: null, documents: []});
  },
}));

/** All documents settled server-side with verified page counts? */
export function allDocumentsReady(documents: DraftDocument[]): boolean {
  return (
    documents.length > 0 &&
    documents.every(
      entry => entry.document.status === 'ready' && entry.document.pageCount !== null && !entry.uploadError,
    )
  );
}

/** Any document still uploading or processing? */
export function anyDocumentPending(documents: DraftDocument[]): boolean {
  return documents.some(
    entry => entry.uploadProgress !== null || entry.document.status === 'processing' || entry.document.status === 'uploaded',
  );
}
