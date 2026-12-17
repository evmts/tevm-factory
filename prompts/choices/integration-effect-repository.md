## Wire the repository

Keep all smoke-profile behavior in place. For the Effect target compile src/index.vibe to src/index.js. Also expose requestEffect, NodeService and an injected service Layer behind the same request API. Compose the supplied modules into one usable product, explicitly connect their dependencies and run their real entry points. Use VibeLang with Effect 4. Include no second implementation, canned responses or external dispatches. Do not claim compatibility with untested portions of upstream.

Exercise a cross-module scenario through the public entry point for every subsystem. Verify independent clients, failed initialization, cancellation or interrupted work, resource release, and restart where applicable. The module list follows.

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
