import assert from "node:assert/strict"
import { once } from "node:events"
import { mkdir, readFile } from "node:fs/promises"
import { createServer } from "node:http"
import { chromium, devices, webkit } from "playwright"
import { readServiceCards } from "./read-service-cards.mjs"
import "./course-loader.mjs"

const { course, flightIndex } = await import("../src/course/catalog.ts")
const { startMinute, blankMinutes, respond, advance, validMinutes, exercise } = await import(
  "../src/minute/model.ts"
)
const {
  workFlights,
  artifacts,
  interviewQuestions,
  testimony,
  quote,
  replay,
  routeNodes,
  cutoverSlugs,
  moveCutover,
  traceRequest,
  chargesAt,
} = await import("../src/journey/workshops.ts")
const { mergeMinutes } = await import("../src/journey/handoff.ts")
const key = "architect-flight-school.v1",
  id = (s) => "backstage/" + s
const prefix = (lesson) => {
  const s = blankMinutes()
  for (const f of course.slice(0, flightIndex.get(lesson)))
    s.cards[f.id] = { attempts: 1, best: 2, level: 1, last: 1, due: 2 }
  return s
}
assert.equal(workFlights.length, 12)
assert(workFlights.every((f) => flightIndex.has(f.id)))
assert.equal(quote(15).winner, "Metered workers")
assert.deepEqual(quote(20), { metered: 40, fleet: 40, winner: "Equal cost" })
assert.deepEqual(quote(40), { metered: 80, fleet: 50, winner: "Reserved fleet" })
assert.deepEqual(
  replay.map((_, i) => chargesAt(i, false)),
  [0, 0, 1, 1, 1, 2]
)
assert.equal(chargesAt(5, true), 1)
assert.match(traceRequest([0, 2, 1, 3]), /Checkout has no connection to Payment worker/)
let migration = blankMinutes(),
  prior
for (const [stage, slug] of cutoverSlugs.entries()) {
  migration = startMinute(migration, id(slug), 100 + stage, slug, 15 - stage)
  const run = migration.run
  if (prior) assert.deepEqual(run.cutover, prior)
  prior = moveCutover(run.cutover, stage, 0)
  assert.notDeepEqual(moveCutover(run.cutover, stage, 1), prior)
  migration = respond(migration, run.key, 0, [0], 200 + stage)
  migration = advance(migration, run.key)
  migration = respond(migration, run.key, 1, [0], 300 + stage)
  migration = JSON.parse(JSON.stringify(mergeMinutes(blankMinutes(), migration)))
  assert(validMinutes(migration))
}
assert.equal(prior.target, prior.source + 1)
assert.equal(prior.writer, "target")
const requests = []
const site = createServer(async (req, res) => {
  const path = req.url.split("?")[0]
  if (path === "/api/session")
    return res
      .writeHead(200, { "content-type": "application/json" })
      .end(JSON.stringify({ session: "classroom-fixture" }))
  if (path === "/api/tutor") {
    let b = ""
    for await (const part of req) b += part
    assert.equal(req.headers["x-flight-session"], "classroom-fixture")
    requests.push(JSON.parse(b))
    return res
      .writeHead(200, { "content-type": "application/json" })
      .end(JSON.stringify({ message: "I can reconcile five minutes of sales." }))
  }
  const files = {
    "/": "architect-flight-school.html",
    "/architect-flight-school.html": "architect-flight-school.html",
    "/sw.js": "sw.js",
    "/app.webmanifest": "app.webmanifest",
  }
  if (path.startsWith("/icons/") && /^\/icons\/flight-(180|192|512)\.png$/.test(path))
    files[path] = path.slice(1)
  if (/^\/plates\/\d{1,2}-[a-f0-9]{16}\.bin$/.test(path)) files[path] = path.slice(1)
  if (files[path] === "architect-flight-school.html") files[path] = "classroom.html"
  if (!files[path]) return res.writeHead(404).end()
  res.setHeader(
    "content-type",
    path.endsWith(".js")
      ? "application/javascript"
      : path.endsWith(".png")
        ? "image/png"
        : path.endsWith("webmanifest")
          ? "application/manifest+json"
          : "text/html"
  )
  res.end(await readFile("dist/" + files[path]))
})
site.listen(0, "127.0.0.1")
await once(site, "listening")
const base = "http://127.0.0.1:" + site.address().port
await mkdir("checks", { recursive: true })
try {
  for (const [engine, device] of [
    [chromium, "Pixel 7"],
    [webkit, "iPhone 13"],
  ]) {
    const browser = await engine.launch()
    try {
      const ctx = await browser.newContext({ ...devices[device], reducedMotion: "reduce" })
      const page = await ctx.newPage()
      const errors = []
      let serverStopped = false
      page.on("pageerror", (e) => {
        // WebKit surfaces a failed fetch on an intentionally closed socket as a
        // page diagnostic even when the app handles the rejection.
        const offlineProbe = "/" + new URL(base).host + "/api/session due to access control checks."
        if (!(serverStopped && e.message === offlineProbe))
          errors.push({ message: e.message, name: e.name, stack: e.stack, offline: serverStopped })
      })
      page.setDefaultTimeout(8000)
      await page.addInitScript(
        ([k, m]) => {
          if (!localStorage.getItem(k))
            localStorage.setItem(
              k,
              JSON.stringify({
                version: 1,
                read: [],
                history: [],
                active: null,
                cards: {},
                minutes: m,
              })
            )
        },
        [key, prefix(id("interview"))]
      )
      await page.goto(base + "/#path")
      await page.evaluate(async () => {
        await navigator.serviceWorker.ready
        if (!navigator.serviceWorker.controller)
          await new Promise((resolve) =>
            navigator.serviceWorker.addEventListener("controllerchange", resolve, { once: true })
          )
      })
      const btn = (name) => page.getByRole("button", { name, exact: true })
      const next = () => btn("Next decision").click()
      const state = () => page.evaluate((k) => JSON.parse(localStorage.getItem(k)).minutes, key)
      async function launch(slug, s = prefix(id(slug))) {
        await page.evaluate(
          ([k, s]) =>
            localStorage.setItem(
              k,
              JSON.stringify({
                version: 1,
                read: [],
                history: [],
                active: null,
                cards: {},
                minutes: s,
              })
            ),
          [key, s]
        )
        await page.goto(base + "/#path")
        await page.reload()
        await btn("Start minute lesson").click()
        await btn("Try it myself").click()
        await readServiceCards(page)
        await page.getByRole("region", { name: "Ticketing lab" }).waitFor()
      }
      const second = async (wrong = false) => {
        await next()
        const s = await state(),
          e = exercise(s.run, 1)
        await btn(e.tiles[wrong ? 1 : 0]).click()
      }
      const fits = async () =>
        assert(
          await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth),
          "overflow on " + device
        )
      await btn("Start minute lesson").click()
      await btn("Show me what happens").click()
      await page.getByRole("region", { name: "Worked example" }).waitFor()
      const viewed = await state()
      assert.equal(viewed.run.answers.length, 0)
      assert.equal(viewed.receipts?.[viewed.run.key], undefined)
      await btn("Try it myself").click()
      await readServiceCards(page)
      const count = requests.length
      await btn(interviewQuestions[0]).click()
      await page.getByText("OpenAI customer", { exact: true }).waitFor()
      assert.equal(requests.length, count + 1)
      assert.equal(requests.at(-1).role, "customer")
      assert.deepEqual(requests.at(-1).messages, [{ role: "user", content: interviewQuestions[0] }])
      assert(requests.at(-1).context.includes(testimony[0]))
      await second()
      await page.getByText("What would the other questions uncover?", { exact: true }).click()
      for (const answer of testimony)
        assert((await page.getByText(answer, { exact: false }).count()) > 0)
      if (engine === webkit) {
        serverStopped = true
        const stopped = once(site, "close")
        site.close()
        site.closeAllConnections()
        await stopped
      } else await ctx.setOffline(true)
      await launch("interview")
      await btn(interviewQuestions[1]).click()
      await second()
      assert.equal((await state()).run.answers[0][0], 1)
      await page.getByRole("heading", { name: "Review the missed decision" }).waitFor()
      assert.equal(requests.length, count + 1)
      await launch("rewind")
      const slider = page.getByRole("slider")
      await slider.fill("3")
      await btn("Mark this event").click()
      await second()
      await slider.fill("5")
      await page.getByText("1 bank charge posted", { exact: true }).waitFor()
      await launch("memory")
      assert.equal(await page.locator(".plate-frame img:visible").count(), 0)
      assert.equal(await page.locator(".plate-frame").count(), 0)
      await btn("Hide and rebuild").click()
      await btn(routeNodes[0]).click()
      await page.reload()
      const s = await state()
      assert.deepEqual(s.run.bench.tiles, [0])
      assert(s.run.bench.hidden)
      for (const node of [2, 1, 3]) await btn(routeNodes[node]).click()
      await btn("Trace my request").click()
      await page.getByText(traceRequest([0, 2, 1, 3]), { exact: true }).waitFor()
      await second()
      await btn("Retry this lesson").click()
      await btn("Hide and rebuild").click()
      for (const node of routeNodes) await btn(node).click()
      await btn("Trace my request").click()
      await second()
      await page.getByRole("heading", { name: "Lesson complete" }).waitFor()
      for (const [slug, d] of Object.entries(artifacts)) {
        await launch(slug)
        const lines = page.locator(".bench-document button")
        assert.equal(await lines.count(), 6)
        if (slug === "routes")
          await page.locator(".ticket-bench").screenshot({
            path: "checks/backstage-route-" + (engine === webkit ? "iphone" : "android") + ".png",
          })
        await lines.nth((d.decisive + 1) % 6).click()
        await page
          .getByText(d.effects[(d.decisive + 1) % 6], { exact: false })
          .first()
          .waitFor()
        await second()
        await btn("Retry this lesson").click()
        await lines.nth(d.decisive).click()
        await second()
        await page.getByRole("heading", { name: "Lesson complete" }).waitFor()
        await fits()
      }
      await launch("crossover")
      await btn("20").click()
      await next()
      for (const n of [5, 20, 40]) {
        await slider.fill(String(n))
        await page.getByText(quote(n).winner, { exact: true }).first().waitFor()
      }
      await page.locator('.ticket-bench figure[data-state="ok"] svg').waitFor()
      if (engine === chromium) {
        await page.setViewportSize({ width: 1280, height: 850 })
        await page
          .locator(".ticket-bench")
          .screenshot({ path: "checks/backstage-cost-desktop.png" })
        await page.setViewportSize(devices[device].viewport)
      } else {
        await page.emulateMedia({ colorScheme: "dark" })
        await page.locator(".ticket-bench").screenshot({ path: "checks/backstage-cost-iphone.png" })
      }
      await btn("Reserved fleet").click()
      await page.getByRole("heading", { name: "Lesson complete" }).waitFor()
      await launch("review")
      await btn("Median API latency").click()
      await second()
      await btn("Retry this lesson").click()
      await btn("Inter-AZ bytes on the inspected paths").click()
      await second()
      await page.getByRole("heading", { name: "Lesson complete" }).waitFor()
      let saved, carry
      for (const [stage, slug] of cutoverSlugs.entries()) {
        const boot = prefix(id(slug))
        if (saved) boot.receipts = saved.receipts
        await launch(slug, boot)
        const r = (await state()).run
        if (carry) assert.deepEqual(r.cutover, carry)
        carry = moveCutover(r.cutover, stage, 0)
        await btn(exercise(r, 0).tiles[0]).click()
        await second()
        await fits()
        saved = await state()
        assert(validMinutes(saved))
      }
      assert.equal(carry.writer, "target")
      assert.deepEqual(errors, [])
      await ctx.close()
      console.log(
        device +
          " passed all seven ticketing lab formats, offline play, branching, receipts and cutover continuity."
      )
    } finally {
      await browser.close()
    }
  }
} finally {
  site.closeAllConnections()
  if (site.listening) site.close()
}
