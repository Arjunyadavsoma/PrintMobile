/**
 * Upload file validation — pure logic, unit tested.
 * The server re-validates; these are the client-side product limits.
 */

export const MAX_UPLOAD_BYTES = 25 * 1024 * 1024;
export const ALLOWED_UPLOAD_EXTENSIONS = ['pdf', 'jpg', 'jpeg', 'png'] as const;

/** Returns a user-facing issue string, or null when the file is accepted. */
export function validateUploadFile(fileName: string, sizeBytes: number, mimeType?: string): string | null {
  const extension = fileName.split('.').pop()?.toLowerCase() ?? '';
  if (!ALLOWED_UPLOAD_EXTENSIONS.includes(extension as never)) {
    return `"${fileName}": only PDF, JPG and PNG files are supported.`;
  }
  if (sizeBytes > MAX_UPLOAD_BYTES) {
    return `"${fileName}" is larger than the 25 MB limit.`;
  }
  if (sizeBytes <= 0) {
    return `"${fileName}" appears to be empty.`;
  }
  if (mimeType !== undefined && mimeType !== '' && !mimeType.startsWith('image/') && mimeType !== 'application/pdf') {
    return `"${fileName}": only PDF and image files are supported.`;
  }
  return null;
}
