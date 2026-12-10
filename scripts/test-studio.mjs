import assert from "node:assert/strict"
import { spawn } from "node:child_process"
import { once } from "node:events"
import { mkdtemp, rm, writeFile } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { DatabaseSync } from "node:sqlite"
import { chromium } from "playwright"
import { readServiceCards } from "./read-service-cards.mjs"

const tmp = await mkdtemp(join(tmpdir(), "flight-school-test-"))
const mock = join(tmp, "upstream.mjs")
await writeFile(
  mock,
  `import {existsSync} from "node:fs";Date.now=()=>Date.parse(existsSync(${JSON.stringify(join(tmp, "expired"))})?"2027-03-09T00:00:00Z":"2026-12-09T12:00:00Z"); globalThis.fetch=async(url,opt)=>{const req=JSON.parse(opt.body);if(url!=="https://api.openai.com/v1/responses"||req.store!==false||req.model!=="gpt-5.4-mini"||!req.input.length)throw Error("Incorrect OpenAI request");const last=req.input.at(-1).content;if(last==="Trigger rate limit")return Response.json({error:{code:"rate_limit_exceeded"}},{status:429});return Response.json({model:req.model,usage:{input_tokens:123,output_tokens:45},output:[{content:[{type:"output_text",text:"Test reply for "+last}]}]})}`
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
  const page = await browser.newPage()
  await page.goto(base)
  await page.getByRole("button", { name: "Start minute lesson", exact: true }).click()
  await page.getByRole("button", { name: "Open tutor chat" }).click()
  await page.getByLabel("Message the tutor").fill("Test one short hint")
  await page.getByRole("button", { name: "Send message" }).click()
  await page.getByText("Test reply for Test one short hint", { exact: true }).waitFor()
  await page.clock.install()
  await page.clock.fastForward(7200000)
  await page.reload()
  await page.getByRole("button", { name: "Open tutor chat" }).click()
  await page.getByText("Test reply for Test one short hint", { exact: true }).waitFor()
  await page.getByLabel("Message the tutor").fill("A follow-up after two hours")
  await page.getByRole("button", { name: "Send message" }).click()
  await page.getByText("Test reply for A follow-up after two hours", { exact: true }).waitFor()
  await page.getByRole("button", { name: "Close tutor chat" }).click()
  await readServiceCards(page)
  await page.getByRole("button", { name: "Check my understanding" }).click()
  await page.getByRole("button", { name: "SQS queue", exact: true }).click()
  for (const role of ["customer", "examiner"]) {
    const res = await fetch(base + "/api/tutor", {
      method: "POST",
      headers: { Origin: base, "Content-Type": "application/json", "X-Flight-Session": token },
      body: JSON.stringify({
        role,
        context: "Flight result",
        messages: [{ role: "user", content: "Test a measured result" }],
      }),
    })
    assert.equal(res.status, 200)
  }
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
  await writeFile(join(tmp, "expired"), "")
  const expired = await post(base, token)
  assert.equal(expired.status, 403)
  assert.match((await expired.json()).error, /study window has ended/)
  console.log(
    "Verified in-page OpenAI integration, three personas, origin validation and spend enforcement using a transport fixture."
  )
} finally {
  await browser?.close()
  server.kill()
  await rm(tmp, { recursive: true, force: true })
}
