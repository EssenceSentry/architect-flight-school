import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { resolve } from "node:path"
import { pathToFileURL } from "node:url"
import { chromium } from "playwright"
import { readServiceCards } from "./read-service-cards.mjs"

import "./course-loader.mjs"

const {
  bites,
  biteById,
  blankMinutes,
  startMinute,
  advance,
  respond,
  resumeLegacy,
  exercise,
  correctPick,
  tileOrder,
  nextBite,
  frontier,
  finishReading,
  flightFor,
  showDemonstration,
  isUnlocked,
  launchFlight,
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
const solution = (e) =>
  e.kind === "pick" ? [0] : e.kind === "match" ? [0, 1] : e.tiles.map((_, i) => i)
function firstAnswer(run, wrong) {
  const a = solution(exercise(run, 0))
  if (!wrong) return a
  return a.length === 1 ? [1] : [a[1], a[0], ...a.slice(2)]
}
function complete(state, id, time, miss = false) {
  let s = startMinute(state, id, time, "r-" + time, 22013)
  s = respond(s, s.run.key, 0, firstAnswer(s.run, miss), time + 4000)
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
    const ok = respond(last, "a", 1, solution(exercise(last.run, 1)), start + 2 * day)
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
const { course, chapters, units, flightById, examples } = await import("../src/course/catalog.ts")
const { teachingParagraph } = await import("../src/course/teaching.ts")
const { mergeMinutes } = await import("../src/journey/handoff.ts")
let s = complete(blankMinutes(), keys[0], boot, true)
assert.equal(s.run.earned, 7)
assert.equal(s.cards[keys[0]].due, s.run.ended + 600000)
assert.equal(nextBite(s, s.cards[keys[0]].due).id, course[1].id)
assert.equal(nextBite(s, s.cards[keys[0]].due - 1).id, course[1].id)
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
assert(!validMinutes({ ...s, run: { ...s.run, ended: s.run.began - 1 } }))
assert(!validMinutes({ ...s, days: { "2026-02-30": {} } }))
const legacy = startMinute(blankMinutes(), keys[0], boot, "legacy", 0)
legacy.run.end = "elapsed"
legacy.run.ended = boot + 60000
legacy.run.answers = [[0]]
assert(validMinutes(legacy))
assert.deepEqual(resumeLegacy(legacy).run.answers, [[0]])
assert.equal(resumeLegacy(legacy).run.end, null)
const paragraphs = [...course, ...examples.values()].map((f) => {
  const paragraph = teachingParagraph(f)
  assert(paragraph && !/[\n\r]|undefined/.test(paragraph), f.id)
  const words = paragraph.split(/\s+/).length
  assert(words >= 25 && words <= 105, f.id + " teaching paragraph: " + words)
  return paragraph
})
assert.equal(new Set(paragraphs).size, paragraphs.length)
assert.deepEqual(
  course.slice(0, 4).map((f) => f.id),
  ["1.1/0", "field/1.1/0/0", "field/1.1/0/1", "case/1.1-q01"]
)
const wirePositions = course.flatMap((f, i) => (f.id.startsWith("wire/fanout/") ? [i] : []))
assert(wirePositions.every((n, i) => !i || n - wirePositions[i - 1] > 1))
const reading = launchFlight(blankMinutes(), course[0].id, boot, "reading", 0)
assert.equal(finishReading(reading, "stale", boot + 10), reading)
const read = finishReading(reading, "reading", boot + 10)
assert(validMinutes(read))
assert.equal(frontier(read), 1)
assert.equal(totalXP(read), 0)
assert.deepEqual(read.cards, {})
assert.equal(Object.keys(read.receipts ?? {}).length, 0)
assert.equal(mergeMinutes(blankMinutes(), read).studied[course[0].id], boot + 10)
assert(!validMinutes({ ...read, run: { ...reading.run, practice: "yes" } }))
const instrument = startMinute(blankMinutes(), course[wirePositions[0]].id, boot, "lab", 0)
assert.equal(finishReading(instrument, "lab", boot + 10), instrument)
const { isReading } = await import("../src/course/types.ts")
let passive = blankMinutes()
let demoCount = 0
for (const [index, f] of course.entries()) {
  const time = boot + index + 1,
    key = "read-" + index
  passive = launchFlight(passive, f.id, time, key, index)
  if (isReading(f)) passive = finishReading(passive, key, time)
  else {
    passive = showDemonstration(passive, key, time)
    assert(passive.run.demonstrating, f.id)
    assert.equal(respond(passive, key, 0, [0], time), passive)
    assert.equal(showDemonstration(passive, key, time), passive)
    demoCount++
  }
  assert.equal(frontier(passive), index + 1)
}
assert(validMinutes(passive))
assert.equal(totalXP(passive), 0)
assert.deepEqual(passive.cards, {})
assert.equal(Object.keys(passive.receipts ?? {}).length, 0)
assert.equal(Object.keys(passive.demonstrations).length, demoCount)
assert.equal(showDemonstration(reading, "reading", boot), reading)
assert.equal(showDemonstration(instrument, "stale", boot), instrument)
const watched = showDemonstration(instrument, "lab", boot + 1)
const answered = respond(instrument, "lab", 0, [0], boot + 2)
const merged = mergeMinutes(watched, answered)
assert(validMinutes(merged))
assert.equal(merged.receipts.lab.fresh, false)
assert.equal(merged.run.fresh, false)
console.log("Verified the full ungraded path including " + demoCount + " worked demonstrations.")
console.log(
  "Verified " +
    paragraphs.length +
    " individual teaching paragraphs, reading records, delayed wiring practice and earlier progress compatibility."
)
assert.equal(course.length, flightById.size)
assert.equal(chapters.length, 22)
assert(course.length >= 400)
assert.equal(course.filter((f) => f.category === "Tradeoff").length, 21)
const cases = units.flatMap((t) => t.questions.map((q) => "case/" + q.id))
assert.equal(cases.length, 126)
for (const id of cases) assert(flightById.has(id))
assert.equal(course.filter((f) => f.id.startsWith("brief/")).length, 14)
assert.equal(
  new Set(
    course.filter((f) => f.id.startsWith("sim/")).map((f) => f.id.split("/").slice(0, 3).join("/"))
  ).size,
  14
)
assert.equal(course.filter((f) => f.id.startsWith("desk/")).length, 30)
assert.equal(course.filter((f) => f.id.startsWith("wire/")).length, 15)
assert.equal(course.filter((f) => f.id.startsWith("checkpoint/")).length, 21)
assert.equal(course.filter((f) => f.id.startsWith("final/")).length, 5)
const taught = new Set(),
  prefixes = []
let linear = blankMinutes(),
  maxWords = 0
for (const [i, f] of course.entries()) {
  assert.equal(frontier(linear), i)
  if (i < course.length - 1) assert.equal(launchFlight(linear, course[i + 1].id), linear)
  if (f.id.startsWith("how/")) taught.add(f.id.slice(4))
  if (f.lab) {
    assert(taught.has(f.lab.kind))
    assert.notEqual(f.lab.observe(0).reading, f.lab.observe(1).reading, f.id)
    assert.notEqual(f.lab.observe(0).answer, f.lab.observe(1).answer, f.id)
  }
  const time = boot + i * 60000
  for (const choice of [0, 1]) {
    let trial = launchFlight(linear, f.id, time, "course-test", i)
    trial = respond(trial, trial.run.key, 0, firstAnswer(trial.run, choice), time + 2000)
    trial = advance(trial, trial.run.key, time + 3000)
    const e = exercise(trial.run, 1),
      obs = f.lab?.observe(choice)
    if (obs) assert.equal(e.tiles[0], obs.answer)
    const words = [
      f.title,
      f.rule,
      ...f.checks.slice(0, 1).flatMap((c) => Object.values(c)),
      e.prompt,
      ...e.tiles,
      ...(e.clues ?? []),
      e.why,
      obs?.reading,
    ]
      .filter(Boolean)
      .join(" ")
      .split(/\s+/).length
    assert(
      words <= (f.category === "Field lesson" ? 145 : 90),
      f.id + " has " + words + " lesson words"
    )
    maxWords = Math.max(words, maxWords)
    trial = respond(trial, trial.run.key, 1, solution(e), time + 8000)
    assert(validMinutes(trial), f.id)
    assert.equal(frontier(trial), i + 1)
  }
  prefixes.push(linear)
  linear = complete(linear, f.id, time)
}
assert.equal(frontier(linear), course.length)
const orphan = complete(blankMinutes(), course.at(-1).id, boot)
assert.equal(frontier(orphan), 0)
assert(!isUnlocked(orphan, course.at(-1).id))
console.log(
  "Traversed " +
    course.length +
    " consecutive lessons and both outcome branches. Longest practice script: " +
    maxWords +
    " words."
)
const browser = await chromium.launch()
try {
  const page = await browser.newPage({
    viewport: { width: 1280, height: 850 },
    reducedMotion: "reduce",
  })
  const base = pathToFileURL(resolve("dist/architect-flight-school.html")).href,
    key = "architect-flight-school.v1"
  const errors = []
  page.on("pageerror", (e) => errors.push(e.message))
  const state = () => page.evaluate((key) => JSON.parse(localStorage.getItem(key)), key)
  const btn = (name) => page.getByRole("button", { name, exact: true })
  const heading = (name) => page.getByRole("heading", { name, exact: true }).first().waitFor()
  const nav = async (hash) => {
    await page.goto(base + "#" + hash)
    await page.locator("main h1:visible").waitFor()
  }
  const start = async () => {
    await btn("Start minute lesson").click()
    await page.locator(".player-top").waitFor()
  }
  async function setProgress(minutes) {
    await page.evaluate(
      ({ minutes, key }) =>
        localStorage.setItem(
          key,
          JSON.stringify({ version: 1, cards: {}, history: [], read: [], active: null, minutes })
        ),
      { minutes, key }
    )
    await page.reload()
    await heading("Your lesson path")
  }
  async function step(f, i, wrong = false) {
    await readServiceCards(page)
    if (i === 0 && (await btn("Try it myself").isVisible())) await btn("Try it myself").click()
    if (i === 0 && (await btn("Check my understanding").count()))
      await btn("Check my understanding").click()
    await readServiceCards(page)
    const p = await state(),
      r = p.minutes.run,
      e = exercise(r, i)
    if (i === 0 && f.lab) {
      await page.getByLabel(f.lab.control, { exact: true }).selectOption(String(wrong ? 1 : 0))
      await page.getByLabel("Predict the observation").selectOption(String(wrong ? 1 : 0))
      await btn(f.lab.verb).click()
      await page
        .getByText(f.lab.observe(wrong ? 1 : 0).reading, { exact: true })
        .first()
        .waitFor()
    } else if (e.kind === "pick") {
      await btn(e.tiles[wrong ? 1 : 0]).click()
    } else if (e.kind === "match") {
      for (const [j, c] of e.clues.entries()) await page.getByLabel(c).selectOption(String(j))
      await btn("Check pairs").click()
    } else {
      for (const label of e.tiles) await btn(label).click()
      await btn("Check order").click()
    }
  }
  await nav("simulator")
  await heading("Your lesson path")
  assert.equal(new URL(page.url()).hash, "#path")
  assert.equal(await page.locator(".trail-current").count(), 1)
  assert.equal(await page.locator(".trail-locked").count(), 5)
  await page.getByRole("link", { name: "Later lessons" }).click()
  await page.getByRole("link", { name: /My place/ }).click()
  await btn("1 lesson").click()
  await page.screenshot({ path: "checks/linear-path.png" })
  await start()
  await heading("Amazon SQS")
  assert.match(
    await page.locator(".foundation-card .study-paragraph").innerText(),
    /waiting line for work/
  )
  assert.equal(await page.locator(".study-question, .bite-options").count(), 0)
  await btn("Continue").click()
  await heading("Amazon SNS")
  const firstRun = (await state()).minutes.run
  await page.getByRole("link", { name: "Previous card" }).click()
  await heading("Amazon SQS")
  await page.getByRole("link", { name: "Resume learning" }).click()
  await heading("Amazon SNS")
  assert.deepEqual((await state()).minutes.run, firstRun)
  await page.reload()
  await heading("Amazon SNS")
  assert.match(
    await page.locator(".foundation-card .study-paragraph").innerText(),
    /subscriber is a destination/
  )
  await btn("Continue").click()
  await heading("One copy or many?")
  const introduced = (await state()).minutes
  assert.deepEqual(Object.keys(introduced.introduced), ["Amazon SQS", "Amazon SNS"])
  assert.equal(frontier(introduced), 0)
  assert.equal(totalXP(introduced), 0)
  assert.deepEqual(Object.keys(mergeMinutes(blankMinutes(), introduced).introduced).sort(), [
    "Amazon SNS",
    "Amazon SQS",
  ])
  assert(!validMinutes({ ...introduced, introduced: { "Unknown service": 1 } }))
  assert.match(exercise({ ...introduced.run, exerciseVersion: undefined }, 1).tiles[2], /^ECR$/)
  assert.match(exercise(introduced.run, 1).tiles[2], /Direct call/)
  for (const f of course.slice(0, 4)) {
    const newServices = await readServiceCards(page)
    if (f.id === "field/1.1/0/0") {
      assert.deepEqual(newServices, [])
      await page.getByText("Technical detail", { exact: true }).click()
      await heading("Amazon EventBridge")
      await page.getByText("Technical detail", { exact: true }).click()
    }
    await heading(f.title)
    assert.equal(await page.locator(".study-paragraph").innerText(), teachingParagraph(f))
    assert.equal(await page.locator(".bite-options").count(), 0)
    await btn("Continue reading").click()
  }
  await page.reload()
  await heading(course[4].title)
  const afterReading = (await state()).minutes
  await page.getByRole("link", { name: "Previous lesson" }).click()
  await heading(course[3].title)
  await page.getByRole("link", { name: "Back to lesson path" }).click()
  await page.getByRole("link", { name: /Revisit lesson 2 ·/ }).click()
  await heading(course[1].title)
  await page.goBack()
  await heading("Your lesson path")
  await page.goForward()
  await heading(course[1].title)
  await page.reload()
  await heading(course[1].title)
  await page.getByRole("link", { name: "Resume learning" }).click()
  await heading(course[4].title)
  assert.deepEqual((await state()).minutes, afterReading)
  assert.equal(frontier(afterReading), 4)
  assert.deepEqual(afterReading.cards, {})
  assert.equal(Object.keys(afterReading.receipts ?? {}).length, 0)
  await nav("path")
  await setProgress(blankMinutes())
  await start()
  await step(course[0], 0, true)
  await page.reload()
  await btn("Next decision").click()
  await step(course[0], 1)
  await heading("Review the missed decision")
  assert.equal(frontier((await state()).minutes), 1)
  await btn("Retry this lesson").click()
  const firstWire = course.findIndex((f) => f.lab?.kind === "wiring")
  for (let i = 0; i <= firstWire; i++) {
    const f = course[i]
    await step(f, 0)
    await btn("Next decision").click()
    await step(f, 1)
    await heading("Lesson complete")
    if (i < firstWire) await btn("Next minute lesson").click()
  }
  await nav("practice")
  await heading("Your lesson path")
  assert.equal(frontier((await state()).minutes), firstWire + 1)
  await page.getByText("Back up or restore progress", { exact: true }).click()
  const download = page.waitForEvent("download")
  await btn("Export log").click()
  const bytes = await readFile(await (await download).path())
  const exported = JSON.parse(bytes)
  assert.equal(frontier(exported.minutes), firstWire + 1)
  page.on("dialog", (d) => d.accept())
  await page
    .locator("input[type=file]")
    .setInputFiles({ name: "log.json", mimeType: "application/json", buffer: bytes })
  await page.getByText("Flight log restored.").waitFor()
  for (const route of [
    "manual",
    "practice",
    "mock",
    "studio/dispatch/1",
    "minute/5.4/1",
    "wiring",
    "deck",
    "logbook",
  ]) {
    await nav(route)
    await heading("Your lesson path")
    assert.equal(new URL(page.url()).hash, "#path")
  }
  await page.setViewportSize({ width: 390, height: 844 })
  await setProgress(prefixes[firstWire])
  await start()
  assert(await btn("Show me what happens").isVisible())
  assert(await btn("Try it myself").isVisible())
  await btn("Show me what happens").click()
  await heading("What happens when billing pauses?")
  await page.getByText("1 order waiting", { exact: true }).waitFor()
  await page.getByText("1 ticket issued", { exact: true }).waitFor()
  const viewed = (await state()).minutes
  assert.equal(viewed.run.answers.length, 0)
  assert.equal(frontier(viewed), firstWire + 1)
  assert.equal(viewed.receipts?.[viewed.run.key], undefined)
  assert.equal(totalXP(viewed), totalXP(prefixes[firstWire]))
  await page.reload()
  await heading("What happens when billing pauses?")
  assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth))
  await page
    .locator(".worked-example:visible")
    .screenshot({ path: "checks/worked-fanout-phone.png" })
  await btn("Continue reading").click()
  assert.equal((await state()).minutes.run.lesson, course[firstWire + 1].id)
  await nav("path?lesson=" + encodeURIComponent(course[firstWire].id))
  await page.locator(".trail-row", { hasText: "Demonstration viewed" }).click()
  await heading("What happens when billing pauses?")
  await page.getByText("What if admissions pauses too?").click()
  await btn("Try it myself").click()
  await page.waitForURL((url) => url.hash === "#minute/play")
  await page.locator("main > div:not([hidden]) > .minute-player").waitFor()
  await step(course[firstWire], 0)
  await btn("Next decision").click()
  await step(course[firstWire], 1)
  const practiced = (await state()).minutes
  assert.equal(practiced.cards[course[firstWire].id].best, 2)
  assert.equal(practiced.receipts[practiced.run.key].fresh, false)
  assert.equal(frontier(practiced), firstWire + 1)
  await nav("path")
  const samples = [
    ...new Set(course.filter((f) => f.lab).map((f) => f.id.split("/").slice(0, 2).join("/"))),
  ]
  for (const name of samples) {
    const idx = course.findIndex(
        (f) => (f.lab && f.id.startsWith(name + "/")) || (f.lab && f.id === name)
      ),
      f = course[idx]
    await setProgress(prefixes[idx])
    await start()
    await readServiceCards(page)
    await btn("Try it myself").click()
    await readServiceCards(page)
    if (f.lab.circuit) await page.getByRole("img", { name: /Network diagram/ }).waitFor()
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), f.id)
    await step(f, 0)
    await btn("Next decision").click()
    if (f.id.startsWith("sim/dispatch"))
      await page.screenshot({ path: "checks/mobile-simulation.png" })
    await step(f, 1)
    await heading("Lesson complete")
    await nav("path")
  }
  await setProgress(prefixes[course.length - 1])
  await start()
  await step(course.at(-1), 0)
  await btn("Next decision").click()
  await step(course.at(-1), 1)
  await btn("View completed path").click()
  await heading("You finished the path")
  await setProgress(blankMinutes())
  await start()
  await step(course[0], 0)
  const run = (await state()).minutes.run
  await page.clock.install({ time: new Date(run.began + 30000) })
  await page.clock.fastForward(3 * day)
  await page.reload()
  assert.equal((await state()).minutes.run.key, run.key)
  await nav("path")
  await btn("Resume minute lesson").click()
  await btn("Next decision").click()
  await step(course[0], 1)
  await heading("Lesson complete")
  assert.equal(await page.locator(".minute-clock").count(), 0)
  // Restore each standalone example through the same validated storage event as a second tab.
  for (const f of course.filter((f) => !isReading(f))) {
    const current = startMinute(blankMinutes(), f.id, boot, "restore-" + f.id, 14)
    const restored = showDemonstration(current, current.run.key, boot + 1)
    const profile = {
      version: 1,
      cards: {},
      read: [],
      history: [],
      active: null,
      minutes: restored,
    }
    await page.evaluate(
      ([key, profile]) => {
        const newValue = JSON.stringify(profile)
        localStorage.setItem(key, newValue)
        window.dispatchEvent(new StorageEvent("storage", { key, newValue }))
      },
      [key, profile]
    )
    const example = page.getByRole("region", { name: "Worked example" })
    await page
      .getByRole("heading", { name: flightFor(restored.run).title, exact: true, level: 1 })
      .waitFor()
    await example.waitFor()
    assert((await example.innerText()).trim().length > 50, f.id)
    assert.equal(await btn("Continue reading").count(), 1, f.id)
  }
  console.log("Rendered each of the " + demoCount + " worked examples in the offline application.")
  assert.deepEqual(errors, [])
  console.log(
    "Verified linear browser progression, guided instruments, both scoring outcomes, graduation, backup, phone sizing and multi-day resume."
  )
} finally {
  await browser.close()
}
