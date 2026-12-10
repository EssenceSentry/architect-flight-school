import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { once } from "node:events"
import { mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { pathToFileURL } from "node:url"
import { chromium, devices } from "playwright"
import { readServiceCards } from "./read-service-cards.mjs"
import "./course-loader.mjs"

const { course, flightIndex, examples } = await import("../src/course/catalog.ts")
const { campaign, simulate } = await import("../src/journey/campaign.ts")
const { blankMinutes, startMinute, respond, advance, exercise, validMinutes } = await import(
  "../src/minute/model.ts"
)
const { mergeMinutes } = await import("../src/journey/handoff.ts")
const key = "architect-flight-school.v1",
  clock = 1700000000000
function start(s, id, t = clock) {
  return startMinute(s, id, t, crypto.randomUUID(), 42)
}
function finish(s, a = 0, b = 0) {
  const { key, began } = s.run
  s = respond(s, key, 0, [a], began + 20)
  s = advance(s, key)
  const e = exercise(s.run, 1)
  return respond(
    s,
    key,
    1,
    e.kind === "pick" ? [b] : e.kind === "match" ? [0, 1] : [0, 1, 2],
    began + 40
  )
}
function prefix(id) {
  const n = flightIndex.get(id),
    s = blankMinutes()
  for (const f of course.slice(0, n))
    s.cards[f.id] = { attempts: 1, best: 2, level: 1, last: clock, due: clock + 86400000 }
  return s
}
for (const k of ["queues", "routes", "recovery"]) {
  assert(simulate(k, false, 6, false).meets)
  assert(!simulate(k, false, 6, true).meets)
  assert(simulate(k, true, 6, true).meets)
}
assert.equal(campaign.length, 8)
assert.equal(examples.size, 22)
for (const d of ["delivery", "identity", "cost", "continuity", "release"]) {
  const stages = [0, 1, 2].map((i) => course[flightIndex.get("dossier/" + d + "/" + i)])
  assert(
    stages[0].dossier.stage === 0 && stages[1].dossier.stage === 1 && stages[2].dossier.stage === 2
  )
  assert(flightIndex.get(stages[2].id) - flightIndex.get(stages[1].id) > 5)
  assert(flightIndex.get(stages[1].id) - flightIndex.get(stages[0].id) > 5)
  assert(
    stages.every((f) =>
      f.checks.every((c) => c.other && new Set([c.answer, c.foil, c.other]).size === 3)
    )
  )
}
for (const kind of ["queues", "routes", "recovery"])
  assert.notDeepEqual(simulate(kind, true).beats, simulate(kind, false).beats)
assert.equal(simulate("queues", true, 12).beats.at(-1).result, "12 orders available")
assert.equal(simulate("queues", false, 12).beats.at(-1).result, "0 orders available")
assert.equal(simulate("routes", false, 3).beats.at(-1).result, "0 requests arrive")
assert.match(simulate("recovery", true).beats.at(-1).result, /1 min data gap · 6 min downtime/)
const miss = finish(start(blankMinutes(), "1.1/0"), 1)
const selected = start({ ...prefix("review/1.1"), memory: miss.memory }, "review/1.1")
assert.equal(selected.run.variant, "example/1.1/0")
assert(validMinutes(selected))
const first = finish(selected, 1),
  retry = start(first, "review/1.1", clock + 500)
assert.equal(retry.run.variant, first.run.variant)
assert.equal(retry.run.fresh, false)
const old = finish(start(blankMinutes(), "dossier/continuity/2")),
  recent = finish(start(blankMinutes(), "dossier/release/2", clock + 1000))
const merged = mergeMinutes(old, recent)
assert(validMinutes(merged))
assert.equal(Object.keys(merged.receipts).length, 2)
assert.equal(merged.run.lesson, recent.run.lesson)
assert.deepEqual(mergeMinutes(recent, old), merged)
const viewed = start(blankMinutes(), "dossier/continuity/2")
const elsewhere = start(viewed, "1.1/0", clock + 10)
assert.equal(start(elsewhere, "dossier/continuity/2", clock + 30).run.fresh, false)
const fork = start(blankMinutes(), "dossier/continuity/2")
const forked = mergeMinutes(finish(fork, 1), finish(fork, 0))
assert.equal(Object.keys(forked.receipts).length, 2)
assert.equal(Object.values(forked.receipts).filter((r) => r.fresh).length, 1)
assert.deepEqual(mergeMinutes(miss, { ...blankMinutes(), forgotten: clock + 500 }).memory, {})
assert(
  !validMinutes({
    ...old,
    receipts: { bad: { ...Object.values(old.receipts)[0], key: "bad", helped: undefined } },
  })
)

const temp = await mkdtemp(join(tmpdir(), "flight-journey-")),
  port = "48763",
  mobilePort = "48764",
  base = "http://127.0.0.1:" + port,
  phone = "https://localhost:" + mobilePort
const env = {
  ...process.env,
  FLIGHT_PORT: port,
  FLIGHT_MOBILE_PORT: mobilePort,
  FLIGHT_MOBILE_HOST: "localhost",
  FLIGHT_MOBILE_BIND: "127.0.0.1",
  FLIGHT_DATA: temp,
  FLIGHT_MOBILE_DATA: temp,
  FLIGHT_OPENAI_API_KEY: "fixture",
}
const hook = join(temp, "model.mjs")
await writeFile(
  hook,
  `import {writeFileSync} from 'node:fs';const real=globalThis.fetch;globalThis.fetch=(url,init)=>{if(!String(url).startsWith('https://api.openai.com/'))return real(url,init);const p=JSON.parse(init.body);writeFileSync(${JSON.stringify(join(temp, "context"))},p.input[0].content);return Promise.resolve(Response.json({output:[{content:[{text:'Instructor heard your question.'}]}],usage:{input_tokens:2,output_tokens:3}}))}`
)
const procs = [],
  browsers = []
async function launch(args) {
  const p = spawn(process.execPath, args, { env, stdio: ["ignore", "pipe", "pipe"] })
  procs.push(p)
  await Promise.race([
    once(p.stdout, "data"),
    once(p, "exit").then(() => {
      throw Error("test server stopped")
    }),
  ])
}
async function until(fn) {
  for (let n = 0; n < 80; n++) {
    if (await fn()) return
    await new Promise((r) => setTimeout(r, 150))
  }
  throw Error("handoff did not converge")
}
const browser = await chromium.launch()
browsers.push(browser)
try {
  await launch(["--import", hook, "server/classroom.mjs"])
  await launch(["server/mobile.mjs"])
  const token = (await (await fetch(base + "/api/session")).json()).session
  const post = (body, t = token) =>
    fetch(base + "/api/handoff", {
      method: "POST",
      headers: { "Content-Type": "application/json", Origin: base, "X-Flight-Session": t },
      body: JSON.stringify(body),
    })
  const shared = async () => (await (await post({ since: -1 })).json()).minutes
  assert.equal((await post({ since: -1 }, "invalid")).status, 403)
  assert.equal((await post({ revision: 0, minutes: { ...blankMinutes(), run: {} } })).status, 400)
  const phoneCtx = await browser.newContext({ ...devices["Pixel 7"], ignoreHTTPSErrors: true }),
    p = await phoneCtx.newPage()
  p.setDefaultTimeout(10000)
  await p.goto(phone)
  await p
    .getByLabel("Pairing code")
    .fill((await readFile(join(temp, "pairing-code.txt"), "utf8")).trim())
  await p.getByRole("button", { name: "Open classroom" }).click()
  await p.getByRole("button", { name: "Start minute lesson" }).click()
  await readServiceCards(p)
  await p.getByRole("button", { name: "Check my understanding" }).click()
  await p.getByText("Explain your reasoning", { exact: true }).click()
  await p.getByLabel("Which constraint decided it?").fill("I thought each worker got its own copy.")
  await p.getByRole("button", { name: "Open tutor chat" }).click()
  await p.getByLabel("Message the tutor").fill("Does a queue give each subscriber a copy?")
  await p.getByRole("button", { name: "Send message" }).click()
  await p.getByText("Instructor heard your question.", { exact: true }).waitFor()
  await p.getByRole("button", { name: "Close tutor chat" }).click()
  const e = exercise(start(blankMinutes(), "1.1/0").run, 0)
  await p.getByRole("button", { name: e.tiles[1], exact: true }).click()
  await until(async () => {
    const s = await shared()
    return (
      s?.run?.answers.length === 1 &&
      s?.run?.lines?.length === 2 &&
      s?.memory?.["1.1/0"]?.thought.includes("own copy")
    )
  })
  const mac = await browser.newContext(),
    m = await mac.newPage()
  m.setDefaultTimeout(10000)
  await m.goto(base)
  await m.getByRole("button", { name: "Next decision" }).waitFor()
  await m.getByRole("button", { name: "Open tutor chat" }).click()
  await m.getByText("Does a queue give each subscriber a copy?", { exact: true }).waitFor()
  await m.getByLabel("Message the tutor").fill("Why is that requirement decisive?")
  await m.getByRole("button", { name: "Send message" }).click()
  await until(async () =>
    (await readFile(join(temp, "context"), "utf8")).includes(
      "I thought each worker got its own copy."
    )
  )
  await m.getByRole("button", { name: "Close tutor chat" }).click()
  await m.getByRole("button", { name: "Next decision" }).click()
  await m.getByLabel("Shared work backlog").selectOption({ label: "SQS" })
  await m.getByLabel("Independent copies").selectOption({ label: "SNS fanout" })
  await m.getByRole("button", { name: "Check pairs" }).click()
  await until(async () => (await shared())?.run?.end === "complete")
  await p.evaluate(() => window.dispatchEvent(new Event("focus")))
  await p.getByRole("heading", { name: "Review the missed decision" }).waitFor()
  await phoneCtx.setOffline(true)
  await m.getByRole("link", { name: "Back to path", exact: true }).click()
  await m.getByText("Readiness and answer history", { exact: true }).click()
  await m.getByLabel("Show evidence").selectOption("assist")
  await m.locator('[id^="evidence-"] summary').first().click()
  await m.getByText(/First encounter · Help requested/).waitFor()
  await m.locator(".course-backup summary").filter({ hasText: "Instructor memory" }).first().click()
  await m.getByRole("button", { name: "Clear instructor memory" }).click()
  await until(async () => !!(await shared())?.forgotten)
  await phoneCtx.setOffline(false)
  await p.evaluate(() => window.dispatchEvent(new Event("focus")))
  await until(
    async () =>
      await p.evaluate(
        (k) => Object.keys(JSON.parse(localStorage.getItem(k)).minutes.memory).length === 0,
        key
      )
  )
  assert.equal((await post({ revision: 0, minutes: blankMinutes() })).status, 409)
  await m.getByRole("button", { name: "5 lessons", exact: true }).click()
  await m.close()
  await until(async () => (await shared())?.dailyGoal === 5)
  await p.close()
  const offline = await browser.newContext({ ...devices["Pixel 7"], reducedMotion: "reduce" }),
    o = await offline.newPage()
  o.setDefaultTimeout(10000)
  const file = pathToFileURL(resolve("dist/architect-flight-school.html")).href
  await o.goto(file)
  async function seed(s) {
    await o.evaluate(
      ([k, s]) =>
        localStorage.setItem(
          k,
          JSON.stringify({ version: 1, cards: {}, history: [], read: [], active: null, minutes: s })
        ),
      [key, s]
    )
    await o.goto(file + "#path")
    await o.reload()
  }
  for (const id of ["marquee/sold-out", "marquee/merger", "marquee/blackout"]) {
    await seed(prefix(id))
    await o.getByRole("button", { name: "Start minute lesson" }).click()
    await o.getByRole("button", { name: "Try it myself", exact: true }).click()
    await readServiceCards(o)
    const f = course[flightIndex.get(id)]
    await o.getByRole("button", { name: f.checks[0].foil, exact: true }).click()
    await o.getByText("Prediction differed", { exact: true }).waitFor()
    await o.getByRole("button", { name: "Next decision" }).click()
    await o.getByRole("button", { name: f.checks[1].answer, exact: true }).click()
    await o.getByRole("button", { name: "Run original design" }).click()
    await o.getByLabel("Requirement", { exact: true }).selectOption("old")
    await o.getByText("Requirement met", { exact: true }).waitFor()
    await o.getByLabel("Requirement", { exact: true }).selectOption("new")
    await o.getByText("Requirement missed", { exact: true }).waitFor()
    await o.getByRole("button", { name: "Run revised design" }).click()
    assert(await o.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
    if (id === "marquee/sold-out")
      await o.screenshot({ path: "checks/marquee-phone.png", fullPage: true })
  }
  await seed({ ...prefix("review/1.1"), memory: miss.memory })
  await o.getByRole("button", { name: "Start minute lesson" }).click()
  await o.getByRole("button", { name: "Try it myself", exact: true }).click()
  await readServiceCards(o)
  await o
    .getByText(/Keep the museum lights on/)
    .first()
    .waitFor()
  assert.equal(await o.locator(".plate-frame").count(), 0)
  const currentRun = () => o.evaluate((k) => JSON.parse(localStorage.getItem(k)).minutes.run, key)
  const attempt = await currentRun()
  for (const i of [0, 1]) {
    const decision = exercise(attempt, i)
    assert.equal(decision.kind, "pick")
    await o.getByRole("button", { name: decision.tiles[0], exact: true }).click()
    if (i === 0) await o.getByRole("button", { name: "Next decision" }).click()
  }
  const illustrated = o.locator(".lesson-plate")
  assert.match(await illustrated.getAttribute("aria-label"), /Keep the museum lights on/)
  await illustrated.locator(".plate-frame img").evaluate(async (image) => {
    await image.decode()
    if (!image.naturalWidth) throw Error("Adaptive illustration did not load")
  })
  assert.deepEqual(
    await o.evaluate((k) => JSON.parse(localStorage.getItem(k)).minutes.run.helped, key),
    attempt.helped
  )
  const freshId = "dossier/continuity/2",
    cold = finish(start(prefix(freshId), freshId))
  await seed(cold)
  await o.getByText("Readiness and answer history", { exact: true }).click()
  await o.getByRole("button", { name: /1 \/ 1 fresh cases/ }).click()
  await o.locator('[id^="evidence-"] summary').click()
  await o.getByText(/First encounter · No help requested/).waitFor()
  console.log(
    "Verified eight campaign milestones, three two-design fault traces, all five staged exams, adaptive retry identity, memory use and erasure, readiness receipts, paired phone-to-Mac conversation handoff, stale writes and offline reconciliation."
  )
} finally {
  for (const b of browsers) await b.close()
  for (const p of procs.reverse()) {
    if (p.exitCode === null && p.signalCode === null) {
      const done = once(p, "exit")
      p.kill()
      await done
    }
  }
  await rm(temp, { recursive: true, force: true })
}
