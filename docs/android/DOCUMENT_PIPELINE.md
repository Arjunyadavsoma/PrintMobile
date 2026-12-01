# Document Pipeline

## 1. Flow (implemented)

```
User picks files (SAF picker: PDF/JPG/PNG, ≤ 25 MB client-side)
  → XHR multipart upload → POST /documents          (progress 0..1)
  → server responds: DocumentRecord { status: processing, pageCount: null }
  → client polls GET /documents/{id} (2s interval, 120s budget)
      → status ready  → pageCount is server-verified, configuration unlocked
      → status failed → shown as failure, retry offered
      → timeout      → honest AppError('timeout'), never marked ready
```

## 2. Authority rules (brief §5)

- **The backend is the sole authority for page counts.** The client never
  estimates pages from file size or type; configuration is unlocked only by
  a server-reported `pageCount`.
- Uploads re-validate server-side (type, size, malware scanning per the
  SaaS's own pipeline).
- Failures and cancellations surface honestly: per-file error strings,
  retry by re-picking the file, removal always available.

## 3. Implementation map

| Piece | File |
|---|---|
| Picker + validation + upload queue UI | `src/screens/consumer/DocumentUploadScreen.tsx` |
| XHR multipart upload w/ progress, cancel, 120s timeout | `src/services/documents/uploader.ts` |
| Document contract types + polling | `src/services/api/documents.ts` |
| Draft store (documents + per-document configuration) | `src/stores/orderDraft.ts` |
| Pure configuration logic (ranges, classification) | `src/core/printConfig.ts` |
| Quote request (server-authoritative pricing) | `src/services/api/pricing.ts` |

## 4. Print configuration semantics

- Ranges are 1-based inclusive (`2–5` = pages 2,3,4,5), integer-only.
  `parseRange` rejects decimals, zero, negatives and `from > to`.
- Validation (`validateRanges`) flags: `invalid`, `out-of-bounds`
  (against the server page count), `overlap` (every overlapping pair).
- Mixed color mode: pages in color ranges print color; **unlisted pages
  default to B&W** (documented product decision).
- Optional overall `pageRange` limits the printable subset.
- Copies multiply display counts; the server multiplies money.

## 5. Deferred (documented, not faked)

- **PDF thumbnail rendering**: the preview screen renders the *page plan*
  (page grid classified by color) from verified data. Real page
  thumbnails slot in when the SaaS publishes a page-image endpoint.
- **Camera capture** for document photos: wired in the native-integration
  phase (image picker integration), pending the same upload path.
- **Upload resume across app restarts**: uploads are per-session; an
  interrupted upload surfaces as a failed entry with retry.
