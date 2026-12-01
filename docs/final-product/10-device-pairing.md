# Device Pairing (live-verified)

Owner requests pairing → the server mints a single-use 64-hex ticket with a
5-minute expiry + a deep link → PrintEXE completes `POST /companion/pair`
(ticket + device metadata) → a one-time deviceToken is issued (shown once,
stored hashed server-side with a pepper) → heartbeats authenticate with
`Authorization: Bearer <deviceToken>`. Live-verified: consumed tickets are
rejected; revoked tokens are immediately 401; the shop plan entitles one
device (ENTITLEMENT_REQUIRED: multi_device beyond that).
