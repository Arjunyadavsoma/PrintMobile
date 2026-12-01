/**
 * Order draft store — the REAL guest flow (Phase 14.5): the first
 * `uploads/init` creates a DRAFT order server-side and returns the order
 * token that authorizes every later call (specs, quote, place). The draft
 * lives in memory only; the server owns all state.
 */
import {create} from 'zustand';

export type DraftFileStatus = 'uploading' | 'processing' | 'ready' | 'needs_review' | 'failed';

export interface DraftFile {
  fileId: string;
  fileName: string;
  sizeBytes: number;
  status: DraftFileStatus;
  /**
   * The print spec the user is choosing for this file (in-memory only until
   * Phase 14.6 sends it via PUT /s/[slug]/specs — the server owns the real
   * spec and pricing).
   */
  spec?: import('../services/api/saas/ordersApi').PrintSpecInput | null;
  /** Upload progress 0..1 (null when not uploading). */
  uploadProgress: number | null;
  failReason: string | null;
  pageCount: number | null;
  /** Local URI kept only for in-session retry. */
  localUri: string | null;
  mimeType: string;
}

export interface OrderDraftState {
  slug: string | null;
  orderId: string | null;
  orderToken: string | null;
  files: DraftFile[];
  setSlug(slug: string): void;
  attachInit(orderId: string, orderToken: string): void;
  addFile(file: DraftFile): void;
  updateFile(fileId: string, patch: Partial<DraftFile>): void;
  /** Merge a partial print spec into a file's draft spec. */
  updateSpec(fileId: string, patch: Partial<DraftFile['spec']>): void;
  removeFile(fileId: string): void;
  reset(): void;
}

/** Default spec shape (paperType default verified in the specs route). */
const DEFAULT_SPEC = {
  copies: 1,
  sides: 'SINGLE' as const,
  pagesPerSheet: 1 as const,
  paperSize: 'a4',
  paperType: 'PLAIN',
  collate: true,
  colorPages: [] as number[],
  skipPages: [] as number[],
  pageRangeText: '',
};

export const useOrderDraftStore = create<OrderDraftState>()(set => ({
  slug: null,
  orderId: null,
  orderToken: null,
  files: [],

  setSlug(slug) {
    set(state => (state.slug === slug ? state : {slug, orderId: null, orderToken: null, files: []}));
  },

  attachInit(orderId, orderToken) {
    set({orderId, orderToken});
  },

  addFile(file) {
    set(state => ({files: [...state.files, {spec: null, ...file}]}));
  },

  updateFile(fileId, patch) {
    set(state => ({
      files: state.files.map(file => (file.fileId === fileId ? {...file, ...patch} : file)),
    }));
  },

  updateSpec(fileId, patch) {
    set(state => ({
      files: state.files.map(file =>
        file.fileId === fileId
          ? {...file, spec: {...(file.spec ?? DEFAULT_SPEC), ...patch} as DraftFile['spec']}
          : file,
      ),
    }));
  },

  removeFile(fileId) {
    set(state => ({files: state.files.filter(file => file.fileId !== fileId)}));
  },

  reset() {
    set({slug: null, orderId: null, orderToken: null, files: []});
  },
}));

/** All files server-processed with authoritative page counts? */
export function allFilesReady(files: DraftFile[]): boolean {
  return (
    files.length > 0 &&
    files.every(file => (file.status === 'ready' || file.status === 'needs_review') && file.pageCount !== null && file.pageCount > 0)
  );
}

/** Any file still uploading or processing? */
export function anyFilePending(files: DraftFile[]): boolean {
  return files.some(file => file.status === 'uploading' || file.status === 'processing');
}
