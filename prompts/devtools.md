# Devtools

Expose isolated balance, code, storage, mining, time and snapshot controls.

[Upstream responsibility](https://github.com/evmts/tevm/tree/ef892d5c3dcd4e28df439c3df15ac376fe9c59dc/packages/actions)

Export create(dependencies) returning methods snapshot, revert. Each takes one input object and optional context. Use the shared contracts module for wiring.

## Tests first

Set an account slot, snapshot twice, revert to the first snapshot and verify later IDs expire. Reject unsupported backends. Import the public API from ../src/devtools.mjs. Exercise failure as well as success. Independently assert public behavior with immutable fixtures. No post-hoc expected values from the candidate. A missing implementation must fail.

## Implementation

Use JavaScript ESM on Node 24. Own src/devtools.mjs. Honor the shared contracts module and use injected ports for other subsystems. Implement the behavior in the brief including the tested failure paths. Use no live network, ambient credentials, or reference implementation. Do not duplicate protocol definitions. Keep transitions deterministic and surface unsupported operations explicitly.
