# PrintEXE Integration

## 1. What this phase implements

The Android merchant app is a **read-only status surface** over the
PrintEXE device fleet plus the **pairing-token flow**. It deliberately
does not (per the brief §9 / Phase 9):

- dispatch print jobs,
- send remote commands to Windows PCs,
- control printers directly,
- or treat a dispatched job as printed.

## 2. Protocol facts (recorded from the brief — TO VERIFY, TD-005)

The brief describes the existing PrintEXE Windows companion as using:

| Fact (to verify against PrintEXE source) | Status |
|---|---|
| Device token authentication | To verify |
| Socket.IO job dispatch from the server | To verify |
| Presigned document downloads | To verify (presigned `downloadUrl` surfaces in merchant orders) |
| SHA-256 document integrity verification | To verify |
| Local printing queue on the Windows side | To verify |
| SumatraPDF printing engine | To verify |
| Job retention policy | To verify |
| Device connection management / heartbeats | To verify (reflected via `connectionState`, `lastSeenAt`) |

None of these are reimplemented in Android. When the PrintEXE repository
is connected, this table is reconciled and any contract drift is fixed in
`src/services/api/devices.ts` (single adapter, TD-001).

## 3. Implemented surface (contract v1)

| Surface | Endpoint | Notes |
|---|---|---|
| Device fleet | `GET /devices` | id, name, connectionState, lastSeenAt, capabilities, printerName |
| Device jobs | `GET /devices/{id}/jobs` | job states below |
| Pairing | `POST /devices/pairing-tokens` | one-time token shown to enter in PrintEXE on Windows |

### Job states (contract)

`waiting → dispatched → device-acknowledged → printing → completed`
with `failed` and **`uncertain`** as first-class outcomes.

- `dispatched` means the server sent the command — *not* that any device
  accepted or printed it.
- `uncertain` means the device never confirmed the outcome. The app
  displays it as "Outcome uncertain" and never resolves it into success
  or failure automatically (tested in `tests/services/api/devices.test.ts`).

Unknown server states degrade to `uncertain` — never to a claimed outcome.

## 4. Pairing flow

1. Merchant taps "Pair a new device" (Printers screen).
2. `POST /devices/pairing-tokens` returns a short-lived one-time token.
3. The token is displayed once (selectable text) with its expiry; the
   merchant enters it in PrintEXE on the Windows PC.
4. The app does not store the token; device records appear after the
   Windows side completes pairing.

## 5. Deferred / documented

- **Socket.IO live updates** on Android: the job list refreshes manually;
  realtime device events are tracked as a follow-up once the protocol is
  verified (they change nothing in the UI contract).
- **Printer capability editing** (adding/removing capabilities): the
  device record is read-only on Android; capability management lives with
  the PrintEXE/server configuration.
