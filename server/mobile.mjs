// Private Wi-Fi gateway. The paid classroom stays on loopback.
import { execFileSync, spawn } from "node:child_process"
import { createHmac, randomBytes, timingSafeEqual, X509Certificate } from "node:crypto"
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs"
import { createServer } from "node:https"
import { homedir, networkInterfaces, tmpdir } from "node:os"
import { dirname, join } from "node:path"
import { fileURLToPath } from "node:url"

const local = process.env.FLIGHT_PORT || "8743",
  upstream = "http://127.0.0.1:" + local,
  port = Number(process.env.FLIGHT_MOBILE_PORT || 8744)
const root = dirname(dirname(fileURLToPath(import.meta.url)))
const dir =
  process.env.FLIGHT_MOBILE_DATA ||
  join(homedir(), "Library", "Application Support", "Architect Flight School", "mobile")
mkdirSync(dir, { recursive: true, mode: 0o700 })
const lan = Object.values(networkInterfaces())
  .flat()
  .filter(
    (x) =>
      x?.family === "IPv4" &&
      !x.internal &&
      /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(x.address)
  )
const ip =
  process.env.FLIGHT_MOBILE_BIND ||
  lan.find((x) => x.address.startsWith("192.168."))?.address ||
  lan[0]?.address
if (!ip || !(ip === "127.0.0.1" || lan.some((x) => x.address === ip)))
  throw Error("Connect to private Wi-Fi before starting the mobile classroom.")
const host =
  process.env.FLIGHT_MOBILE_HOST ||
  execFileSync("/usr/sbin/scutil", ["--get", "LocalHostName"], { encoding: "utf8" })
    .trim()
    .toLowerCase() + ".local"
if (!/^[a-z0-9]([a-z0-9.-]*[a-z0-9])?$/i.test(host)) throw Error("Invalid local hostname.")
const origin = "https://" + host + ":" + port,
  address = "https://" + ip + ":" + port
const issuer = join(dir, "Flight School Wi-Fi.cer"),
  cert = join(dir, "classroom.pem"),
  key = join(dir, "classroom.key")
function certificate() {
  if (existsSync(cert) && existsSync(key) && existsSync(issuer)) {
    const c = new X509Certificate(readFileSync(cert))
    if (c.checkHost(host) && c.checkIP(ip) && Date.parse(c.validTo) > Date.now() + 86400000) return
  }
  const scratch = mkdtempSync(join(tmpdir(), "flight-school-tls-")),
    run = (args) => execFileSync("openssl", args, { cwd: scratch, stdio: "pipe" })
  try {
    const config =
      "[req]\ndistinguished_name=dn\nprompt=no\n[dn]\nCN=Flight School Wi-Fi\n[issuer]\nbasicConstraints=critical,CA:TRUE,pathlen:0\nkeyUsage=critical,keyCertSign,cRLSign\nsubjectKeyIdentifier=hash\nnameConstraints=critical,permitted;DNS:" +
      host +
      ",permitted;IP:" +
      ip +
      "/255.255.255.255\n[server]\nbasicConstraints=critical,CA:FALSE\nkeyUsage=critical,digitalSignature,keyEncipherment\nextendedKeyUsage=serverAuth\nsubjectAltName=DNS:" +
      host +
      ",IP:" +
      ip +
      "\n"
    writeFileSync(join(scratch, "config"), config)
    run([
      "req",
      "-new",
      "-newkey",
      "rsa:2048",
      "-nodes",
      "-x509",
      "-days",
      "365",
      "-sha256",
      "-keyout",
      "issuer.key",
      "-out",
      "issuer.pem",
      "-config",
      "config",
      "-extensions",
      "issuer",
    ])
    run([
      "req",
      "-new",
      "-newkey",
      "rsa:2048",
      "-nodes",
      "-sha256",
      "-subj",
      "/CN=" + host,
      "-keyout",
      "leaf.key",
      "-out",
      "leaf.csr",
    ])
    run([
      "x509",
      "-req",
      "-in",
      "leaf.csr",
      "-CA",
      "issuer.pem",
      "-CAkey",
      "issuer.key",
      "-CAcreateserial",
      "-days",
      "360",
      "-sha256",
      "-extfile",
      "config",
      "-extensions",
      "server",
      "-out",
      "leaf.pem",
    ])
    run(["x509", "-in", "issuer.pem", "-outform", "der", "-out", "issuer.cer"])
    copyFileSync(join(scratch, "leaf.key"), key)
    copyFileSync(join(scratch, "leaf.pem"), cert)
    copyFileSync(join(scratch, "issuer.cer"), issuer)
  } finally {
    rmSync(scratch, { recursive: true, force: true })
  }
}
certificate()
if (process.argv.includes("--certificate-only")) {
  console.log(issuer)
  process.exit(0)
}
let backend
try {
  const status = await (await fetch(upstream + "/api/status")).json()
  if (status.provider !== "OpenAI") throw Error("Unexpected classroom on local port")
} catch {
  backend = spawn(process.execPath, ["server/classroom.mjs"], { cwd: root, stdio: "inherit" })
  let ready = false
  for (let i = 0; i < 30; i++) {
    await new Promise((r) => setTimeout(r, 200))
    try {
      const status = await (await fetch(upstream + "/api/status")).json()
      if (status.provider === "OpenAI") {
        ready = true
        break
      }
    } catch {}
  }
  if (!ready) throw Error("The local classroom could not start.")
}
const secretFile = join(dir, "device-secret")
if (!existsSync(secretFile)) writeFileSync(secretFile, randomBytes(32), { mode: 0o600, flag: "wx" })
const secret = readFileSync(secretFile),
  sign = (s) => createHmac("sha256", secret).update(s).digest("hex")
const equal = (a, b) =>
  typeof a === "string" &&
  /^[0-9a-f]+$/.test(a) &&
  a.length === b.length &&
  timingSafeEqual(Buffer.from(a), Buffer.from(b))
function paired(req) {
  const found = /(?:^|; )flight_device=(\d{13})\.([a-f0-9]{64})(?:;|$)/.exec(
    req.headers.cookie || ""
  )
  return found && Number(found[1]) > Date.now() && equal(found[2], sign(found[1]))
}
let invite = randomBytes(8).toString("hex")
const pairFile = join(dir, "pairing-code.txt")
function rotate() {
  invite = randomBytes(8).toString("hex")
  writeFileSync(pairFile, invite + "\n", { mode: 0o600 })
}
const form =
  '<!doctype html><html lang="en"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Pair Flight School</title><main style="max-width:26rem;margin:12vh auto;padding:1rem;font:18px system-ui"><h1>Pair this device</h1><p>Enter the pairing code shown by the mobile classroom on your Mac.</p><form method="post" action="/pair"><label>Pairing code <input name="code" required maxlength="16" autocomplete="off" autocapitalize="none" spellcheck="false" style="font:inherit;width:100%"></label><p><button style="font:inherit;padding:.6em 1em">Open classroom</button></p></form></main></html>'
const allowed = new Set([
  "/",
  "/api/session",
  "/api/status",
  "/api/tutor",
  "/api/handoff",
  "/app.webmanifest",
  "/sw.js",
  "/architect-flight-school.html",
  "/icons/flight-180.png",
  "/icons/flight-192.png",
  "/icons/flight-512.png",
])
const publicBrand = new Set([
  "/app.webmanifest",
  "/icons/flight-180.png",
  "/icons/flight-192.png",
  "/icons/flight-512.png",
])
const server = createServer(
  { cert: readFileSync(cert), key: readFileSync(key), minVersion: "TLSv1.2" },
  async (req, res) => {
    const send = (s, t, m = "text/plain; charset=utf-8") => {
      res.writeHead(s, {
        "Content-Type": m,
        "Cache-Control": "no-store",
        "X-Frame-Options": "DENY",
        "X-Content-Type-Options": "nosniff",
      })
      res.end(t)
    }
    try {
      const here = "https://" + req.headers.host
      if (here !== origin && here !== address) return send(403, "Unknown classroom host.")
      if (req.method === "POST" && req.headers.origin !== here)
        return send(403, "Open the paired classroom first.")
      if (req.method === "POST" && req.url === "/pair") {
        let body = ""
        for await (const part of req) {
          body += part
          if (body.length > 100) return send(413, "Code too long.")
        }
        if (!equal(new URLSearchParams(body).get("code")?.toLowerCase(), invite))
          return send(403, "Incorrect pairing code. Go back and try again.")
        const until = String(Date.now() + 90 * 86400000)
        rotate()
        res.writeHead(303, {
          Location: "/",
          "Cache-Control": "no-store",
          "Set-Cookie":
            "flight_device=" +
            until +
            "." +
            sign(until) +
            "; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=7776000",
        })
        return res.end()
      }
      if (!allowed.has(req.url) && !/^\/plates\/\d{1,2}-[a-f0-9]{16}\.bin$/.test(req.url))
        return send(404, "Page not found.")
      if (!publicBrand.has(req.url) && !paired(req))
        return req.method === "GET" && req.url === "/"
          ? send(200, form, "text/html; charset=utf-8")
          : send(401, "Pair this device first.")
      if (req.method !== (["/api/tutor", "/api/handoff"].includes(req.url) ? "POST" : "GET"))
        return send(405, "Method not allowed.")
      const headers = {},
        options = {
          method: req.method,
          headers,
          redirect: "error",
          signal: AbortSignal.timeout(85000),
        }
      if (req.method === "POST") {
        if (!req.headers["content-type"]?.startsWith("application/json"))
          return send(415, "JSON required.")
        let size = 0
        const body = []
        for await (const part of req) {
          size += part.length
          if (size > (req.url === "/api/handoff" ? 12 * 1024 * 1024 : 36000))
            return send(413, "Question too long.")
          body.push(part)
        }
        Object.assign(headers, {
          "Content-Type": "application/json",
          Origin: upstream,
          "X-Flight-Session": req.headers["x-flight-session"] || "",
        })
        options.body = Buffer.concat(body)
      }
      const response = await fetch(upstream + req.url, options)
      send(
        response.status,
        Buffer.from(await response.arrayBuffer()),
        response.headers.get("content-type")
      )
    } catch {
      return send(502, "The classroom is unavailable.")
    }
  }
)
server.on("error", (e) => {
  console.error(
    e.code === "EADDRINUSE"
      ? "Mobile classroom is already running."
      : "Could not start the mobile classroom."
  )
  backend?.kill()
  process.exitCode = 1
})
server.listen(port, ip, () => {
  rotate()
  writeFileSync(join(dir, "address.txt"), origin, { mode: 0o600 })
  console.log(
    "Mobile classroom: " + origin + "\nPhone setup and pairing code: " + upstream + "/mobile-setup"
  )
  if (process.argv.includes("--open") && process.platform === "darwin")
    spawn("open", [upstream + "/mobile-setup"], { stdio: "ignore" })
})
for (const s of ["SIGTERM", "SIGINT"])
  process.on(s, () => {
    backend?.kill()
    server.close()
    process.exit(0)
  })
