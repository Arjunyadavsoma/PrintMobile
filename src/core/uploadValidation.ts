/**
 * Upload file validation — the REAL SaaS limits (Phase 14.5).
 * Source: printshop-saas src/lib/pipeline/upload-sessions.ts and the
 * uploads/init route: MAX_FILE_BYTES 50 MB, MAX_ORDER_BYTES 200 MB,
 * supported types PDF, JPG, PNG, WEBP, HEIC, DOCX, DOC, PPTX, XLSX.
 * The server re-validates (magic bytes included); these are the client gates.
 */

export const MAX_FILE_BYTES = 50 * 1024 * 1024;
export const MAX_ORDER_BYTES = 200 * 1024 * 1024;

export const ALLOWED_UPLOAD_EXTENSIONS = [
  'pdf',
  'jpg',
  'jpeg',
  'png',
  'webp',
  'heic',
  'docx',
  'doc',
  'pptx',
  'xlsx',
] as const;

/** Returns a user-facing issue string, or null when the file is accepted. */
export function validateUploadFile(fileName: string, sizeBytes: number): string | null {
  const extension = fileName.split('.').pop()?.toLowerCase() ?? '';
  if (!ALLOWED_UPLOAD_EXTENSIONS.includes(extension as never)) {
    return `"${fileName}": supported types are PDF, JPG, PNG, WEBP, HEIC, DOC, DOCX, PPTX and XLSX.`;
  }
  if (sizeBytes <= 0) {
    return `"${fileName}" appears to be empty.`;
  }
  if (sizeBytes > MAX_FILE_BYTES) {
    return `"${fileName}" is larger than the 50 MB per-file limit.`;
  }
  return null;
}

/** Pre-flight check for the whole order (200 MB, verified server-side too). */
export function exceedsOrderBudget(currentOrderBytes: number, fileBytes: number): boolean {
  return currentOrderBytes + fileBytes > MAX_ORDER_BYTES;
}
