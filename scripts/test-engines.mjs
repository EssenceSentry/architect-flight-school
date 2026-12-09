import assert from "node:assert/strict"
import { registerHooks } from "node:module"

registerHooks({
  resolve(spec, ctx, next) {
    if (ctx.parentURL?.includes("/src/studio/") && /^\.\/[\w-]+$/.test(spec))
      return next(spec + ".ts", ctx)
    return next(spec, ctx)
  },
})
const { missions, missionById, isRecord } = await import("../src/studio/catalog.ts")
let designs = 0
for (const m of missions) {
  for (let v = 0; v < m.contracts.length; v++) {
    let passes = 0,
      failures = 0
    for (let i = 0; i < m.controls[0].options.length; i++)
      for (let j = 0; j < m.controls[1].options.length; j++)
        for (let k = 0; k < m.controls[2].options.length; k++) {
          const cfg = [i, j, k],
            r = m.simulate(cfg, v)
          assert.deepEqual(m.simulate(cfg, v), r, "Repeated inputs must replay identically")
          for (const f of r.frames) {
            assert(f.values.every(Number.isFinite))
            assert.equal(f.values.length, m.measures.length)
            assert.equal(f.labels.length, m.stationNames.length)
            assert.equal(f.flow.length, m.links.length)
            assert(f.flow.every((n) => Number.isFinite(n) && n >= 0 && n <= 1))
          }
          if (r.checks.every((c) => c.pass)) passes++
          else failures++
          designs++
        }
    assert(passes && failures, m.id + " must allow both failure and success")
  }
}
function run(id, cfg, v = 0) {
  return missionById.get(id).simulate(cfg, v)
}
const busy = run("dispatch", [0, 0, 0])
assert.equal(busy.frames[20].values[0], 208)
assert.equal(busy.frames[21].values[0], 416)
assert.equal(busy.frames[44].values[0], 5200)
const cold = run("storm", [0, 2, 0])
assert.equal(cold.frames[10].values[0], 100)
assert.equal(cold.frames[10].values[1], 30)
assert(cold.checks.some((c) => !c.pass))
assert(run("storm", [2, 2, 1], 1).checks.every((c) => c.pass))
const faulty = run("canary", [1, 1, 1])
assert.equal(faulty.frames[2].values[0], 0)
assert.equal(faulty.frames.at(-1).values[1], 40)
const live = run("cutover", [2, 2, 1], 1)
assert(live.checks.every((c) => c.pass))
assert.equal(live.frames[10].values[1], 0)
assert(run("manifest", [1, 1, 0]).checks.every((c) => c.pass))
assert(run("manifest", [1, 1, 0], 1).checks.some((c) => !c.pass))
assert(run("briefing", [1, 2, 0], 1).checks.every((c) => c.pass))
assert(run("edge", [1, 2, 1], 1).checks.every((c) => c.pass))
assert(!isRecord({ "storm/0": [{ config: [99, 1, 1], at: 1, prediction: "" }] }))
assert(isRecord({ "storm/0": [{ config: [1, 1, 1], at: 1, prediction: "Warm standby" }] }))
console.log(
  `Verified ${designs} deterministic designs, 14 achievable contracts, numerical checkpoints, and progress validation.`
)
