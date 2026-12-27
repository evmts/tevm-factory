---
name: tevm-factory
description: Build, customize and verify the Tevm Smithers factory. Use for an EIP-1193 memory client and a selectable VibeLang Effect service with the same local JSON-RPC behavior. Select runnable and repository-wide profiles and author missing features.
metadata:
  version: "1.0.0"
---

Read [the author guide](../../../docs/author.md) and [the architecture map](../../../docs/architecture.md). Use Node 26.15.1 and Bun 1.4.5. Run `bun install --frozen-lockfile --ignore-scripts` then `bun run compile`. Start with products/default.json. For the Effect 4 service with an injected request handler use products/effect.json. [evmts/tevm](https://github.com/evmts/tevm/tree/ef892d5c3dcd4e28df439c3df15ac376fe9c59dc) is the default. For [evmts/tevm-effect](https://github.com/evmts/tevm-effect/tree/ad718f90b52d77804fc29a2b4531e59c055e3af5) select products/effect.json for the working example or products/effect-repository.json for the broader build.

Copy a profile before changing it and pass `--product products/NAME.json` to every command. Run `node factory.mjs plan` before authoring. Review the exact reads and outputs. Run `bun run test` and `node factory.mjs start` for both variants. Verify user-visible behavior and report the output directory, hits, misses, checks and gaps.

For a wider build choose products/repository.json. Use `build --interfaces` for the tested shared API only. Request independent tests first, then implementations, then integration. Follow the packet loop and review before execution. Run a shared request corpus through both entry points and a pinned reference node. Compare typed failures, call and send semantics, contract bindings, trace isolation, replay, provider shutdown and subscription recovery. Never infer full parity from the recorded example or count a missing result as a pass.
