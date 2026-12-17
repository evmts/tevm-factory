# Backend

Define a pluggable execution backend for independent local, forked, full and proof-backed nodes. Supply explicit lifetime and cancellation.

[Upstream responsibility](https://github.com/evmts/tevm/tree/ef892d5c3dcd4e28df439c3df15ac376fe9c59dc/packages/node)

Export create(dependencies) returning methods open, close. Each takes one input object and optional context. Use the shared contracts module for wiring.

## Tests first

Exercise two instances, dispose during a read, reject work after close and compare a public transfer fixture on the selected backend. Import the public API from ../src/backend.mjs. Exercise failure as well as success. Independently assert public behavior with immutable fixtures. No post-hoc expected values from the candidate. A missing implementation must fail.

## Implementation

Use JavaScript ESM on Node 24. Own src/backend.mjs. Honor the shared contracts module and use injected ports for other subsystems. Implement the behavior in the brief including the tested failure paths. Use no live network, ambient credentials, or reference implementation. Do not duplicate protocol definitions. Keep transitions deterministic and surface unsupported operations explicitly.
