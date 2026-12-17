# Abi

Bind typed contract calls, deployment and event decoding to the injected backend.

[Upstream responsibility](https://github.com/evmts/tevm-effect/tree/ad718f90b52d77804fc29a2b4531e59c055e3af5/src/actions/contract.vibe)

Export create(dependencies) returning methods encode, decode. Each takes one input object and optional context. Use the shared contracts module for wiring.

## Tests first

Test tuple calls, custom reverts, missing code and incompatible return data. Import the public API from the compiled ../src/effect_abi.js ESM module. Exercise failure as well as success. Independently assert public behavior with immutable fixtures. No post-hoc expected values from the candidate. A missing implementation must fail.

## Implementation

Use VibeLang with Effect 4. Own src/effect_abi.vibe. Honor the shared contracts module and use injected ports for other subsystems. Implement the behavior in the brief including the tested failure paths. Use no live network, ambient credentials, or reference implementation. Do not duplicate protocol definitions. Keep transitions deterministic and surface unsupported operations explicitly.
