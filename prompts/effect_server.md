# Server

Adapt the same Effect actions to local JSON-RPC services with scoped listeners.

[Upstream responsibility](https://github.com/evmts/tevm-effect/tree/ad718f90b52d77804fc29a2b4531e59c055e3af5/src/server)

Export create(dependencies) returning methods listen, close. Each takes one input object and optional context. Use the shared contracts module for wiring.

## Tests first

Use a loopback ephemeral port, interrupt during a request, release the port and verify no pending fibers. Import the public API from the compiled ../src/effect_server.js ESM module. Exercise failure as well as success. Independently assert public behavior with immutable fixtures. No post-hoc expected values from the candidate. A missing implementation must fail.

## Implementation

Use VibeLang with Effect 4. Own src/effect_server.vibe. Honor the shared contracts module and use injected ports for other subsystems. Implement the behavior in the brief including the tested failure paths. Use no live network, ambient credentials, or reference implementation. Do not duplicate protocol definitions. Keep transitions deterministic and surface unsupported operations explicitly.
