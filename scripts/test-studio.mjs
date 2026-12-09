import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { once } from "node:events"
import { mkdir, mkdtemp, readFile, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join, resolve } from "node:path"
import { DatabaseSync } from "node:sqlite"
import { pathToFileURL } from "node:url"
import { chromium } from "playwright"

const tmp = await mkdtemp(join(tmpdir(), "flight-school-test-"))
const mock = join(tmp, "upstream.mjs")
await writeFile(
  mock,
  `globalThis.fetch=async(url,opt)=>{const req=JSON.parse(opt.body);if(url!=="https://api.openai.com/v1/responses"||req.store!==false||req.model!=="gpt-5.4-mini"||!req.input.length)throw Error("Incorrect OpenAI request");const last=req.input.at(-1).content;if(last==="Trigger rate limit")return Response.json({error:{code:"rate_limit_exceeded"}},{status:429});return Response.json({model:req.model,usage:{input_tokens:123,output_tokens:45},output:[{content:[{type:"output_text",text:"Test reply for "+last}]}]})}`
)
const server = spawn(process.execPath, ["--import", mock, "server/classroom.mjs"], {
  env: {
    ...process.env,
    FLIGHT_PORT: "48732",
    FLIGHT_DATA: tmp,
    FLIGHT_OPENAI_API_KEY: "unit-test-value",
  },
  stdio: ["ignore", "pipe", "pipe"],
})
let browser
try {
  await Promise.race([
    once(server.stdout, "data"),
    once(server, "exit").then(() => {
      throw Error("Test classroom failed to start")
    }),
  ])
  const base = "http://127.0.0.1:48732",
    raw = await (await fetch(base)).text()
  assert(!raw.includes("unit-test-value"))
  const token = raw.match(/name="flight-session" content="([^"]+)"/)?.[1]
  assert(token)
  const post = (origin, session) =>
    fetch(base + "/api/tutor", {
      method: "POST",
      headers: { Origin: origin, "Content-Type": "application/json", "X-Flight-Session": session },
      body: JSON.stringify({
        role: "customer",
        context: "Test",
        messages: [{ role: "user", content: "Hello" }],
      }),
    })
  assert.equal((await post("https://example.org", token)).status, 403)
  assert.equal((await post(base, "bad")).status, 403)
  browser = await chromium.launch()
  const page = await browser.newPage({
    reducedMotion: "reduce",
    viewport: { width: 1350, height: 900 },
  })
  const errors = []
  page.on("pageerror", (e) => errors.push(e.message))
  const click = (name) => page.getByRole("button", { name, exact: true }).click()
  const heading = (name) => page.getByRole("heading", { name, exact: true }).first().waitFor()
  const ask = async (q) => {
    await page.getByLabel("Your message").fill(q)
    await click("Send")
    await page
      .locator(".chat-line.assistant")
      .filter({ hasText: "Test reply for " + q })
      .waitFor()
  }
  await page.goto(base)
  await click("Ask instructor")
  await ask("Explain recovery time")
  await click("Close conversation")
  await page.getByRole("link", { name: "Enter design studio" }).click()
  await page.locator("h1").filter({ hasText: "Architecture studio" }).waitFor()
  assert.equal(await page.locator(".mission-card").count(), 7)
  await page.locator('.mission-card[href="#studio/storm/0"]').click()
  await heading("Storm over the hub")
  await click("Interview customer")
  await ask("What is your recovery deadline?")
  await click("Close conversation")
  const controls = page.locator(".controls select")
  await page.locator(".controls textarea").fill("Pilot light misses our recovery deadline.")
  await click("Run simulation")
  await click("Jump to end")
  await page.getByText("Recovery time · Missed", { exact: true }).waitFor()
  await controls.nth(0).selectOption("1")
  await controls.nth(1).selectOption("1")
  await controls.nth(2).selectOption("1")
  await click("Run simulation")
  await heading("4 of 4 constraints met")
  await page.getByText("┄ Prior run", { exact: true }).waitFor()
  await click("Advance one step")
  assert.equal(await page.getByLabel("Trace position").inputValue(), "1")
  await click("Jump to end")
  assert.equal(await page.getByLabel("Trace position").inputValue(), "35")
  await click("Debrief with OpenAI")
  await ask("Compare the two replays")
  await page.getByLabel("Your message").fill("Trigger rate limit")
  await click("Send")
  await page.getByText(/OpenAI rejected the request/).waitFor()
  await click("Close conversation")
  await page.reload()
  await heading("4 of 4 constraints met")
  await mkdir("checks", { recursive: true })
  await page.screenshot({ path: "checks/studio-desktop.png", fullPage: true })
  await page.goto(base + "/#logbook")
  await heading("Flight tests")
  await page.goto(base + "/#studio/storm/1")
  await heading("Storm over the hub")
  assert.equal(await page.getByRole("button", { name: "Jump to end" }).count(), 0)
  await page.goto(base + "/#studio")
  await page.getByRole("link", { name: "Begin a client checkride" }).click()
  await heading("Win the design review")
  await page.getByLabel("Customer engagement").selectOption("edge")
  await heading("Architect's memo")
  assert(await page.getByRole("button", { name: "Submit design for testing" }).isDisabled())
  await click("Interview service owner")
  await ask("What frustrates passengers?")
  await click("Close conversation")
  await click("Read written brief")
  await page.getByLabel("Acceptance criteria").fill("Fresh departure boards during peak traffic.")
  await page.getByLabel("Design rationale").fill("Measure the hit ratio and staleness together.")
  await page.locator(".controls select").first().selectOption("2")
  await click("Submit design for testing")
  await click("Defend design with OpenAI")
  await ask("Which constraint did I miss?")
  await click("Close conversation")
  await page.getByRole("link", { name: "Replay this design" }).click()
  assert.equal(await page.locator(".controls select").first().inputValue(), "2")
  await click("Jump to end")
  await page.goto(base + "/#checkride/edge")
  await page.getByText("Previous design memo").click()
  await page.getByText("Fresh departure boards during peak traffic.", { exact: true }).waitFor()
  await page.setViewportSize({ width: 390, height: 844 })
  for (const mission of [
    "dispatch",
    "briefing",
    "manifest",
    "edge",
    "storm",
    "cutover",
    "canary",
  ]) {
    for (const variant of [0, 1]) {
      await page.goto(base + "/#studio/" + mission + "/" + variant)
      await click("Run simulation")
      await click("Jump to end")
      assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), mission)
    }
  }
  await page.screenshot({ path: "checks/studio-phone.png", fullPage: true })
  await page.goto(base + "/#practice")
  await click("Start mock exam")
  await click("Begin mock exam")
  await heading("Mock exam")
  assert.equal(await page.getByRole("button", { name: "Ask instructor" }).count(), 0)
  await page.goto(pathToFileURL(resolve("dist/architect-flight-school.html")).href + "#studio")
  await click("Ask instructor")
  await heading("Open the connected classroom")
  assert.deepEqual(errors, [])
  const status = await (await fetch(base + "/api/status")).json()
  assert(status.connected)
  assert(status.monthlyUpperEstimate > 0)
  const db = new DatabaseSync(join(tmp, "classroom.sqlite"))
  db.prepare("INSERT INTO usage VALUES (?,?,?)").run(
    "cap-check",
    new Date().toISOString().slice(0, 7),
    90_000_000
  )
  db.close()
  const capped = await post(base, token)
  assert.equal(capped.status, 429)
  assert.match((await capped.json()).error, /Monthly classroom allowance reached/)
  assert(
    (await readFile("dist/architect-flight-school.html", "utf8")).includes("Architecture studio")
  )
  console.log(
    "Passed studio playback, comparisons, saved trials, all 14 mobile contracts, tutor/customer/examiner interactions, budget ledger, origin checks, mock isolation and offline handoff. API fixture used for this suite."
  )
} finally {
  await browser?.close()
  server.kill()
  await rm(tmp, { recursive: true, force: true })
}
