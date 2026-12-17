## Repository interfaces

Preserve the core API above. Additionally publish independently compilable signatures, value types, error contracts and host ports for every subsystem below, using plain ESM contracts with JSDoc consumed by Effect and JavaScript. No implementation bodies for these subsystems belong in the contract. Test that each public port is defined. Test-only doubles must never escape their tests. The public reference is [this pinned tree](https://github.com/evmts/tevm-effect/tree/ad718f90b52d77804fc29a2b4531e59c055e3af5).

- effect_config (src/effect_config.vibe) — Provide explicit Effect config and chain context. Keep the core independent of Node and optional native modules.
- effect_codec (src/effect_codec.vibe) — Compose checked domain value codecs and typed RPC errors at the service boundary.
- effect_backend (src/effect_backend.vibe) — Model backend acquisition, resources and shutdown as scoped Effect layers with injectable capabilities.
- effect_storage (src/effect_storage.vibe) — Implement snapshot-aware state reads with rollback and fork-relative overrides.
- effect_nonce (src/effect_nonce.vibe) — Serialize per-sender nonce reservation without serializing different senders.
- effect_transport (src/effect_transport.vibe) — Provide injected RPC transport, cancellable requests, safe retry decorators and typed status mapping.
- effect_eth (src/effect_eth.vibe) — Build typed chain, receipt, balance and call actions over services.
- effect_engine (src/effect_engine.vibe) — Represent engine payload and fork-choice actions with explicit capabilities and versioning.
- effect_abi (src/effect_abi.vibe) — Bind typed contract calls, deployment and event decoding to the injected backend.
- effect_light (src/effect_light.vibe) — Bind proof-backed actions to a verified chain checkpoint and fail closed on unsupported reads.
- effect_replay (src/effect_replay.vibe) — Record calls and normalized outputs with versioned input identity and deterministic replay.
- effect_streams (src/effect_streams.vibe) — Expose scoped subscriptions with cursor-based resume and bounded backpressure.
- effect_platform (src/effect_platform.vibe) — Expose separate Node-native and browser-WASM layers with no ambient platform import in core.
- effect_server (src/effect_server.vibe) — Adapt the same Effect actions to local JSON-RPC services with scoped listeners.

## Public operations

Expose ports, a frozen object mapping each module name to its required method names. Export connect(modules) validating the complete registry, binding method receivers and exposing only declared methods. Reject missing APIs at composition. Each feature module exports create(dependencies) returning that interface. Methods accept a single input object and an optional context. Test the contract with isolated functions.

- effect_config — load, provide
- effect_codec — decode, encode
- effect_backend — acquire, release
- effect_storage — read, write, snapshot
- effect_nonce — reserve, settle
- effect_transport — request, cancel
- effect_eth — balance, call
- effect_engine — payload, forkchoice
- effect_abi — encode, decode
- effect_light — prove, query
- effect_replay — record, replay
- effect_streams — subscribe, close
- effect_platform — native, wasm
- effect_server — listen, close
