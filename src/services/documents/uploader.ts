/**
 * Multipart file upload via XMLHttpRequest — RN's fetch does not expose
 * upload progress, XHR does. Handles auth, timeout, cancellation and the
 * same error contract as the JSON client. Only used for file uploads;
 * everything else goes through the ApiClient.
 */
import {AppError} from '../../core/errors';
import {DocumentRecord, documentsApi} from '../api/documents';
import {getServices} from '../registry';
import {ApiClient} from '../api/client';

export interface UploadFileInput {
  uri: string;
  fileName: string;
  mimeType: string;
}

export interface UploadHandle {
  promise: Promise<DocumentRecord>;
  cancel(): void;
}

const UPLOAD_TIMEOUT_MS = 120000;

interface XhrLike {
  open(method: string, url: string): void;
  setRequestHeader(name: string, value: string): void;
  send(body: unknown): void;
  abort(): void;
  upload: {onprogress: ((event: {loaded: number; total: number}) => void) | null};
  onloadend: (() => void) | null;
  status: number;
  responseText?: string;
  response?: unknown;
}

function extractDocumentFromResponse(status: number, body: unknown): DocumentRecord {
  let parsed: unknown;
  try {
    parsed = typeof body === 'string' ? JSON.parse(body) : body;
  } catch {
    throw new AppError('api', `The server returned an invalid response (${status}).`, {status});
  }
  if (status >= 200 && status < 300) {
    const doc = parsed as Partial<DocumentRecord> | null;
    if (!doc || typeof doc.id !== 'string') {
      throw new AppError('api', 'The upload response did not contain a document.', {status});
    }
    return {
      id: doc.id,
      fileName: typeof doc.fileName === 'string' ? doc.fileName : '',
      sizeBytes: typeof doc.sizeBytes === 'number' ? doc.sizeBytes : 0,
      mimeType: typeof doc.mimeType === 'string' ? doc.mimeType : 'application/octet-stream',
      status:
        doc.status === 'ready' || doc.status === 'processing' || doc.status === 'failed' || doc.status === 'uploaded'
          ? doc.status
          : 'processing',
      pageCount: typeof doc.pageCount === 'number' ? doc.pageCount : null,
      uploadedAt: typeof doc.uploadedAt === 'string' ? doc.uploadedAt : '',
    };
  }
  const error = (parsed as {error?: {message?: unknown}} | null)?.error;
  const message = typeof error?.message === 'string' ? error.message : `Upload failed (${status}).`;
  throw new AppError(status >= 500 ? 'server' : 'api', message, {status});
}

/**
 * Upload a single file to `/documents`. `client` supplies base URL and
 * auth; `onProgress` receives 0..1 while uploading.
 */
export function uploadDocument(
  client: ApiClient,
  file: UploadFileInput,
  onProgress?: (fraction: number) => void,
): UploadHandle {
  let xhr: XhrLike | null = null;
  let cancelled = false;
  const promise = (async (): Promise<DocumentRecord> => {
    const headers = await client.getAuthHeaders();
    if (cancelled) {
      throw new AppError('api', 'Upload cancelled.');
    }
    const url = `${client.getBaseUrl()}/documents`;
    return new Promise<DocumentRecord>((resolve, reject) => {
      const request = new XMLHttpRequest() as unknown as XhrLike;
      xhr = request;
      const timer = setTimeout(() => request.abort(), UPLOAD_TIMEOUT_MS);
      request.open('POST', url);
      for (const [name, value] of Object.entries(headers)) {
        request.setRequestHeader(name, value);
      }
      request.setRequestHeader('Accept', 'application/json');
      request.upload.onprogress = event => {
        if (event.total > 0) {
          onProgress?.(event.loaded / event.total);
        }
      };
      request.onloadend = () => {
        clearTimeout(timer);
        try {
          const body = request.responseText ?? request.response;
          const doc = extractDocumentFromResponse(request.status, body);
          resolve(doc);
        } catch (e) {
          reject(e);
        }
      };
      const form = new FormData();
      form.append('file', {uri: file.uri, name: file.fileName, type: file.mimeType} as never);
      request.send(form);
    });
  })();
  return {
    promise,
    cancel() {
      cancelled = true;
      xhr?.abort();
    },
  };
}

/** Upload, then poll until the server settles page processing. */
export async function uploadAndProcessDocument(
  client: ApiClient,
  file: UploadFileInput,
  onProgress?: (fraction: number) => void,
): Promise<DocumentRecord> {
  const uploaded = await uploadDocument(client, file, onProgress).promise;
  if (uploaded.status === 'ready' || uploaded.status === 'failed') {
    return uploaded;
  }
  return documentsApi.pollDocument(client, uploaded.id);
}

/** Convenience: resolve the registered API client for uploads. */
export function getUploadClient(): ApiClient {
  return getServices().api;
}
