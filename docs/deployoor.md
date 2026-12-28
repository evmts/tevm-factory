# The release check that Deployoor needed

[Deployoor #47](https://github.com/raycashxyz/deployoor/pull/47) replaced the EVM on August 18, 2026. A consumer could keep its package version and still get a new, incompatible graph. The [saved lesson](../lessons/deployoor.json) preserves the report, rejected approaches and the behavior a replacement must demonstrate. The [Smithers flow](../Factory.vibe) runs the [downstream fixture](https://github.com/evmts/tevm/blob/56cde586f37fadfe8845c201f37c0dae639a5e28/scripts/factory/deployoor-fixture.cjs) from Tevm. It uses the published Deployoor client. It never broadcasts transactions.

## Read the 15 observations

The [recording](../lessons/deployoor-2026-12-28.jsonl) was collected December 28 UTC in disposable Linux directories. Node 24.22.3, npm 11.19.1, pnpm 10.33.4 and Yarn 4.19.0. One sample per cell. The project under test was reconstructed from the last pre-switch [package manifest](https://github.com/raycashxyz/deployoor/blob/db7617a5eedf1c8f10ce96da1cbfdd190c9be7e4/packages/deployoor-testing/package.json) and the reproduction in the PR. The original reporter’s machine and lockfile were unavailable.

| Trial | npm | pnpm | Yarn |
| --- | --- | --- | --- |
| August 18 resolution | Missing NoSignerAvailableError | ZEVM FreeBSD x64 outside cutoff | ZEVM FreeBSD arm64 outside cutoff |
| Fresh unpinned siblings | Missing EOFContainer | Missing EOFContainer | Missing EOFContainer |
| Controlled Tevm | Pass · 1.569 s | Pass · 4.234 s | Pass · 2.227 s |
| EDR replacement | Pass · 0.808 s | Pass · 0.978 s | Pass · 0.920 s |
| Change only the VM constraint | Invalid state root | Invalid state root | Invalid state root |

Times above cover the transaction fixture including startup, excluding installation and the separate module import checks. These cells ran alongside other package processes. Do not extrapolate to engine speed or the upstream suite.

The incident uses @deployoor/testing 0.3.1, deployoor 0.7.1, viem 2.55.18 and the publication cutoff at PR opening. npm uses the exact timestamp. pnpm and Yarn approximate it with minimum ages. Yarn now says quarantined where the reporter saw a missing package. npm loaded CommonJS and failed on ESM import. The graph included @tevm/actions rc.153 and @tevm/errors rc.151. A caret on a prerelease can include later prereleases of the same core. A library lockfile cannot control the consuming application.

The subsequent trials use the same viem 2.46.0 as the project. The EDR successor uses @deployoor/testing 0.4.0. Both positive controls must transfer 1 ETH, deploy a contract, return 42, mine a reverting transaction and preserve the balances. The last trial changes only the root override on @tevm/vm from next.148 to rc.151. The resolver can change transitives. All three reject the transaction. Unexpected failures and unexpected successes stop the demonstration for investigation. These overrides are diagnostic controls. Only a coherent published graph and an ordinary install can establish that the registry is repaired.

## Run the offline replay

Start in the Tevm Factory checkout. Use Git, Node 26.15.1 and Bun 1.4.5. Set TEVM_PATH and SMITHERS_PATH to trusted checkouts. Both scripts and modules in those directories will run. These example clones pin the revisions used to interpret the measurement. The sparse checkouts only need the indicated paths.

```sh
set -eu
root=$(mktemp -d)
export TEVM_PATH="$root/tevm" SMITHERS_PATH="$root/smithers"
git clone --filter=blob:none --no-checkout https://github.com/evmts/tevm.git "$TEVM_PATH"
git -C "$TEVM_PATH" sparse-checkout set scripts/factory
git -C "$TEVM_PATH" checkout --detach 56cde586f37fadfe8845c201f37c0dae639a5e28
git clone --filter=blob:none --no-checkout https://github.com/smithersai/smithers.git "$SMITHERS_PATH"
git -C "$SMITHERS_PATH" sparse-checkout set packages/ci/examples apps/patterns-site/site
git -C "$SMITHERS_PATH" checkout --detach ce3f1db4dad7be812f55be110852938801972d52
bun install --frozen-lockfile --ignore-scripts
bun run compile
node tools/deployoor.mjs run --tevm "$TEVM_PATH" --smithers "$SMITHERS_PATH" \
  --records lessons/deployoor-2026-12-28.jsonl --out .vibe/consumer
```

Use a new output directory on each trial. Open `.vibe/consumer/index.html`. Expand a row for its actual manifest, lock digest, versions and proof. Inspect `result.json` for the CI advice. The review example compares two temporary Git commits made from the observed manifests and the fixture digest. The commits are local to the experiment. The prototype marks the three changed Tevm checks for another look and leaves the three EDR input sets unchanged. It cannot waive required checks or grant approval.

In Flows, choose **Advanced play options → Run history → Evals → Open comparison**. Select `npm.eval.json`, `pnpm.eval.json` or `yarn.eval.json`. The built-in reader shows a failed step with matching input. Manual mode represents a supplied comparison. It imports digests and outcomes only, marks them unverified and never executes the file. Keep the underlying checkpoint for review.

## Stop on one machine and resume on another

```sh
node tools/deployoor.mjs start --tevm "$TEVM_PATH" \
  --records lessons/deployoor-2026-12-28.jsonl --out .vibe/first
```

Keep the printed handoff digest independently. Transfer only `checkpoint.json` into a fresh directory on the next machine. Verify the same trusted source revisions and repeat the build setup. Set EXPECTED to the digest retained by the first operator. For example, with the checkpoint in `.vibe/received` run

```sh
node tools/deployoor.mjs resume --tevm "$TEVM_PATH" --smithers "$SMITHERS_PATH" \
  --records lessons/deployoor-2026-12-28.jsonl --out .vibe/received --expect "$EXPECTED"
```

The second process validates the first twelve results and executes only the three changed cases. Each phase has its own Smithers execution ID. Each step publishes its completed JSON through a no-overwrite link. On retry, existing results must match the operation, fixture and manifest. A changed digest, missing original obligation or conflicting destination stops the run. Never take a digest from an untrusted transfer as authentication. Resume is supported after the first complete phase. A process killed before that point needs a fresh trial. The journal is local to this example. It makes no guarantee about external side effects.

## Repeat against the registry or compare with direct CI

For live execution, remove the records argument from both phases or from the single run. Use a clean isolated environment with no secrets and the package managers above on PATH. The fixture runs public package code with lifecycle scripts disabled. Expect many downloads. A changed diagnostic is saved in an inspect file for investigation. Add `--manager npm` to both phases for a smaller trial.

Add `--direct` to use the same ordered jobs and oracle without Smithers scheduling. Use distinct output directories, identical tools and a matching cache policy. Compare `elapsedMs` for each phase and `measuredWorkflowMs` for their sum. This sum excludes time between phases and subsequent reporting. Per-job elapsed time includes installation, verification and process overhead. The phases run serially so those times approximate occupied runner time. They do not measure CPU. A replay only measures processing of existing reports. Record human interventions separately. One pair cannot establish a speed advantage.

An exit code of zero means the experiment observed its required successes **and** negative controls. The release decision for the changed graph is still to block. The daily Tevm package monitor uses only the working control and fails if that transaction breaks.
