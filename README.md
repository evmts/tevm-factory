> Read [.agents/skills/tevm-factory/SKILL.md](.agents/skills/tevm-factory/SKILL.md). Build Tevm with the Effect 4 service with an injected request handler. Run both examples, show what changed and verify the difference.

# Tevm Factory

An EIP-1193 memory client and a selectable VibeLang Effect service with the same local JSON-RPC behavior.

[evmts/tevm](https://github.com/evmts/tevm/tree/ef892d5c3dcd4e28df439c3df15ac376fe9c59dc) is the default. For [evmts/tevm-effect](https://github.com/evmts/tevm-effect/tree/ad718f90b52d77804fc29a2b4531e59c055e3af5) select products/effect.json for the working example or products/effect-repository.json for the broader build.

## Why Deployoor switched to EDR

[Run the Smithers consumer trial](docs/deployoor.md) to reproduce the original dependency failure, compare the working Tevm and EDR graphs, move the evidence to a second machine and catch a different VM regression. A recorded trial covers all 15 cases without new registry access after setup. The live trial installs the published downstream packages in disposable directories.

## Run it

Use Git, Node 26.15.1 and Bun 1.4.5 to match GitHub CI.

```sh
bun install --frozen-lockfile --ignore-scripts
bun run verify
```

GitHub runs `bun run verify`. Smithers runs its two parts, `bun run test` and `bun run build`, as separate jobs. After installation `bun run verify` works offline, compiles the factory, runs its tests and replays both recorded examples without an author. Expect `Verified` before each demo. To rerun either example after compilation, use the corresponding command below.

```sh
node factory.mjs start
node factory.mjs start --product products/effect.json
```

Each generated test file must run at least one passing test. Failures, skips and TODOs fail the unit gate. The reporter keeps the first failure even when later tests print long logs. If verification stops, inspect the first failing command and the run directory printed under `.vibe`. For a failed gate, read `ci-report.json` there, fix the cause and rerun the checks.

Use createMemoryClient().request({method, params}). The generated JavaScript and VibeLang entry points expose the same local chain ID, balance, manual mining, snapshot and rollback calls. The Effect target also exposes NodeService and requestEffect. Both pass the same 32 snapshot and rollback scenarios.

| Profile | Actions | What is available |
| --- | ---: | --- |
| [Default](products/default.json) | 13 | Recorded and runnable offline |
| [effect](products/effect.json) | 13 | Changes three actions and shares ten |
| [tevm architecture](products/repository.json) | 52 | Reviewed local modules, 52 reusable actions |
| [effect architecture](products/effect-repository.json) | 55 | Reviewed local modules, 55 reusable actions |

These are local development methods. No transaction execution, live Ethereum transport, wallet integration or native ZEVM backend is included in the recorded example.

## Explore both builds

[Open the interactive comparison](https://factory.smithers.sh/#tevm). Choose a step to inspect its recorded output or compare the two integration files.

After compiling, run `node tools/explorer.mjs` to regenerate the comparison locally. It runs both bundled profiles in new directories, requires passing CI for the corresponding builds, runs each example and checks every published file against its recorded SHA-256. The last line names the new `explorer.json`. Earlier runs stay under `.vibe`. A missing or changed output stops the export. Inspect the associated run and CI reports before publishing.

## Build the wider architecture

[Browse the source-linked modules](docs/architecture.md) and edit the [Markdown prompts](prompts). Inspect the work before dispatching any author.

```sh
node factory.mjs start --product products/repository.json
node factory.mjs start --product products/effect-repository.json
node tools/interfaces.mjs .vibe/interfaces
node factory.mjs plan --records .vibe/interfaces --product products/repository.json --packets .vibe/requests
```

The start command materializes the reviewed modules, compiles the output, runs every module test and the independent acceptance gate, then executes the local demo. To replace the feature answers, the last two commands prepare a fresh contract-only baseline and export test requests without dispatching a model. Keep passing `--records .vibe/interfaces` through planning and recording. See the [author guide](docs/author.md) for the packet loop. An unfinished build fails CI.

[Smithers graph](Factory.vibe) · [Acceptance checks](checks/accept.mjs) · [Provenance](NOTICE.md)

## Prove a real module from scratch

The [common recipe](recipes/common.json) expands a fork schedule and address range into the shared metadata module. The [Effect recipe](recipes/errors.json) generates the complete VibeLang error hierarchy and both RPC mappings. Checks compile it, exercise 13 RPC round trips and test transport fallback.

Run these commands from the factory root after setup. Use fetched clones of the corresponding upstream repositories. A shallow clone with `--filter=blob:none --no-checkout` works.

```sh
git -C ../tevm fetch origin main
git -C ../tevm-effect fetch origin main
node tools/prove.mjs default ../tevm
node tools/prove.mjs effect ../tevm-effect
node tools/prove.mjs repository ../tevm
node tools/prove.mjs repository-replay ../tevm
node tools/prove.mjs effect-repository ../tevm-effect
node tools/prove.mjs effect-repository-replay ../tevm-effect
```

| Profile | Scope | Exact source paths | Behavior on both runs |
| --- | --- | ---: | --- |
| [default](docs/regeneration/default.json) | recorded-example | 0 / 977 | Passed |
| [effect](docs/regeneration/effect.json) | recorded-example | 0 / 104 | Passed |
| [repository](docs/regeneration/repository.json) | module | 1 / 977 | Passed |
| [effect-repository](docs/regeneration/effect-repository.json) | module | 1 / 104 | Passed |
| [repository-replay](docs/regeneration/repository-replay.json) | recorded-architecture | 0 / 977 | Passed |
| [effect-repository-replay](docs/regeneration/effect-repository-replay.json) | recorded-architecture | 0 / 104 | Passed |

Each run writes two clean workspaces under `.vibe`. The module generator reads local rules and templates only. The recorded examples reuse the eight source and test files from their verified actions. The architecture replays validate the broader record sets independently. All paths run behavior checks before inspecting the upstream Git tree. No upstream files are copied or executed. Compiler products are listed separately.

Open `comparison.json` beside the printed summary for every path. Generated, reused and copied describe origin. Identical, divergent, additional and missing compare paths and Git blobs with the fetched revision. The compact summaries retain the missing count and SHA-256 of the sorted JSON path list. Tests check the published blob IDs offline. To refresh a summary, review the full comparison before replacing its file under `docs/regeneration`.

Exit 1 signals a failed check or unstable build. Exit 2 signals upstream drift in an emitted module, or any source difference when `REQUIRE_SOURCE_PARITY=1` is set. These module proofs cover selected files of the wider architecture. The recorded architecture modules use their own public contracts. Their replay is separate from exact upstream regeneration.

## Check regeneration against upstream

After installing dependencies and compiling the factory, point it at an existing [evmts/tevm](https://github.com/evmts/tevm) clone. Refresh the remote tracking branch first.

```sh
git -C ../tevm fetch origin main
node tools/reproduce.mjs ../tevm
```

This runs the recorded CI build twice in separate empty output directories. A changed, missing or additional generated source file fails the repeat check. The command saves both runs and a `comparison.json` in the printed evidence directory.

The report also compares exact relative paths and Git blob IDs against the fetched upstream commit. It includes recognized source and test extensions, excludes symlinks, dependency directories and local build caches, and lists every difference. Upstream code is never executed. Set `REQUIRE_SOURCE_PARITY=1` to exit with code 2 on any upstream source difference. Reproducing the recorded example alone does not establish full behavioral or source parity.

## Benchmark offline planning

After installing dependencies and running `bun run compile`, run `bun run bench` from the repository root.
It plans all 52 actions in `products/repository.json` with the pinned `records.sha256` and checks every record.
The control (`separate`) verifies the directory before previewing. The CLI path (`combined`) verifies hits during preview and checks remaining entries before returning.
Both must produce identical rows with every action reused. No agent runs or files are generated.

The JSON reports wall and process CPU milliseconds per plan, including prompt and record reads but excluding runtime startup and output comparisons.
After a parity check and two warmup pairs, nine pairs alternate execution order. Compare medians and ranges on the same machine and Node version.
If verification fails, check that the product, prompts, records and digest come from the same revision.

## Tested examples

<!-- smithers:examples -->
- The comparison uses the fetched upstream revision and rejects a different repository. [Test](tests/reproduce.test.mjs#L32)
- Editing only a generated test changes the comparison even when the implementation is identical. [Test](tests/reproduce.test.mjs#L93)
<!-- tests 80d86faa82ba3cb4f293920c6f7741e2f7dcb59648a5ad295019050348d51516 -->
<!-- /smithers:examples -->

[Refresh these examples](https://github.com/smithersai/action/blob/95e3ad4ecaf677af14df86ef0fbb9805ea0f3a03/docs/README.md) after changing a linked test.

## What should the next build remember?

[Snapshot history](lessons/rollback.json) is a versioned obligation maintained outside the generated product. Every acceptance run executes the [independent check](checks/rollback.mjs) after the original 32 cases. It creates two clients, discards a nested branch, writes again and restores an earlier checkpoint. A second client must keep its own history. The [checker tests](tests/rollback.test.mjs) deliberately break the implementation both ways and disable the client. The test must reject each variant. A contract change requires reviewing the lesson and the oracle together.
