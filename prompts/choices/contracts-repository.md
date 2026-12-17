## Repository interfaces

Preserve the core API above. Additionally publish independently compilable signatures, value types, error contracts and host ports for every subsystem below, using JavaScript ESM on Node 24. No implementation bodies for these subsystems belong in the contract. Test that each public port is defined. Test-only doubles must never escape their tests. The public reference is [this pinned tree](https://github.com/evmts/tevm/tree/ef892d5c3dcd4e28df439c3df15ac376fe9c59dc).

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

## Public operations

Expose ports, a frozen object mapping each module name to its required method names. Export connect(modules) validating the complete registry, binding method receivers and exposing only declared methods. Reject missing APIs at composition. Each feature module exports create(dependencies) returning that interface. Methods accept a single input object and an optional context. Test the contract with isolated functions.

- common — normalize, resolveBlock
- errors — classify, redact
- codec — parse, serialize
- backend — open, close
- transactions — call, estimateGas, send
- blocks — getBlock, getLogs
- abi — encode, decode
- devtools — snapshot, revert
- client — extend, request
- http — post, batch
- server — listen, close
- predeploys — resolve, initialize
- mcp — catalog, invoke
