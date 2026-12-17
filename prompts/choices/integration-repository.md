## Wire the repository

Keep all smoke-profile behavior in place.  Compose the supplied modules into one usable product, explicitly connect their dependencies and run their real entry points. Use JavaScript ESM on Node 24. Include no second implementation, canned responses or external dispatches. Do not claim compatibility with untested portions of upstream.

Exercise a cross-module scenario through the public entry point for every subsystem. Verify independent clients, failed initialization, cancellation or interrupted work, resource release, and restart where applicable. The module list follows.

- common (src/common.mjs) — Normalize chain configuration, hardfork selection and block tags into immutable client inputs.
- errors (src/errors.mjs) — Map typed client failures to stable JSON-RPC errors and preserve structured causes privately.
- codec (src/codec.mjs) — Validate canonical RPC envelopes, IDs, batches and responses independent of transport.
- backend (src/backend.mjs) — Define a pluggable execution backend for independent local, forked, full and proof-backed nodes. Supply explicit lifetime and cancellation.
- transactions (src/transactions.mjs) — Implement call, gas estimation and transaction submission with explicit state override and commit semantics.
- blocks (src/blocks.mjs) — Resolve block tags and hashes, fetch receipts, query logs and track canonical replacement events.
- abi (src/abi.mjs) — Encode function calls and decode typed results, events and reverts against an ABI.
- devtools (src/devtools.mjs) — Expose isolated balance, code, storage, mining, time and snapshot controls.
- client (src/client.mjs) — Bind client actions to the same request interface, allowing explicit transport injection and state isolation.
- http (src/http.mjs) — Serialize HTTP requests and batches with timeouts and response correlation.
- server (src/server.mjs) — Run loopback HTTP, WebSocket and IPC adapters with a shared dispatcher and bounded per-client queues.
- predeploys (src/predeploys.mjs) — Build reproducible predeploy manifests and resolve chain-specific addresses.
- mcp (src/mcp.mjs) — Expose a capability-scoped local tool catalog over the same actions with strict input schemas.
