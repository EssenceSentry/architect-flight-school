import { spawnSync } from "node:child_process"
import { randomBytes } from "node:crypto"
import { existsSync, mkdirSync, readFileSync } from "node:fs"
import { createServer } from "node:http"
import { homedir } from "node:os"
import { dirname, join } from "node:path"
import { DatabaseSync } from "node:sqlite"
import { fileURLToPath, pathToFileURL } from "node:url"

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const { validMinutes } = await import(
  pathToFileURL(join(root, "dist", "server", "study-schema.mjs")).href
)
const port = Number(process.env.FLIGHT_PORT || 8743)
const origin = `http://127.0.0.1:${port}`
const service = "Architect Flight School OpenAI"
const data =
  process.env.FLIGHT_DATA ||
  join(homedir(), "Library", "Application Support", "Architect Flight School")
mkdirSync(data, { recursive: true, mode: 0o700 })
const ledger = new DatabaseSync(join(data, "classroom.sqlite"))
ledger.exec(
  "CREATE TABLE IF NOT EXISTS usage (id TEXT PRIMARY KEY, month TEXT NOT NULL, micros INTEGER NOT NULL)"
)
ledger.exec(
  "CREATE TABLE IF NOT EXISTS handoff (id INTEGER PRIMARY KEY CHECK(id=1), revision INTEGER NOT NULL, minutes TEXT NOT NULL)"
)
async function handoff(req, res) {
  const v = JSON.parse(await body(req, 12 * 1024 * 1024))
  const read = () => ledger.prepare("SELECT revision, minutes FROM handoff WHERE id=1").get()
  const snapshot = (row) => ({
    revision: row?.revision ?? 0,
    minutes: row ? JSON.parse(row.minutes) : null,
  })
  if (Number.isSafeInteger(v.since)) {
    const row = read(),
      revision = row?.revision ?? 0
    return reply(
      res,
      200,
      v.since === revision ? { revision, minutes: null, unchanged: true } : snapshot(row)
    )
  }
  const m = v.minutes
  if (!Number.isSafeInteger(v.revision) || v.revision < 0 || !validMinutes(m))
    return reply(res, 400, { error: "Invalid study log." })
  const stored = JSON.stringify(m)
  ledger.exec("BEGIN IMMEDIATE")
  try {
    const previous = read(),
      rev = previous?.revision ?? 0
    if (v.revision !== rev) {
      ledger.exec("ROLLBACK")
      return reply(res, 409, snapshot(previous))
    }
    ledger
      .prepare(
        "INSERT INTO handoff VALUES (1,?,?) ON CONFLICT(id) DO UPDATE SET revision=excluded.revision,minutes=excluded.minutes"
      )
      .run(rev + 1, stored)
    ledger.exec("COMMIT")
    return reply(res, 200, { revision: rev + 1, minutes: m })
  } catch (err) {
    if (ledger.isTransaction) ledger.exec("ROLLBACK")
    throw err
  }
}
const allowance = 90_000_000,
  model = "gpt-5.4-mini",
  outputLimit = 1050
const accessEndsAt = "2027-03-09T00:00:00Z"
const accessExpired = () => Date.now() >= Date.parse(accessEndsAt)
const nonce = randomBytes(32).toString("hex")
let enrollment = process.argv.includes("--connect") ? randomBytes(32).toString("hex") : null
let busy = false
function keychainRead() {
  if (process.env.FLIGHT_OPENAI_API_KEY) return process.env.FLIGHT_OPENAI_API_KEY
  if (process.platform !== "darwin") return ""
  const result = spawnSync(
    "/usr/bin/security",
    ["find-generic-password", "-a", "classroom", "-s", service, "-w"],
    { encoding: "utf8", timeout: 20000 }
  )
  return result.status === 0 ? result.stdout.trim() : ""
}
let key = keychainRead()
function saveKey(value) {
  if (!/^sk-[A-Za-z0-9_-]{15,500}$/.test(value) || process.platform !== "darwin")
    throw Error("Enter an OpenAI API key on this Mac.")
  // Interactive stdin keeps the secret out of process arguments and terminal output.
  const result = spawnSync("/usr/bin/security", ["-i"], {
    input: `add-generic-password -U -a classroom -s "${service}" -w "${value}"\n`,
    encoding: "utf8",
    timeout: 25000,
  })
  if (result.status !== 0 || keychainRead() !== value)
    throw Error("Keychain did not save the credential.")
  key = value
}
function reply(res, status, content, type = "application/json") {
  res.writeHead(status, {
    "Content-Type": type,
    "Cache-Control": "no-store",
    "X-Content-Type-Options": "nosniff",
    "Referrer-Policy": "same-origin",
    "X-Frame-Options": "DENY",
  })
  res.end(type === "application/json" ? JSON.stringify(content) : content)
}
async function body(req, limit) {
  const parts = []
  let size = 0
  for await (const chunk of req) {
    size += chunk.length
    if (size > limit) throw Error("Message is too long.")
    parts.push(chunk)
  }
  return Buffer.concat(parts).toString()
}
const instructions = {
  instructor:
    "You are a Socratic AWS Solutions Architect Professional SAP-C03 instructor. Give a direct answer to the learner, ground architecture claims in the provided evidence, and close with one targeted transfer question when useful. If a premise is unsupported, say so. For a hint, guide without giving the option letter. Use brief paragraphs. Only use supplied AWS sources, cite as [1], [2] if useful. Use defensive architecture and safe operational design. Never provide instructions for intrusion or exploit development. Never invent measurements or claim to have deployed a workload.",
  customer:
    "Role-play the customer described in the included mission contract. Speak as the service owner in the first person. Reveal relevant actual constraints when asked. Never prescribe the AWS solution, award scores or claim the simulator ran. If the contract does not specify a value, say it is unspecified. Keep the reply to three sentences. Stay in the fictional case.",
  examiner:
    "You are an AWS professional architecture examiner reviewing the learner's proposal against the supplied contract and measured simulation trace. Separate observed outcomes from predictions. Identify a specific tradeoff, cite one supplied measurement and ask the learner to defend or improve one choice. Do not invent scores or hardware guarantees. Keep it concise.",
}
const month = () => new Date().toISOString().slice(0, 7)
const spent = (m) =>
  Number(
    ledger.prepare("SELECT COALESCE(SUM(micros),0) AS total FROM usage WHERE month=?").get(m).total
  )
function reserve(id, amount) {
  ledger.exec("BEGIN IMMEDIATE")
  try {
    const m = month()
    if (spent(m) + amount > allowance) throw Error("Monthly classroom allowance reached.")
    ledger.prepare("INSERT INTO usage VALUES (?,?,?)").run(id, m, amount)
    ledger.exec("COMMIT")
  } catch (e) {
    ledger.exec("ROLLBACK")
    throw e
  }
}
async function talk(req, res) {
  if (accessExpired())
    return reply(res, 403, {
      error: "The three-month OpenAI study window has ended. You can continue the lesson offline.",
    })
  if (!key) return reply(res, 503, { error: "Connect an OpenAI API key to the classroom server." })
  if (busy)
    return reply(res, 429, { error: "One conversation is already generating. Try again shortly." })
  const v = JSON.parse(await body(req, 36000))
  if (
    !Object.hasOwn(instructions, v.role) ||
    typeof v.context !== "string" ||
    v.context.length > 13200 ||
    !Array.isArray(v.messages) ||
    v.messages.length < 1 ||
    v.messages.length > 9 ||
    v.messages.some(
      (x) =>
        !x ||
        !["user", "assistant"].includes(x.role) ||
        typeof x.content !== "string" ||
        x.content.length > 3000
    ) ||
    v.messages.at(-1).role !== "user"
  )
    return reply(res, 400, { error: "Invalid conversation." })
  const input = [
    { role: "user", content: "Study material and simulation evidence:\n" + v.context },
    ...v.messages,
  ]
  const payload = {
    model,
    instructions: instructions[v.role],
    input,
    max_output_tokens: outputLimit,
    reasoning: { effort: "low" },
    store: false,
  }
  const bytes = Buffer.byteLength(JSON.stringify(payload)),
    id = randomBytes(16).toString("hex")
  // Undiscounted rates in microdollars/token. Reserve byte-count upper bound plus framing and output before sending.
  if (busy) return reply(res, 429, { error: "One conversation is already generating." })
  try {
    reserve(id, Math.ceil((bytes + 2048) * 0.75 + outputLimit * 4.5))
  } catch {
    return reply(res, 429, { error: "Monthly classroom allowance reached." })
  }
  busy = true
  try {
    const upstream = await fetch("https://api.openai.com/v1/responses", {
      method: "POST",
      headers: { Authorization: `Bearer ${key}`, "Content-Type": "application/json" },
      body: JSON.stringify(payload),
      signal: AbortSignal.timeout(80000),
    })
    if (!upstream.ok) {
      const err = await upstream.json().catch(() => ({}))
      const code = String(err?.error?.code ?? upstream.status)
        .replace(/[^a-zA-Z0-9_:-]/g, "")
        .slice(0, 70)
      if (upstream.status >= 400 && upstream.status < 500)
        ledger.prepare("DELETE FROM usage WHERE id=?").run(id)
      return reply(res, upstream.status, {
        error: `OpenAI rejected the request (${code}). Check the key, usage limit, and Responses API permission.`,
      })
    }
    const result = await upstream.json()
    if (
      Number.isSafeInteger(result.usage?.input_tokens) &&
      Number.isSafeInteger(result.usage?.output_tokens)
    )
      ledger
        .prepare("UPDATE usage SET micros=? WHERE id=?")
        .run(Math.ceil(result.usage.input_tokens * 0.75 + result.usage.output_tokens * 4.5), id)
    const message = (result.output ?? [])
      .flatMap((item) => item.content ?? [])
      .map((c) => c.text ?? c.refusal ?? "")
      .join("\n")
      .trim()
    if (!message)
      return reply(res, 502, {
        error: "The model returned no visible reply. Try a shorter question.",
      })
    return reply(res, 200, {
      message,
      model: result.model,
      monthlyUpperEstimate: spent(month()) / 1e6,
    })
  } catch {
    return reply(res, 502, {
      error: "The OpenAI request could not finish. Check the connection and try again.",
    })
  } finally {
    busy = false
  }
}
const server = createServer(async (req, res) => {
  try {
    if (req.headers.host !== `127.0.0.1:${port}`)
      return reply(res, 403, { error: "Loopback only." })
    if (req.method === "GET" && req.url === "/api/status")
      return reply(res, 200, {
        provider: "OpenAI",
        connected: Boolean(key) && !accessExpired(),
        accessEndsAt,
        monthlyLimitUSD: allowance / 1e6,
        model,
        monthlyUpperEstimate: spent(month()) / 1e6,
      })
    if (req.method === "GET" && enrollment && req.url === `/connect/${enrollment}`)
      return reply(
        res,
        200,
        `<!doctype html><html lang=en><meta name=viewport content="width=device-width, initial-scale=1"><title>Connect Flight School</title><main style="max-width:32rem;margin:5rem auto;font:18px system-ui"><h1>Connect Flight School</h1><p>Save the dedicated study key in this Mac’s login Keychain.</p><form method=post action="/connect/${enrollment}"><label>OpenAI API key <input name=key type=password required autocomplete=off></label><button>Save in Keychain</button></form></main></html>`,
        "text/html; charset=utf-8"
      )
    if (req.method === "POST") {
      const enrollmentPost =
        enrollment &&
        req.url === `/connect/${enrollment}` &&
        req.headers["sec-fetch-site"] === "same-origin"
      if (req.headers.origin !== origin && !enrollmentPost)
        return reply(res, 403, { error: "Open the local classroom to connect." })
      if (enrollment && req.url === `/connect/${enrollment}`) {
        const fields = new URLSearchParams(await body(req, 2048))
        saveKey(fields.get("key") ?? "")
        enrollment = null
        return reply(
          res,
          200,
          "<!doctype html><title>Flight School connected</title><h1>OpenAI key saved in Keychain</h1><a href='/'>Open classroom</a>",
          "text/html; charset=utf-8"
        )
      }
      if (
        req.url === "/api/handoff" &&
        req.headers["x-flight-session"] === nonce &&
        req.headers["content-type"]?.startsWith("application/json")
      )
        return await handoff(req, res)
      if (
        req.url === "/api/tutor" &&
        req.headers["x-flight-session"] === nonce &&
        req.headers["content-type"]?.startsWith("application/json")
      )
        return await talk(req, res)
      return reply(res, 403, { error: "Reopen the classroom to refresh your session." })
    }
    if (req.method === "GET" && ["/mobile-setup", "/mobile-certificate.cer"].includes(req.url)) {
      const mobile =
        process.env.FLIGHT_MOBILE_DATA ||
        join(homedir(), "Library", "Application Support", "Architect Flight School", "mobile")
      if (!existsSync(join(mobile, "address.txt")))
        return reply(
          res,
          200,
          "<html lang=en><title>Mobile classroom</title><h1>Start the mobile classroom</h1><p>Double-click Start Mobile Classroom.command in your Flight School folder, then refresh this page.</p></html>",
          "text/html; charset=utf-8"
        )
      if (req.url === "/mobile-certificate.cer")
        return reply(
          res,
          200,
          readFileSync(join(mobile, "Flight School Wi-Fi.cer")),
          "application/x-x509-ca-cert"
        )
      const address = readFileSync(join(mobile, "address.txt"), "utf8").trim(),
        code = readFileSync(join(mobile, "pairing-code.txt"), "utf8").trim()
      if (!/^https:\/\/[a-z0-9.-]+:\d+$/.test(address) || !/^[a-f0-9]{16}$/.test(code))
        throw Error("Invalid local pairing settings.")
      return reply(
        res,
        200,
        `<!doctype html><html lang=en><meta name=viewport content="width=device-width,initial-scale=1"><title>Pair your phone</title><main style="max-width:38rem;margin:8vh auto;padding:1rem;font:18px/1.5 system-ui"><h1>Pair your phone</h1><ol><li>Connect your phone and Mac to the same private Wi-Fi. Keep the mobile launcher open.</li><li><a href="/mobile-certificate.cer" download="Flight School Wi-Fi.cer">Save the classroom’s public Wi-Fi certificate</a> and transfer it to your own phone. On iPhone install the downloaded profile, then enable it in Settings → General → About → Certificate Trust Settings. On Android choose Security → Install a certificate → CA certificate.</li><li>Open <strong>${address}</strong> on the phone and enter <code>${code}</code>. This code works once. Refresh this Mac page for a new device.</li><li>In Safari use Share → Add to Home Screen. In Chrome use the menu → Install app. Wait for the offline-ready message before disconnecting.</li></ol><a href="/">Back to lessons</a></main></html>`,
        "text/html; charset=utf-8"
      )
    }
    const files = {
      "app.webmanifest": "application/manifest+json",
      "sw.js": "text/javascript",
      "icons/flight-180.png": "image/png",
      "icons/flight-192.png": "image/png",
      "icons/flight-512.png": "image/png",
      "architect-flight-school.html": "text/html; charset=utf-8",
    }
    const name = req.url?.slice(1)
    if (req.method === "GET" && /^plates\/\d{1,2}-[a-f0-9]{16}\.bin$/.test(name)) {
      const file = [join(root, "dist", name), join(root, name)].find(existsSync)
      if (file) return reply(res, 200, readFileSync(file), "application/octet-stream")
      return reply(res, 404, { error: "Illustration pack unavailable." })
    }
    if (req.method === "GET" && Object.hasOwn(files, name)) {
      const f = [
        name === "architect-flight-school.html"
          ? join(root, "dist", "classroom.html")
          : join(root, "dist", name),
        join(root, name),
      ].find(existsSync)
      if (f) return reply(res, 200, readFileSync(f), files[name])
      return reply(res, 404, { error: "Build the installable classroom." })
    }
    if (req.method === "GET" && req.url === "/api/session")
      return reply(res, 200, { session: nonce })
    if (req.method === "GET" && req.url === "/") {
      const file = [
        join(root, "dist", "classroom.html"),
        join(root, "architect-flight-school.html"),
      ].find(existsSync)
      if (!file) return reply(res, 503, { error: "Build the app with npm run portable." })
      const html = readFileSync(file, "utf8").replace(
        "<head>",
        `<head><meta name="flight-session" content="${nonce}">`
      )
      return reply(res, 200, html, "text/html; charset=utf-8")
    }
    return reply(res, 404, { error: "Page not found." })
  } catch {
    return reply(res, 400, { error: "The request could not be processed." })
  }
})
server.on("error", (e) => {
  console.error(
    e.code === "EADDRINUSE"
      ? `Classroom port already in use: ${origin}`
      : "Classroom could not start."
  )
  process.exitCode = 1
})
server.listen(port, "127.0.0.1", () => {
  console.log(`Architect Flight School: ${origin}`)
  if (process.argv.includes("--open") && process.platform === "darwin")
    spawnSync("/usr/bin/open", [origin])

  if (enrollment) console.log(`Connect key locally: ${origin}/connect/${enrollment}`)
})
