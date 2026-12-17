# Streams

Expose scoped subscriptions with cursor-based resume and bounded backpressure.

[Upstream responsibility](https://github.com/evmts/tevm-effect/tree/ad718f90b52d77804fc29a2b4531e59c055e3af5/src/streams)

Export create(dependencies) returning methods subscribe, close. Each takes one input object and optional context. Use the shared contracts module for wiring.

## Tests first

Cancel a subscriber, replay duplicate events and deliver removed logs on reorg. Verify resources are reclaimed. Import the public API from the compiled ../src/effect_streams.js ESM module. Exercise failure as well as success. Independently assert public behavior with immutable fixtures. No post-hoc expected values from the candidate. A missing implementation must fail.

## Implementation

Use VibeLang with Effect 4. Own src/effect_streams.vibe. Honor the shared contracts module and use injected ports for other subsystems. Implement the behavior in the brief including the tested failure paths. Use no live network, ambient credentials, or reference implementation. Do not duplicate protocol definitions. Keep transitions deterministic and surface unsupported operations explicitly.
