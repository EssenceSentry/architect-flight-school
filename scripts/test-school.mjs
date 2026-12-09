import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { resolve } from "node:path"
import { pathToFileURL } from "node:url"
import { chromium } from "playwright"

const files = await Promise.all(
  [1, 2, 3, 4, 5].map((i) => readFile(`src/content/domain${i}.json`, "utf8").then(JSON.parse))
)
const tasks = files.flat(),
  bank = new Map(),
  skills = new Set(),
  prompts = new Set()
const skillCounts = [
  [13, 4, 5, 5, 7],
  [5, 4, 6, 6, 3],
  [4, 5, 5, 5],
  [6, 6, 5],
  [4, 5, 7, 5],
]
const official = (url) =>
  ["docs.aws.amazon.com", "aws.amazon.com", "anywhere.eks.amazonaws.com"].includes(
    new URL(url).hostname
  )
for (const t of tasks) {
  for (const l of t.lessons) {
    assert(l.recall?.endsWith("?") || l.recall?.length > 20)
    assert(l.body.length > 60)
    assert(official(l.source), l.source)
    for (const id of l.skills) skills.add(id)
  }
  for (const q of t.questions) {
    assert(!bank.has(q.id))
    assert(!prompts.has(q.prompt))
    bank.set(q.id, q)
    prompts.add(q.prompt)
    assert(t.lessons[q.lesson])
    assert(official(q.source), q.source)
    assert.equal(q.reasons.length, q.options.length)
    assert.equal(new Set(q.correct).size, q.correct.length)
    assert(q.correct.length > 0 && q.correct.every((i) => Number.isInteger(i) && q.options[i]))
    assert(q.correct.length === 1 ? q.options.length === 4 : q.options.length >= 5)
  }
}
const expected = skillCounts.flatMap((d, i) =>
  d.flatMap((count, j) => Array.from({ length: count }, (_, k) => `${i + 1}.${j + 1}.${k + 1}`))
)
assert.deepEqual(skills, new Set(expected))
const browser = await chromium.launch()
try {
  const context = await browser.newContext({
    offline: true,
    viewport: { width: 390, height: 844 },
    hasTouch: true,
  })
  const page = await context.newPage(),
    errors = [],
    requests = []
  page.on("pageerror", (e) => errors.push(e.message))
  page.on("request", (r) => {
    if (/^https?:/.test(r.url())) requests.push(r.url())
  })
  const base = pathToFileURL(resolve("dist/architect-flight-school.html")).href
  const nav = async (hash) => {
    await page.goto(base + "#" + hash)
    await page.locator("main h1").waitFor()
  }
  const state = () =>
    page.evaluate(() => JSON.parse(localStorage.getItem("architect-flight-school.v1")))
  const click = (name) => page.getByRole("button", { name, exact: true }).click()
  const heading = async (text) =>
    page.getByRole("heading", { name: text, exact: true }).first().waitFor()
  await nav("deck")
  await heading("Flight deck")
  assert(await page.locator(".poster img").evaluate((img) => img.complete && img.naturalWidth > 0))
  await click("Start diagnostic")
  await heading("Diagnostic")
  let s = (await state()).active
  assert.equal(s.ids.length, 10)
  const domainCount = (ids) =>
    [1, 2, 3, 4, 5].map((d) => ids.filter((id) => id.startsWith(d + ".")).length)
  assert.deepEqual(domainCount(s.ids), [2, 2, 2, 2, 2])
  const inputs = page.locator(".question fieldset input")
  for (let step = 0; step < 10; step++) {
    s = (await state()).active
    const id = s.ids[step],
      q = bank.get(id),
      answer = [...q.correct]
    if (step === 0) answer[0] = q.options.findIndex((_, i) => !answer.includes(i))
    for (const idx of answer) await inputs.nth(s.orders[id].indexOf(idx)).check()
    if (step === 1) {
      await page.reload()
      await heading("Diagnostic")
      assert.equal(await page.locator("fieldset input:checked").count(), answer.length)
    }
    await click("Check decision")
    await page.locator(".feedback").waitFor()
    if (step === 0) {
      await page.getByRole("link", { name: /Study this decision/ }).click()
      await heading(tasks.find((t) => t.questions.some((q) => q.id === id)).lessons[q.lesson].title)
      await nav("flight")
    }
    await click(step === 9 ? "Finish flight" : "Next decision")
  }
  await heading("Diagnostic debrief")
  let p = await state()
  assert.equal(p.history.length, 1)
  assert.equal(Object.keys(p.cards).length, 10)
  assert.equal(
    Object.values(p.cards).reduce((s, c) => s + c.right, 0),
    9
  )
  await nav("manual")
  await page.getByRole("searchbox").fill("no-such-service-xxx")
  await heading("No matching tasks")
  await click("Clear filters")
  await nav("task/2.5/2")
  await click("Mark as read")
  assert((await state()).read.includes("2.5/2"))
  await nav("practice")
  await page.getByRole("link", { name: /Radio check/ }).click()
  await heading("Radio check")
  for (let i = 0; i < 5; i++) {
    await click("Reveal briefing")
    await click(i ? "Recalled it" : "Again in 10 min")
  }
  await heading("4 of 5 recalled")
  assert.equal(Object.keys((await state()).recalls).length, 5)
  await nav("simulator")
  await page.getByRole("link", { name: /Storm approach/ }).click()
  for (const path of [
    [0, 0, 2, 0, 1],
    [1, 2, 2, 0, 1],
  ]) {
    for (const [step, choice] of path.entries()) {
      await page.locator(".order").nth(choice).click()
      await click(step === 4 ? "Finish incident" : "Advance the clock")
      if (step === 0) {
        await page.reload()
        await heading(choice === 1 ? "One booking is stuck" : "Repair the dispatch lane")
      }
    }
    await heading(path[0] === 1 ? "5 / 5 constraints met" : "4 / 5 constraints met")
    await click("Replay the incident")
  }
  await nav("simulator")
  await page.getByRole("slider").fill("65")
  await click("Run rehearsal")
  await heading("Backlog clears in 10.0 minutes.")
  await click("Disaster recovery")
  await page.getByRole("radio", { name: /Warm standby/ }).check()
  await click("Run rehearsal")
  await heading("Service restored in 12 minutes.")
  await click("Network economics")
  await page.getByRole("radio", { name: /S3 gateway endpoint/ }).check()
  await click("Run rehearsal")
  await heading("Monthly incremental cost: $0.")
  await nav("practice")
  await click("Start mock exam")
  await click("Begin mock exam")
  await heading("Mock exam")
  s = (await state()).active
  assert.equal(s.ids.length, 75)
  assert.equal(new Set(s.ids).size, 75)
  assert.deepEqual(domainCount(s.ids), [19, 19, 11, 11, 15])
  assert.equal(s.fresh.length, 75)
  const id = s.ids[0],
    q = bank.get(id)
  for (const idx of q.correct) await inputs.nth(s.orders[id].indexOf(idx)).check()
  await click("Flag for review")
  await click("Next decision")
  await page.reload()
  await heading("Mock exam")
  assert.equal((await state()).active.index, 1)
  assert.equal(await page.locator(".feedback").count(), 0)
  await click("Submit exam")
  await click("Submit and score")
  await heading("Mock exam debrief")
  p = await state()
  assert.equal(p.history[0].ids.length, 75)
  assert.equal(p.cards[id].right, 1)
  assert.equal(p.cards[s.ids[1]].right, 0)
  await nav("practice")
  await click("Start mock exam")
  await click("Begin mock exam")
  await heading("Mock exam")
  await page.evaluate(() => {
    const key = "architect-flight-school.v1",
      p = JSON.parse(localStorage.getItem(key))
    p.active.deadline = Date.now() - 1000
    localStorage.setItem(key, JSON.stringify(p))
  })
  await page.reload()
  await heading("Mock exam debrief")
  assert.equal((await state()).active, null)
  await nav("logbook")
  const downloadPromise = page.waitForEvent("download")
  await click("Export log")
  const download = await downloadPromise
  const backup = JSON.parse(await readFile(await download.path(), "utf8"))
  assert.equal(backup.history.length, 3)
  page.once("dialog", (d) => d.accept())
  await page.locator("input[type=file]").setInputFiles({
    name: "backup.json",
    mimeType: "application/json",
    buffer: Buffer.from(JSON.stringify(backup)),
  })
  await page.getByText("Flight log restored.").waitFor()
  await page
    .locator("input[type=file]")
    .setInputFiles({ name: "bad.json", mimeType: "application/json", buffer: Buffer.from("{}") })
  await page.getByText(/not a compatible flight log/).waitFor()
  for (const route of [
    "deck",
    "manual",
    "task/1.1",
    "practice",
    "simulator",
    "recall",
    "logbook",
    "debrief/0",
  ]) {
    await nav(route)
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), route)
  }
  await page.evaluate(() => {
    const key = "architect-flight-school.v1",
      p = JSON.parse(localStorage.getItem(key))
    for (const c of Object.values(p.cards)) c.due = 0
    localStorage.setItem(key, JSON.stringify(p))
  })
  await page.reload()
  await nav("practice")
  await click("Start spaced review")
  await heading("Spaced review")
  assert.equal((await state()).active.ids.length, 10)
  assert.deepEqual(errors, [])
  assert.deepEqual(requests, [])
  console.log(
    `PASS: ${tasks.length} tasks, ${skills.size} skills, ${bank.size} scenarios. Offline file, mobile layout, diagnostic, single/multi grading, reload, remediation, recall, three simulations, mock quotas, expiry, backup restore.`
  )
} finally {
  await browser.close()
}
