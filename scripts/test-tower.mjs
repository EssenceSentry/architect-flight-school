import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { registerHooks } from "node:module"
import { resolve } from "node:path"
import { pathToFileURL } from "node:url"
import { chromium } from "playwright"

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
const browser = await chromium.launch()
try {
  const pg = await browser.newPage({
    viewport: { width: 1220, height: 900 },
    reducedMotion: "reduce",
  })
  const errors = []
  pg.on("pageerror", (e) => errors.push(e.message))
  const base = pathToFileURL(resolve("dist/architect-flight-school.html")).href
  const nav = async (route) => {
    await pg.goto(base + "#" + route)
    await pg.waitForFunction((r) => location.hash === "#" + r, route)
  }
  const button = (name) => pg.getByRole("button", { name, exact: true })
  const title = (name) => pg.getByRole("heading", { name, exact: true }).first().waitFor()
  const state = () =>
    pg.evaluate(() => JSON.parse(localStorage.getItem("architect-flight-school.v1")))
  await nav("deck")
  await pg.getByRole("link", { name: /Control tower/ }).click()
  await title("Control tower")
  await pg.getByRole("button", { name: /Baggage events/ }).click()
  await title("Request evidence")
  await pg.getByRole("button", { name: /Inspect concurrency and throttles/ }).click()
  await pg.getByRole("button", { name: /Break down invocation latency/ }).click()
  await pg.getByText("0 of 5 minutes available").waitFor()
  const original = (await state()).tower.active
  await pg.reload()
  await pg.getByText("0 of 5 minutes available").waitFor()
  assert.equal((await state()).tower.active.id, original.id)
  await pg.getByLabel("Diagnosis", { exact: true }).selectOption(String(original.fault))
  await pg.getByLabel("Recovery action", { exact: true }).selectOption(String(original.fault))
  await button("File incident report").click()
  await title("Recovery plan confirmed")
  await nav("logbook")
  await title("Command record")
  await pg.getByText("Past incident reports").click()
  await pg.getByRole("link", { name: /Baggage events/ }).click()
  await title("Recovery plan confirmed")
  await nav("wiring/fanout")
  await button("Run acceptance tests").click()
  await pg.getByText("Required checkpoint bypassed", { exact: true }).waitFor()
  await pg.getByLabel("SNS topic → Audit worker", { exact: true }).uncheck()
  await pg.getByLabel("SNS topic → Audit queue", { exact: true }).check()
  await pg.getByLabel("Audit queue → Audit worker", { exact: true }).check()
  await button("Run acceptance tests").click()
  await title("4 of 4 tests passed")
  await button("Next hop").click()
  await pg.getByText(/SNS topic · 2\/4/).waitFor()
  await pg.reload()
  await title("4 of 4 tests passed")
  await pg.screenshot({ path: "checks/wiring-desktop.png", fullPage: true })
  await nav("plan")
  await title("Flight plan")
  const tomorrow = await pg.evaluate(() => {
    const d = new Date()
    d.setDate(d.getDate() + 1)
    return [
      d.getFullYear(),
      String(d.getMonth() + 1).padStart(2, "0"),
      String(d.getDate()).padStart(2, "0"),
    ].join("-")
  })
  await pg.getByLabel("Exam date").fill(tomorrow)
  await pg.getByLabel("Daily study minutes").fill("35")
  await button("Save flight plan").click()
  assert.equal(await pg.locator(".plan-day").count(), 1)
  assert((await pg.locator(".plan-day .split strong").innerText()).endsWith("/ 15 min"))
  await pg.getByText(/activities .*extend beyond this window/).waitFor()
  await pg.getByText(/20 estimated minutes already credited today/).waitFor()
  await pg.getByLabel("Exam date").fill(addDays(tomorrow, 2))
  await pg.getByLabel(/Reserve one extended/).check()
  await button("Save flight plan").click()
  await pg.getByText("180 / 180 min", { exact: true }).waitFor()
  await pg.reload()
  await pg.getByText("180 / 180 min", { exact: true }).waitFor()
  await pg.setViewportSize({ width: 390, height: 844 })
  for (const route of ["plan", "tower", "investigate", ...networks.map((n) => "wiring/" + n.id)]) {
    await nav(route)
    await pg.waitForTimeout(80)
    assert(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth), route)
  }
  await nav("tower")
  await title("Control tower")
  await pg.screenshot({ path: "checks/tower-phone.png", fullPage: true })
  await nav("logbook")
  const download = pg.waitForEvent("download")
  await button("Export log").click()
  const exported = await readFile(await (await download).path())
  const expectedLog = JSON.parse(exported)
  assert(expectedLog.studyDays)
  assert.equal(expectedLog.tower.history.length, 1)
  const fresh = await browser.newPage()
  await fresh.goto(base + "#logbook")
  fresh.on("dialog", (d) => d.accept())
  await fresh
    .locator("input[type=file]")
    .setInputFiles({ name: "flight-log.json", mimeType: "application/json", buffer: exported })
  await fresh.getByText("Flight log restored.").waitFor()
  assert.deepEqual(
    await fresh.evaluate(() => JSON.parse(localStorage.getItem("architect-flight-school.v1"))),
    expectedLog
  )
  await fresh.close()
  const adaptive = await browser.newPage()
  await adaptive.goto(base + "#plan")
  const originalPlan = await adaptive.locator(".plan-row small").allTextContents()
  const domain1 = JSON.parse(await readFile("src/content/domain1.json", "utf8"))
  const q = domain1[4].questions[0]
  await adaptive.evaluate(
    ({ id }) => {
      const v = JSON.parse(localStorage.getItem("architect-flight-school.v1"))
      v.cards[id] = { seen: 8, right: 0, streak: 0, due: Date.now() + 86400000, last: Date.now() }
      localStorage.setItem("architect-flight-school.v1", JSON.stringify(v))
    },
    { id: q.id }
  )
  await adaptive.reload()
  const first = adaptive.locator(".plan-row").first()
  await first.getByText(/Repair · Task 1.5/).waitFor()
  assert.notDeepEqual(await adaptive.locator(".plan-row small").allTextContents(), originalPlan)
  await first.getByRole("link", { name: "Open" }).click()
  await adaptive
    .getByRole("heading", { name: domain1[4].lessons[q.lesson].title, exact: true })
    .first()
    .waitFor()
  await adaptive.close()
  assert.deepEqual(errors, [])
  console.log(
    "Passed",
    configs,
    "network topologies against independent path checks, all 15 hidden faults, evidence budget, saved reports, graph editing, packet traces, calendar budgets, release HTML and phone layout."
  )
} finally {
  await browser.close()
}
