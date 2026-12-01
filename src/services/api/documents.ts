/**
 * Documents API — contract v1 (see API_INTEGRATION_MATRIX.md).
 * UNVERIFIED against the real Printelyx SaaS (TD-001).
 *
 * The backend is the sole authority for page counts: uploads return a
 * document in `processing` state, and `pageCount` exists only once the
 * server reports `ready`. Nothing client-side estimates a page count.
 */

import {AppError} from '../../core/errors';
import {ApiClient} from './client';
import {normalizeDocumentStatus} from '../../core/types';

export interface DocumentRecord {
  id: string;
  fileName: string;
  sizeBytes: number;
  mimeType: string;
  /** Normalized to 'unknown' for anything the client does not model. */
  status: 'uploaded' | 'processing' | 'ready' | 'failed' | 'unknown';
  /** Server-verified page count; null until the server says ready. */
  pageCount: number | null;
  uploadedAt: string;
}

function requireDocument(value: unknown): DocumentRecord {
  const doc = value as Partial<DocumentRecord> | null | undefined;
  if (!doc || typeof doc.id !== 'string' || typeof doc.fileName !== 'string') {
    throw new TypeError('Documents endpoint returned an invalid document payload');
  }
  return {
    id: doc.id,
    fileName: doc.fileName,
    sizeBytes: typeof doc.sizeBytes === 'number' ? doc.sizeBytes : 0,
    mimeType: typeof doc.mimeType === 'string' ? doc.mimeType : 'application/octet-stream',
    status: normalizeDocumentStatus(doc.status),
    pageCount: typeof doc.pageCount === 'number' ? doc.pageCount : null,
    uploadedAt: typeof doc.uploadedAt === 'string' ? doc.uploadedAt : '',
  };
}

export interface PollOptions {
  /** Total time to wait for processing to settle. Default 120s. */
  timeoutMs?: number;
  /** Delay between polls. Default 2s. */
  intervalMs?: number;
}

export const documentsApi = {
  async getDocument(client: ApiClient, documentId: string): Promise<DocumentRecord> {
    const data = await client.get<unknown>(`/documents/${encodeURIComponent(documentId)}`);
    return requireDocument(data);
  },

  async deleteDocument(client: ApiClient, documentId: string): Promise<void> {
    await client.delete<unknown>(`/documents/${encodeURIComponent(documentId)}`);
  },

  /**
   * Poll until the document settles (`ready` or `failed`) or the timeout
   * elapses. A timeout surfaces as an honest AppError('timeout') — the
   * document is NOT marked ready.
   */
  async pollDocument(
    client: ApiClient,
    documentId: string,
    options: PollOptions = {},
  ): Promise<DocumentRecord> {
    const timeoutMs = options.timeoutMs ?? 120000;
    const intervalMs = options.intervalMs ?? 2000;
    const deadline = Date.now() + timeoutMs;
    for (;;) {
      const doc = await documentsApi.getDocument(client, documentId);
      if (doc.status === 'ready' || doc.status === 'failed') {
        return doc;
      }
      if (Date.now() + intervalMs > deadline) {
        throw new AppError('timeout', 'The server did not finish processing this document in time.');
      }
      await new Promise(resolve => setTimeout(resolve, intervalMs));
    }
  },
};
