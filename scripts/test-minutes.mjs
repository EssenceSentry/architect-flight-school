import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { registerHooks } from "node:module"
import { resolve } from "node:path"
import { pathToFileURL } from "node:url"
import { chromium } from "playwright"

registerHooks({
  resolve(spec, ctx, next) {
    if (ctx.parentURL?.includes("/src/minute/") && /^\.{1,2}\/[\w/-]+$/.test(spec))
      return next(spec + ".ts", ctx)
    return next(spec, ctx)
  },
})
const {
  bites,
  biteById,
  blankMinutes,
  startMinute,
  advance,
  respond,
  expire,
  exercise,
  correctPick,
  tileOrder,
  limit,
  nextBite,
  streak,
  totalXP,
  validMinutes,
} = await import("../src/minute/model.ts")
const { activities } = await import("../src/minute/activities.ts")
const tasks = (
  await Promise.all(
    [1, 2, 3, 4, 5].map(async (d) =>
      JSON.parse(await readFile("src/content/domain" + d + ".json", "utf8"))
    )
  )
).flat()
const keys = tasks.flatMap((t) => t.lessons.map((_, i) => t.id + "/" + i))
assert.deepEqual(
  bites.map((b) => b.id),
  keys
)
assert.equal(new Set(keys).size, 123)
assert.equal(new Set(tasks.flatMap((t) => t.lessons.flatMap((l) => l.skills))).size, 115)
const examText = new Set(tasks.flatMap((t) => t.questions.map((q) => q.prompt)))
const boot = Date.UTC(2026, 11, 9, 12),
  day = 86400000
const solution = (e) => (e.kind === "pick" ? [0] : e.kind === "match" ? [0, 1] : [0, 1, 2])
function complete(state, id, time, miss = false) {
  let s = startMinute(state, id, time, "r-" + time, 22013)
  s = respond(s, s.run.key, 0, [miss ? 1 : 0], time + 4000)
  s = advance(s, s.run.key, time + 6000)
  return respond(s, s.run.key, 1, solution(exercise(s.run, 1)), time + 10000)
}
let longest = 0,
  variants = 0
for (const b of bites) {
  assert.equal(b.checks.length, 2)
  let s = blankMinutes()
  for (let k = 0; k < 2; k++) {
    const start = boot + k * day,
      r = startMinute(s, b.id, start, "a", 294)
    const words = [b.title, b.rule]
    for (let i = 0; i < 2; i++) {
      const e = exercise(r.run, i)
      words.push(e.prompt, e.why, ...e.tiles, ...(e.clues ?? []))
      assert(!examText.has(e.prompt))
      assert(new Set(e.tiles).size === e.tiles.length)
      assert(e.tiles.every((t) => t.length && t.split(/\s+/).length <= 12))
      assert.deepEqual(
        [...tileOrder(r.run, i)].sort(),
        e.tiles.map((_, j) => j)
      )
      assert(correctPick(e, solution(e)))
      assert(!correctPick(e, [1]))
    }
    const wc = words.join(" ").trim().split(/\s+/).length
    longest = Math.max(longest, wc)
    assert(wc <= 75, b.id + " word count " + wc)
    // A conservative reading budget of 120 words/minute plus 20 seconds for input.
    assert(wc * 0.5 + 20 <= 60)
    assert.equal(respond(r, "stale", 0, [0], start + 50), r)
    assert.equal(respond(r, "a", 0, [0, 1], start + 10), r)
    const first = respond(r, "a", 0, [0], start + 20)
    assert.equal(respond(first, "a", 0, [0], start + 30), first)
    const last = advance(first, "a", start + 40)
    assert.equal(
      respond(last, "a", 1, solution(exercise(last.run, 1)), start + limit).run.end,
      "elapsed"
    )
    const ok = respond(last, "a", 1, solution(exercise(last.run, 1)), start + limit - 1)
    assert.equal(ok.run.end, "complete")
    assert(validMinutes(ok))
    s = complete(s, b.id, start)
    assert.equal(s.cards[b.id].best, 2)
    assert.equal(s.run.earned, 15)
    assert(validMinutes(s))
    variants++
  }
}
for (const id of Object.keys(activities)) assert(biteById.has(id))
let s = complete(blankMinutes(), keys[0], boot, true)
assert.equal(s.run.earned, 7)
assert.equal(s.cards[keys[0]].due, s.run.ended + 600000)
assert.equal(nextBite(s, s.cards[keys[0]].due).id, keys[0])
assert.equal(nextBite(s, s.cards[keys[0]].due - 1).id, keys[1])
s = complete(s, keys[0], boot + 20000)
assert.equal(s.run.earned, 8)
assert.equal(totalXP(s), 15)
const due = s.cards[keys[0]].due
s = complete(s, keys[0], boot + 40000)
assert.equal(s.run.earned, 0)
assert.equal(s.cards[keys[0]].due, due)
for (const interval of [3, 7, 14, 30, 30]) {
  s = complete(s, keys[0], s.cards[keys[0]].due)
  assert.equal(s.cards[keys[0]].due - s.run.ended, interval * day)
}
assert.equal(
  streak({ ...s, days: { "2026-12-01": { x: 2 }, "2026-12-02": { x: 2 } } }, "2026-12-03"),
  2
)
assert.equal(streak({ ...s, days: { "2026-12-01": { x: 2 } } }, "2026-12-03"), 0)
assert(!validMinutes({ ...s, run: { ...s.run, ended: s.run.began + limit + 1 } }))
assert(!validMinutes({ ...s, days: { "2026-02-30": {} } }))
const expired = expire(startMinute(blankMinutes(), keys[0], boot, "a", 0), boot + 100000)
assert.equal(expired.run.ended, boot + limit)
assert.deepEqual(expired.cards, {})
assert(validMinutes(expired))
const browser = await chromium.launch()
try {
  const pg = await browser.newPage({
    viewport: { width: 1240, height: 860 },
    reducedMotion: "reduce",
  })
  const errors = []
  pg.on("pageerror", (e) => errors.push(e.message))
  const state = () =>
    pg.evaluate(() => JSON.parse(localStorage.getItem("architect-flight-school.v1")))
  const base = pathToFileURL(resolve("dist/architect-flight-school.html")).href,
    nav = async (route) => {
      await pg.goto(base + "#" + route)
      await pg.locator("main h1").waitFor()
    }
  const button = (name) => pg.getByRole("button", { name, exact: true }),
    heading = (name) => pg.getByRole("heading", { name, exact: true }).first().waitFor()
  await nav("deck")
  await pg.getByRole("link", { name: "One-minute lesson path", exact: true }).click()
  await heading("Your lesson path")
  await button("1 lesson").click()
  await pg.screenshot({ path: "checks/minute-map.png", fullPage: true })
  await button("Start minute lesson").click()
  await button("SQS queue").focus()
  await pg.keyboard.press("Enter")
  await pg.getByRole("status").filter({ hasText: "Correct" }).waitFor()
  await pg.reload()
  await button("Next decision").click()
  await pg.getByLabel("Shared work backlog").selectOption({ label: "SQS" })
  await pg.getByLabel("Independent copies").selectOption({ label: "SNS fanout" })
  await button("Check pairs").click()
  await heading("Perfect flight")
  await pg.getByText(/Daily goal reached/).waitFor()
  const finished = await state()
  assert.equal(totalXP(finished.minutes), 15)
  assert.equal(Object.keys(finished.studyDays)[0] !== undefined, true)
  await pg.getByRole("link", { name: "Full briefing" }).click()
  await pg.getByRole("link", { name: "Practice in one minute" }).click()
  await button("Start minute lesson").click()
  await button("SQS queue").click()
  await button("Next decision").click()
  await button("Both consumers to one queue").click()
  await heading("Lesson complete")
  assert.equal(totalXP((await state()).minutes), 15)
  await nav("minute/1.1/2")
  await button("Start minute lesson").click()
  await button("Kinesis Data Streams").click()
  await button("Next decision").click()
  await button("Land files in S3").click()
  await button("Reset order").click()
  for (const tile of ["Capture records", "Land files in S3", "Query with Athena"])
    await button(tile).click()
  await button("Check order").click()
  await heading("Perfect flight")
  await nav("minute/4.2/0")
  await button("Start minute lesson").click()
  await button("RTO").click()
  await pg.clock.install({ time: new Date((await state()).minutes.run.began + 30000) })
  await pg.clock.fastForward(30000)
  await heading("Time to land")
  const timed = (await state()).minutes.run
  assert.equal(timed.end, "elapsed")
  assert.equal(timed.ended - timed.began, limit)
  assert.equal(timed.answers.length, 1)
  await pg.reload()
  await heading("Time to land")
  await button("Retry this lesson").click()
  const away = (await state()).minutes.run
  await nav("deck")
  await pg.clock.fastForward(70_000)
  await nav("minute/play")
  await heading("Time to land")
  assert.equal((await state()).minutes.run.ended, away.began + limit)
  await nav("logbook")
  const wait = pg.waitForEvent("download")
  await button("Export log").click()
  const data = await readFile(await (await wait).path())
  const restored = await browser.newPage()
  await restored.goto(base + "#logbook")
  restored.on("dialog", (d) => d.accept())
  await restored
    .locator("input[type=file]")
    .setInputFiles({ name: "log.json", mimeType: "application/json", buffer: data })
  await restored.getByText("Flight log restored.").waitFor()
  assert.deepEqual(
    await restored.evaluate(
      () => JSON.parse(localStorage.getItem("architect-flight-school.v1")).minutes
    ),
    JSON.parse(data).minutes
  )
  await restored.close()
  await pg.setViewportSize({ width: 390, height: 844 })
  await nav("minute")
  await heading("Your lesson path")
  for (const d of [1, 2, 3, 4, 5]) {
    await pg.getByLabel("Exam domain").selectOption(String(d))
    assert(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  }
  await nav("minute/2.2/3")
  await button("Start minute lesson").click()
  await heading(biteById.get("2.2/3").checks[0].prompt)
  assert(await pg.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await pg.screenshot({ path: "checks/minute-phone.png", fullPage: true })
  assert.deepEqual(errors, [])
  console.log(
    "Passed",
    variants,
    "first and repeat lesson runs across 115 skills. Longest",
    longest,
    "words. Tested the 60-second boundary, expiry after reload, spaced review, streaks, XP, keyboard-accessible exercises, backup restore, and phone layout."
  )
} finally {
  await browser.close()
}
