import { randomUUID } from "node:crypto"
import { Effect, Layer } from "effect"
import { Interpreter, Graph } from "@smthrs/flow"
import { freshFlowMemoryLayer } from "../../factory/engine.mjs"
import { consumerTrial } from "../../dist/Factory.js"
import assert from "node:assert/strict"

export async function execute(jobs, mode) {
  const steps = Object.keys(jobs)
  assert(steps.length)
  if (mode === "direct") {
    for (const step of steps) await jobs[step]()
    return null
  }
  assert.equal(mode, "smithers")
  const plan = consumerTrial(steps)
  assert.deepEqual(Graph.build(plan.flow, { callbackIdentity: "stable" }).diagnostics, [])
  const completed = []
  const layers = steps.map(id => plan.actions[id].toLayer(() => Effect.tryPromise({
    try: async () => {
      await jobs[id]()
      completed.push(id)
      return id
    },
    catch: error => id + " " + error.message,
  }), { implementationVersion: "deployoor/v1" }))
  const runtime = Layer.mergeAll(Interpreter.layer(plan.flow, { callbackIdentity: "stable" }), ...layers)
    .pipe(Layer.provideMerge(freshFlowMemoryLayer()))
  const executionId = randomUUID()
  await Effect.runPromise(plan.flow.execute({}, { executionId }).pipe(Effect.provide(runtime)))
  assert.deepEqual(completed, steps)
  return executionId
}
