# Storage & Upload Validation

Chunked upload protocol (2 MiB + sha256 per chunk) verified against BOTH a
local instance and the DEPLOYED Vercel build by the deployed-journey probe:
init (draft order + 128-bit token) → PUT chunks (idempotent re-send,
CHUNK_CONFLICT on divergent bytes) → complete (server-side PDF parse,
authoritative page count). Local live tier additionally covers: chunk
boundary crossing (big PDF), interrupted-upload resume via idempotent
re-sends, checksum verification, corrupt/unsupported rejection. Private
access: documents are only readable through authenticated routes
(X-Order-Token / merchant JWT / paired device download tokens); files are
deleted on order completion (filesDeleted, live-verified).
