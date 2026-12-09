import assert from "node:assert/strict"
import { registerHooks } from "node:module"

registerHooks({
  resolve(spec, ctx, next) {
    if (ctx.parentURL?.includes("/src/tower/") && /^\.\/[\w-]+$/.test(spec))
      return next(spec + ".ts", ctx)
    return next(spec, ctx)
  },
})
const { networks, evaluateNetwork, solved } = await import("../src/tower/networks.ts")
const { dispatches } = await import("../src/tower/cases.ts")
const {
  startShift,
  emptyTower,
  isTowerLog,
  minutesUsed,
  candidates,
  openProbe,
  mark,
  fileReport,
  calibration,
} = await import("../src/tower/record.ts")
const { validPreferences, addDays } = await import("../src/tower/dates.ts")
assert(validPreferences({ exam: "2028-02-29", minutes: 15, mock: true }))
assert(!validPreferences({ exam: "2027-02-29", minutes: 15, mock: true }))
assert.equal(addDays("2026-12-31", 1), "2027-01-01")
const linksFor = (mask, count) =>
  Array.from({ length: count }, (_, i) => i).filter((i) => mask & (1 << i))
// Independent reachability oracle using set closure. Check the endpoints and every witness edge.
function reaches(n, links, d, extra = []) {
  const blocked = new Set([...(d.stops ?? []), ...extra]),
    seen = new Set(blocked.has(d.from) ? [] : [d.from])
  let prev = -1
  while (seen.size !== prev) {
    prev = seen.size
    for (const i of links) {
      const [a, b] = n.links[i]
      if (seen.has(a) && !blocked.has(b)) seen.add(b)
    }
  }
  return seen.has(d.to)
}
const expected = {
  fanout: [0, 1, 2, 3, 4],
  hybrid: [0, 1, 2, 3, 4, 5],
  images: [0, 1, 2, 3],
  inspection: [0, 2, 4, 6],
}
let configs = 0
for (const n of networks) {
  assert(!solved(n, n.starter))
  assert(solved(n, expected[n.id]))
  let successful = 0
  for (let mask = 0; mask < 2 ** n.links.length; mask++) {
    const links = linksFor(mask, n.links.length)
    configs++
    const results = evaluateNetwork(n, links)
    for (const r of results)
      for (const c of r.checks) {
        const d = c.delivery,
          ok = reaches(n, links, d)
        assert.equal(c.pass, d.denied ? !ok : ok && (!d.via || !reaches(n, links, d, [d.via])))
        if (c.route) {
          assert.equal(c.route[0], d.from)
          assert.equal(c.route.at(-1), d.to)
          assert(!c.route.some((v) => d.stops?.includes(v)))
          for (let i = 1; i < c.route.length; i++)
            assert(
              links.some((j) => n.links[j][0] === c.route[i - 1] && n.links[j][1] === c.route[i])
            )
        }
      }
    if (results.every((r) => r.checks.every((c) => c.pass))) successful++
  }
  assert(successful > 0)
}
for (const c of dispatches) {
  let ledger = emptyTower()
  const faults = new Set()
  for (let j = 0; j < 3; j++) {
    const s = startShift(c, ledger)
    faults.add(s.fault)
    let decisive = false
    for (let mask = 0; mask < 2 ** c.probes.length; mask++) {
      let v = s
      for (const i of linksFor(mask, c.probes.length)) {
        v = openProbe(c, v, i)
        assert.equal(openProbe(c, v, i), v)
      }
      assert(minutesUsed(c, v) <= 5)
      assert(candidates(c, v).includes(s.fault))
      if (candidates(c, v).length === 1) decisive = true
    }
    assert(decisive)
    assert.equal(candidates(c, openProbe(c, s, 3)).length, 3)
    const report = {
      ...openProbe(c, s, 0),
      report: { cause: s.fault, action: s.fault, confidence: 95 },
    }
    ledger = fileReport({ ...ledger, active: report }, report)
    assert(isTowerLog(ledger))
    assert(mark(c, ledger.active).diagnosis)
    assert.equal(fileReport(ledger, ledger.active), ledger)
  }
  assert.equal(faults.size, 3)
  assert.equal(ledger.history.length, 3)
  assert(Math.abs(calibration(ledger.history).brier - 0.0025) < 1e-10)
  assert(!isTowerLog({ ...ledger, active: { ...ledger.active, probes: [0, 1, 2] } }))
  assert(!isTowerLog({ ...ledger, boards: { junk: { links: [0], tested: true } } }))
}
console.log("All topology configurations and incident fault models validated.")
