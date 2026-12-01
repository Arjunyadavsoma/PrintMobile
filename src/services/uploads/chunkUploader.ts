/**
 * Resumable chunked upload transport — the REAL SaaS pipeline (Phase 14.5).
 * Source: /api/v1/s/[slug]/uploads/init | chunk | status | complete.
 *
 * - init declares filename/mimeType/sizeBytes and (re)uses the draft order.
 * - Chunks are RAW BYTES with `?uploadId&index&checksum=<sha256hex>` (2 MiB);
 *   the checksum is computed over the decoded chunk bytes (verified server-side).
 * - Missing chunks are discovered via the session status endpoint and re-sent.
 * - complete(wait) returns the server-processed status; page counts come ONLY
 *   from the server (never estimated client-side).
 */
import RNFS from 'react-native-fs';
import {sha256} from 'js-sha256';
import {AppError, toAppError} from '../../core/errors';
import {base64ToBytes} from '../../core/base64';
import {ApiClient} from '../api/client';
import {ordersApi, UploadInitResult} from '../api/saas/ordersApi';

export interface UploadProgress {
  uploadedBytes: number;
  totalBytes: number;
}

export interface UploadResult {
  init: UploadInitResult;
  fileId: string;
  /** Final server-side file status: 'ready' | 'failed' | other PrintFile status. */
  status: string;
  failReason: string | null;
}

interface SaasEnvelopeLike {
  success?: boolean;
  data?: unknown;
  error?: {code?: string; message?: string};
}

/** Read one chunk of a local file as base64 (bounded memory). */
async function readChunkBase64(filePath: string, offset: number, length: number): Promise<string> {
  return RNFS.read(filePath, length, offset, 'base64');
}

function chunkChecksum(chunkBase64: string): string {
  return sha256(base64ToBytes(chunkBase64));
}

/** PUT a raw-bytes chunk with the SaaS checksum contract. */
async function putChunk(
  client: ApiClient,
  slug: string,
  uploadId: string,
  index: number,
  chunkBase64: string,
): Promise<void> {
  const url = `${client.getBaseUrl()}/api/v1/s/${encodeURIComponent(slug)}/uploads/chunk?uploadId=${encodeURIComponent(
    uploadId,
  )}&index=${index}&checksum=${chunkChecksum(chunkBase64)}`;
  const headers = await client.getAuthHeaders();
  const response = await fetch(url, {
    method: 'PUT',
    headers: {...headers, 'Content-Type': 'application/octet-stream'},
    // React Native sends data-URI bodies as the decoded binary bytes.
    body: `data:application/octet-stream;base64,${chunkBase64}`,
  });
  const body = (await response.json().catch(() => null)) as SaasEnvelopeLike | null;
  if (!response.ok || body?.success !== true) {
    throw new AppError('api', body?.error?.message ?? `Chunk upload failed (${response.status}).`, {
      status: response.status,
      code: body?.error?.code,
    });
  }
}

export async function uploadFileResumable(options: {
  client: ApiClient;
  slug: string;
  filePath: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  orderId?: string;
  orderToken?: string;
  onProgress?: (progress: UploadProgress) => void;
}): Promise<UploadResult> {
  const {client, slug, filePath, fileName, mimeType, sizeBytes, onProgress} = options;
  const init = await ordersApi.initUpload(client, slug, {
    filename: fileName,
    mimeType,
    sizeBytes,
    orderId: options.orderId,
    orderToken: options.orderToken,
  });
  const chunkSize = init.chunkSize > 0 ? init.chunkSize : 2 * 1024 * 1024;
  const totalChunks = Math.max(1, Math.ceil(sizeBytes / chunkSize));
  let uploadedBytes = 0;

  for (let index = 0; index < totalChunks; index += 1) {
    const offset = index * chunkSize;
    const length = Math.min(chunkSize, sizeBytes - offset);
    const chunk = await readChunkBase64(filePath, offset, length);
    await putChunkWithRetry(client, slug, init.uploadId, index, () => readChunkBase64(filePath, offset, length), chunk);
    uploadedBytes = Math.min(sizeBytes, (index + 1) * chunkSize);
    onProgress?.({uploadedBytes, totalBytes: sizeBytes});
  }

  // Gap recovery: re-send anything the server reports missing (idempotent).
  const status = await ordersApi.uploadSessionStatus(client, slug, init.uploadId);
  for (const index of status.missingChunks) {
    const offset = index * chunkSize;
    const length = Math.min(chunkSize, Math.max(0, sizeBytes - offset));
    if (length <= 0) {
      break;
    }
    await putChunkWithRetry(client, slug, init.uploadId, index, () => readChunkBase64(filePath, offset, length));
  }

  // Wait for server-side processing (page count extraction) — the status is
  // the server's, never a client estimate.
  const completed = await ordersApi.completeUpload(client, slug, {uploadId: init.uploadId, wait: true});
  if (completed.status === 'failed') {
    throw new AppError('api', completed.failReason ?? 'The server could not process this file.', {code: 'PROCESSING_FAILED'});
  }
  return {
    init,
    fileId: completed.fileId,
    status: completed.status,
    failReason: completed.failReason ?? null,
  };
}

/** One bounded retry: re-read the chunk (fresh bytes) and re-send. */
async function putChunkWithRetry(
  client: ApiClient,
  slug: string,
  uploadId: string,
  index: number,
  reRead: () => Promise<string>,
  firstChunk?: string,
): Promise<void> {
  try {
    await putChunk(client, slug, uploadId, index, firstChunk ?? (await reRead()));
  } catch (e) {
    const err = toAppError(e);
    if (err.code !== 'CHECKSUM_MISMATCH' && err.kind !== 'network' && err.kind !== 'timeout') {
      throw err; // CHUNK_CONFLICT / UPLOAD_EXPIRED / FILE_TOO_LARGE are not retried blind
    }
    const fresh = await reRead();
    await putChunk(client, slug, uploadId, index, fresh);
  }
}
