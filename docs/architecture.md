# Architecture and validation

The links pin the upstream responsibilities used to write the prompts. The assembly target is a modular reimplementation. It does not reproduce the upstream directory layout.

## Required upstream comparisons

Run a shared request corpus through both entry points and a pinned reference node. Compare typed failures, call and send semantics, contract bindings, trace isolation, replay, provider shutdown and subscription recovery.

## [tevm](https://github.com/evmts/tevm/tree/ef892d5c3dcd4e28df439c3df15ac376fe9c59dc)

Use `node factory.mjs plan --product products/repository.json`. The contract covers the following additional modules. Each feature owns a Markdown brief, a test file and an implementation. The [contract](../prompts/choices/contracts-repository.md) is shared across these lanes. Integration reads the actual emitted modules.

| Prompt | Responsibility | Source |
| --- | --- | --- |
| [common](../prompts/common.md) | Normalize chain configuration, hardfork selection and block tags into immutable client inputs. | [packages/common](https://github.com/evmts/tevm/tree/ef892d5c3dcd4e28df439c3df15ac376fe9c59dc/packages/common) |
| [errors](../prompts/errors.md) | Map typed client failures to stable JSON-RPC errors and preserve structured causes privately. | [packages/errors](https://github.com/evmts/tevm/tree/ef892d5c3dcd4e28df439c3df15ac376fe9c59dc/packages/errors) |
| [codec](../prompts/codec.md) | Validate canonical RPC envelopes, IDs, batches and responses independent of transport. | [packages/jsonrpc](https://github.com/evmts/tevm/tree/ef892d5c3dcd4e28df439c3df15ac376fe9c59dc/packages/jsonrpc) |
| [backend](../prompts/backend.md) | Define a pluggable execution backend for independent local, forked, full and proof-backed nodes. Supply explicit lifetime and cancellation. | [packages/node](https://github.com/evmts/tevm/tree/ef892d5c3dcd4e28df439c3df15ac376fe9c59dc/packages/node) |
| [transactions](../prompts/transactions.md) | Implement call, gas estimation and transaction submission with explicit state override and commit semantics. | [packages/actions](https://github.com/evmts/tevm/tree/ef892d5c3dcd4e28df439c3df15ac376fe9c59dc/packages/actions) |
| [blocks](../prompts/blocks.md) | Resolve block tags and hashes, fetch receipts, query logs and track canonical replacement events. | [packages/actions](https://github.com/evmts/tevm/tree/ef892d5c3dcd4e28df439c3df15ac376fe9c59dc/packages/actions) |
| [abi](../prompts/abi.md) | Encode function calls and decode typed results, events and reverts against an ABI. | [packages/contract](https://github.com/evmts/tevm/tree/ef892d5c3dcd4e28df439c3df15ac376fe9c59dc/packages/contract) |
| [devtools](../prompts/devtools.md) | Expose isolated balance, code, storage, mining, time and snapshot controls. | [packages/actions](https://github.com/evmts/tevm/tree/ef892d5c3dcd4e28df439c3df15ac376fe9c59dc/packages/actions) |
| [client](../prompts/client.md) | Bind client actions to the same request interface, allowing explicit transport injection and state isolation. | [packages/memory-client](https://github.com/evmts/tevm/tree/ef892d5c3dcd4e28df439c3df15ac376fe9c59dc/packages/memory-client) |
| [http](../prompts/http.md) | Serialize HTTP requests and batches with timeouts and response correlation. | [packages/http-client](https://github.com/evmts/tevm/tree/ef892d5c3dcd4e28df439c3df15ac376fe9c59dc/packages/http-client) |
| [server](../prompts/server.md) | Run loopback HTTP, WebSocket and IPC adapters with a shared dispatcher and bounded per-client queues. | [packages/server](https://github.com/evmts/tevm/tree/ef892d5c3dcd4e28df439c3df15ac376fe9c59dc/packages/server) |
| [predeploys](../prompts/predeploys.md) | Build reproducible predeploy manifests and resolve chain-specific addresses. | [packages/predeploys](https://github.com/evmts/tevm/tree/ef892d5c3dcd4e28df439c3df15ac376fe9c59dc/packages/predeploys) |
| [mcp](../prompts/mcp.md) | Expose a capability-scoped local tool catalog over the same actions with strict input schemas. | [packages/mcp](https://github.com/evmts/tevm/tree/ef892d5c3dcd4e28df439c3df15ac376fe9c59dc/packages/mcp) |

## [effect](https://github.com/evmts/tevm-effect/tree/ad718f90b52d77804fc29a2b4531e59c055e3af5)

Use `node factory.mjs plan --product products/effect-repository.json`. The contract covers the following additional modules. Each feature owns a Markdown brief, a test file and an implementation. The [contract](../prompts/choices/contracts-effect-repository.md) is shared across these lanes. Integration reads the actual emitted modules.

| Prompt | Responsibility | Source |
| --- | --- | --- |
| [config](../prompts/effect_config.md) | Provide explicit Effect config and chain context. Keep the core independent of Node and optional native modules. | [src/services/config.vibe](https://github.com/evmts/tevm-effect/tree/ad718f90b52d77804fc29a2b4531e59c055e3af5/src/services/config.vibe) |
| [codec](../prompts/effect_codec.md) | Compose checked domain value codecs and typed RPC errors at the service boundary. | [src/services/codec.vibe](https://github.com/evmts/tevm-effect/tree/ad718f90b52d77804fc29a2b4531e59c055e3af5/src/services/codec.vibe) |
| [backend](../prompts/effect_backend.md) | Model backend acquisition, resources and shutdown as scoped Effect layers with injectable capabilities. | [src/services/backend.vibe](https://github.com/evmts/tevm-effect/tree/ad718f90b52d77804fc29a2b4531e59c055e3af5/src/services/backend.vibe) |
| [storage](../prompts/effect_storage.md) | Implement snapshot-aware state reads with rollback and fork-relative overrides. | [src/services/storage.vibe](https://github.com/evmts/tevm-effect/tree/ad718f90b52d77804fc29a2b4531e59c055e3af5/src/services/storage.vibe) |
| [nonce](../prompts/effect_nonce.md) | Serialize per-sender nonce reservation without serializing different senders. | [src/services/nonce.vibe](https://github.com/evmts/tevm-effect/tree/ad718f90b52d77804fc29a2b4531e59c055e3af5/src/services/nonce.vibe) |
| [transport](../prompts/effect_transport.md) | Provide injected RPC transport, cancellable requests, safe retry decorators and typed status mapping. | [src/services/transport.vibe](https://github.com/evmts/tevm-effect/tree/ad718f90b52d77804fc29a2b4531e59c055e3af5/src/services/transport.vibe) |
| [eth](../prompts/effect_eth.md) | Build typed chain, receipt, balance and call actions over services. | [src/actions/eth.vibe](https://github.com/evmts/tevm-effect/tree/ad718f90b52d77804fc29a2b4531e59c055e3af5/src/actions/eth.vibe) |
| [engine](../prompts/effect_engine.md) | Represent engine payload and fork-choice actions with explicit capabilities and versioning. | [src/actions/engine.vibe](https://github.com/evmts/tevm-effect/tree/ad718f90b52d77804fc29a2b4531e59c055e3af5/src/actions/engine.vibe) |
| [abi](../prompts/effect_abi.md) | Bind typed contract calls, deployment and event decoding to the injected backend. | [src/actions/contract.vibe](https://github.com/evmts/tevm-effect/tree/ad718f90b52d77804fc29a2b4531e59c055e3af5/src/actions/contract.vibe) |
| [light](../prompts/effect_light.md) | Bind proof-backed actions to a verified chain checkpoint and fail closed on unsupported reads. | [src/actions/light.vibe](https://github.com/evmts/tevm-effect/tree/ad718f90b52d77804fc29a2b4531e59c055e3af5/src/actions/light.vibe) |
| [replay](../prompts/effect_replay.md) | Record calls and normalized outputs with versioned input identity and deterministic replay. | [src/replay](https://github.com/evmts/tevm-effect/tree/ad718f90b52d77804fc29a2b4531e59c055e3af5/src/replay) |
| [streams](../prompts/effect_streams.md) | Expose scoped subscriptions with cursor-based resume and bounded backpressure. | [src/streams](https://github.com/evmts/tevm-effect/tree/ad718f90b52d77804fc29a2b4531e59c055e3af5/src/streams) |
| [platform](../prompts/effect_platform.md) | Expose separate Node-native and browser-WASM layers with no ambient platform import in core. | [src/platform](https://github.com/evmts/tevm-effect/tree/ad718f90b52d77804fc29a2b4531e59c055e3af5/src/platform) |
| [server](../prompts/effect_server.md) | Adapt the same Effect actions to local JSON-RPC services with scoped listeners. | [src/server](https://github.com/evmts/tevm-effect/tree/ad718f90b52d77804fc29a2b4531e59c055e3af5/src/server) |

## Run both local architectures

With the dependencies installed and the factory compiled, run `node factory.mjs start --product products/repository.json` and repeat with `products/effect-repository.json`. Import `assemble` from the printed workspace's `src/index.mjs`, or the compiled `src/index.js` in the Effect build. Inspect the generated tests for packet formats. The [assembled client tests](../tests/architecture.test.mjs) exercise isolated state, rollback, loopback HTTP, WebSocket subscription teardown, scoped release and service injection.

Both clients expose local EIP-1193 chain, balance, code, storage, time, mining and snapshot controls. The JavaScript ports support an injected execution engine, canonical block fixtures, ABI encoding and decoding, a bounded loopback HTTP/WebSocket listener, HTTP over a local socket, explicit transport injection and a read-only tool catalog. The Effect entry exposes `services(handler)` and `requestEffect(packet)`. It keeps host access behind explicit listener acquisition. Its engine, native/WASM and proof operations require supplied adapters. Without a verifier it refuses proof-backed reads.

These profiles do not include an EVM engine, sync a live chain or verify Ethereum state proofs themselves. Server listeners are for isolated local use. The cross-module tests do not demonstrate compatibility with arbitrary public providers. The [JavaScript](regeneration/repository-replay.json) and [Effect](regeneration/effect-repository-replay.json) architecture reports classify all recorded source and test files as reuse.

## Tested examples

<!-- smithers:examples -->
- The comparison uses the fetched upstream revision and rejects a different repository. [Test](../tests/reproduce.test.mjs#L32)
- Editing only a generated test changes the comparison even when the implementation is identical. [Test](../tests/reproduce.test.mjs#L93)
<!-- tests 80d86faa82ba3cb4f293920c6f7741e2f7dcb59648a5ad295019050348d51516 -->
<!-- /smithers:examples -->
