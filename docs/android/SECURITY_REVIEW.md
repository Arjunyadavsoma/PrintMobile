# Security Review — Phase 12

## 1. Checklist (brief §9)

| # | Requirement | Status |
|---|---|---|
| 1 | Secure token storage | OK — access token only, AsyncStorage private sandbox (`TokenStorage` port) |
| 2 | HTTPS-only API communication | OK — base URL validated `http(s)`; production must be https (release checklist); cleartext disabled in release manifest |
| 3 | Secure authentication handling | OK — no passwords stored/logged; redaction unit tested |
| 4 | No hardcoded credentials | OK — none in source (verified by review) |
| 5 | No service-role keys | OK — service keys cannot exist client-side; registry holds only an ApiClient with user tokens |
| 6 | No database credentials in APK | OK — no DB access from the app |
| 7 | No payment secrets in APK | OK — hosted checkout; no gateway SDK/keys embedded |
| 8 | No insecure document URLs | OK — presigned, short-lived server URLs; never persisted |
| 9 | Role-based authorization | OK — client renders role UI only; every privileged endpoint is backend-enforced |
| 10 | Server-side input validation | OK — contract v1 documents server authority; client validation is UX, not security |
| 11 | Secure deep-link handling | OK — `printelyx://` routes only navigate screens; deep links never mutate state or mark payments |
| 12 | Sensitive logging prevention | OK — `createLogger` redaction (unit tested), release min level `warn` |
| 13 | File-type and size validation | OK — client limits (PDF/JPG/PNG, 25 MB) + server re-validation |
| 14 | Safe temporary file handling | OK — picker URIs used transiently; nothing cached to disk by the app |
| 15 | Duplicate checkout protection | OK — Idempotency-Key + busy-state machine (unit tested) |
| 16 | Session expiration handling | OK — 401 clears token; transient failures keep token unverified (tested) |
| 17 | Secure logout | OK — local token cleared even when the server call fails (tested) |
| 18 | Dependency vulnerability checks | Workflow added in Phase 13 (`npm audit` gate) |

## 2. Android manifest review

- Permissions declared: INTERNET, ACCESS_NETWORK_STATE,
  ACCESS_COARSE_LOCATION (optional; discovery degrades), CAMERA
  (optional; document scanning). No storage, contacts, or SMS
  permissions.
- `android:usesCleartextTraffic="false"` in release; debug overlay
  permits cleartext only for Metro on the development machine.
- `allowBackup="false"` — session data excluded from platform backups.
- `singleTask` launch + explicit `exported` states.

## 3. Threat notes

- **Token theft via device backup**: mitigated (allowBackup=false).
- **Deep-link payment spoofing**: impossible by design — links only
  trigger server verification, never mark success.
- **Mock data injection**: no mock layer exists; all data crosses the
  registered API client with redacted logging.
- Certificate pinning: intentionally NOT implemented (brief §9) —
  requires a documented rotation strategy first.

## 4. Findings

No critical or high client-side findings. Open external items are
tracked in RELEASE_BLOCKERS.md (RE-01…RE-05) and TECHNICAL_DEBT.md.
