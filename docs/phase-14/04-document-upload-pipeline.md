# Phase 14.5 — Document Upload Pipeline (real SaaS)

Verified against `printshop-saas` src/app/api/v1/s/[slug]/uploads/** and
src/lib/pipeline/** (upload-sessions.ts, process.ts, normalize.ts).

## The real pipeline (implemented)

```
validate client-side (REAL limits: 50 MB/file, 200 MB/order,
  types pdf jpg jpeg png webp heic docx doc pptx xlsx)
  → POST /api/v1/s/[slug]/uploads/init {filename, mimeType, sizeBytes, orderId?, orderToken?}
      → {orderId, orderToken (128-bit hex, creates the DRAFT order), fileId, uploadId, chunkSize 2 MiB}
  → PUT …/uploads/chunk?uploadId&index&checksum=<sha256hex>  (RAW BYTES; one bounded retry on
      CHECKSUM_MISMATCH / network; CHUNK_CONFLICT surfaces honestly)
  → GET …/uploads/status → re-send missingChunks (idempotent by index+checksum)
  → POST …/uploads/complete {uploadId, wait: true} → server-processed status
  → GET /api/v1/o/[orderToken] → authoritative pageCount per file
```

- Progress is real chunk progress (no multipart anywhere).
- Page counts are **server-only** (`auto_extracted | customer_declared |
  shopkeeper_confirmed | placeholder`); a file whose count could not be
  extracted stays `needs_review` and blocks pricing — never a placeholder.
- Camera capture reuses the same pipeline (image/jpeg is in the real allowlist).
- Retry keeps the local URI in-memory (session-scoped); restart re-picks the file.

## Security (verified)

- Chunks are checksummed end-to-end (server re-verifies SHA-256).
- Storage is server-issued and presigned; no client credentials.
- Magic-byte TYPE_MISMATCH, SIZE_MISMATCH and 200 MB order budget enforced server-side.

## Tests

`tests/core/uploadValidation.test.ts` (real limits/types), `tests/core/base64.test.ts`
(decode vectors, 2 MiB round-trip, checksum equality), `tests/stores/orderDraft.test.ts`
(draft lifecycle), `tests/services/api/saasContract.test.ts` (init/chunk-query paths).
