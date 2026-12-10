import assert from "node:assert/strict"
import { execFileSync, spawn } from "node:child_process"
import { once } from "node:events"
import { mkdtemp, readdir, readFile, rm } from "node:fs/promises"
import { tmpdir } from "node:os"
import { join } from "node:path"
import { DatabaseSync } from "node:sqlite"
import { chromium, devices, webkit } from "playwright"
import { readServiceCards } from "./read-service-cards.mjs"

const temp = await mkdtemp(join(tmpdir(), "flight-pwa-"))
const port = "48743",
  mobilePort = "48744",
  base = "http://127.0.0.1:" + port
const env = {
  ...process.env,
  FLIGHT_PORT: port,
  FLIGHT_DATA: temp,
  FLIGHT_MOBILE_DATA: temp,
  FLIGHT_MOBILE_HOST: "localhost",
  FLIGHT_MOBILE_BIND: "127.0.0.1",
  FLIGHT_MOBILE_PORT: mobilePort,
  FLIGHT_OPENAI_API_KEY: "test-fixture-only",
}
const processes = [],
  browsers = []
async function start(script) {
  const child = spawn(process.execPath, [script], { env, stdio: ["ignore", "pipe", "pipe"] })
  processes.push(child)
  let errors = ""
  child.stderr.on("data", (x) => {
    errors += x
  })
  await Promise.race([
    once(child.stdout, "data"),
    once(child, "exit").then(() => {
      throw Error(errors || "Server stopped")
    }),
  ])
}
try {
  await start("server/classroom.mjs")
  for (const [engine, device] of [
    [chromium, "Pixel 7"],
    [webkit, "iPhone 13"],
  ]) {
    const browser = await engine.launch()
    browsers.push(browser)
    const context = await browser.newContext({ ...devices[device], reducedMotion: "reduce" }),
      page = await context.newPage()
    await page.goto(base)
    await page.getByRole("heading", { name: "Your lesson path" }).waitFor()
    await page.evaluate(async () => {
      await navigator.serviceWorker.ready
      if (!navigator.serviceWorker.controller)
        await new Promise((r) =>
          navigator.serviceWorker.addEventListener("controllerchange", r, { once: true })
        )
    })
    await page
      .getByText("Lessons, illustrations and simulators are available offline.", { exact: true })
      .waitFor({ state: "attached" })
    if (engine === chromium) {
      const cdp = await context.newCDPSession(page)
      const manifest = await cdp.send("Page.getAppManifest")
      assert.equal(manifest.errors.length, 0)
      const { installabilityErrors } = await cdp.send("Page.getInstallabilityErrors")
      assert.deepEqual(installabilityErrors, [])
    }
    const cached = await page.evaluate(async () => {
      const cache = await caches.open(
        (await caches.keys()).find((k) => k.startsWith("architect-flight-school:"))
      )
      return {
        urls: (await cache.keys()).map((r) => new URL(r.url).pathname),
        portable: await (
          await cache.match(new URL("architect-flight-school.html", location.href))
        ).text(),
      }
    })
    assert.equal(
      cached.urls.filter((path) => /^\/plates\/\d+-[a-f0-9]{16}\.bin$/.test(path)).length,
      22
    )
    assert(!cached.portable.includes('<script type="application/octet-stream" id="plate-pack-'))
    assert(!cached.urls.some((p) => p.includes("/api/")))
    assert(!/<meta name="flight-session"/.test(cached.portable))
    assert(cached.urls.includes("/icons/flight-512.png"))
    await page.getByRole("button", { name: "Start minute lesson", exact: true }).click()
    await readServiceCards(page)
    await page.getByRole("button", { name: "Check my understanding" }).click()
    await page.getByRole("button", { name: "SQS queue", exact: true }).click()
    if (engine === webkit) {
      const backend = processes[0],
        closed = once(backend, "exit")
      backend.kill()
      await closed
    } else await context.setOffline(true)
    await page.reload()
    await page.getByRole("button", { name: "Show illustrated hint" }).click()
    const illustration = page.locator(".plate-frame img")
    await illustration.waitFor()
    assert(
      await illustration.evaluate(async (image) => {
        await image.decode()
        return image.naturalWidth >= 1000
      })
    )
    await page.getByRole("button", { name: "Enlarge illustration" }).click()
    await page.getByRole("dialog").waitFor()
    await page.getByRole("button", { name: "Close illustration" }).click()
    await page.getByRole("button", { name: "Next decision" }).click()
    await page.getByLabel("Shared work backlog").selectOption({ label: "SQS" })
    await page.getByLabel("Independent copies").selectOption({ label: "SNS fanout" })
    await page.getByRole("button", { name: "Check pairs" }).click()
    await page.getByRole("heading", { name: "Lesson complete" }).waitFor()
    assert(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), device)
    if (engine === webkit) await start("server/classroom.mjs")
    else await context.setOffline(false)
    await page.locator(".flight-radio summary").click()
    await page.getByText("Ask the OpenAI instructor", { exact: true }).waitFor()
    await context.close()
    // Each device starts the offline-install exercise as a different first-time learner.
    const fixtureDb = new DatabaseSync(join(temp, "classroom.sqlite"))
    fixtureDb.exec("DELETE FROM handoff")
    fixtureDb.close()
    console.log(device + " offline relaunch, lesson completion and online tutor recovery passed.")
  }
  await start("server/mobile.mjs")
  const pem = join(temp, "test-issuer.pem")
  execFileSync("openssl", [
    "x509",
    "-inform",
    "der",
    "-in",
    join(temp, "Flight School Wi-Fi.cer"),
    "-out",
    pem,
  ])
  const phone = "https://localhost:" + mobilePort
  const request = (path, options = []) =>
    execFileSync(
      "curl",
      [
        "--silent",
        "--show-error",
        "--max-time",
        "10",
        "--resolve",
        "localhost:" + mobilePort + ":127.0.0.1",
        "--cacert",
        pem,
        ...options,
        phone + path,
      ],
      { encoding: "utf8", maxBuffer: 4 * 1024 * 1024 }
    )
  const firstPack =
    "/plates/" + (await readdir("dist/plates")).find((file) => file.startsWith("0-"))
  assert.match(request("/"), /Pair this device/)
  assert.equal(request("/api/session", ["-o", "/dev/null", "-w", "%{http_code}"]), "401")
  assert.equal(request(firstPack, ["-o", "/dev/null", "-w", "%{http_code}"]), "401")
  const code = (await readFile(join(temp, "pairing-code.txt"), "utf8")).trim(),
    jar = join(temp, "cookie")
  const pair = [
    "-c",
    jar,
    "-H",
    "Origin: " + phone,
    "--data",
    "code=" + code,
    "-o",
    "/dev/null",
    "-w",
    "%{http_code}",
  ]
  assert.equal(request("/pair", pair), "303")
  assert.match(request("/", ["-b", jar]), /<meta name="flight-session"/)
  assert.equal(request(firstPack, ["-b", jar, "-o", "/dev/null", "-w", "%{http_code}"]), "200")
  assert.equal(
    request("/mobile-setup", ["-b", jar, "-o", "/dev/null", "-w", "%{http_code}"]),
    "404"
  )
  assert.equal(request("/pair", pair), "403")
  console.log(
    "Verified the private HTTPS gateway, trusted certificate, one-use pairing and isolation from Mac setup."
  )
} finally {
  for (const b of browsers) await b.close()
  for (const p of processes.reverse())
    if (p.exitCode === null && p.signalCode === null) {
      const stopped = once(p, "exit")
      p.kill()
      await stopped
    }
  await rm(temp, { recursive: true, force: true })
}
