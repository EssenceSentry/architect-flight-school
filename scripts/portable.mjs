// Package the production build for opening directly from disk, without a server.
import { createHash } from "node:crypto"
import { readFile, writeFile } from "node:fs/promises"
import { basename, extname, resolve } from "node:path"
import { build } from "vite"
import { buildIllustrations } from "./illustration-packs.mjs"

const base = resolve("dist")
const html = await readFile(resolve(base, "index.html"), "utf8")
const script = html.match(/<script\b[^>]*src="([^"]+)"[^>]*><\/script>/)
const style = html.match(/<link\b[^>]*rel="stylesheet"[^>]*href="([^"]+)"[^>]*>/)
if (!script || !style) throw new Error("Expected one Vite entry and one stylesheet")
const local = (path) => resolve(base, "assets", basename(path))
const mime = { ".woff2": "font/woff2", ".webp": "image/webp", ".svg": "image/svg+xml" }
const cache = new Map()
async function embedAssets(content) {
  const matches = [
    ...new Set(content.match(/\/assets\/[a-zA-Z0-9_.-]+\.(?:woff2|webp|svg)/g) ?? []),
  ]
  for (const file of matches) {
    if (!cache.has(file)) {
      const bytes = await readFile(local(file))
      cache.set(file, `data:${mime[extname(file)]};base64,${bytes.toString("base64")}`)
    }
    content = content.replaceAll(file, () => cache.get(file))
  }
  return content
}
const js = await embedAssets(await readFile(local(script[1]), "utf8"))
const css = await embedAssets(await readFile(local(style[1]), "utf8"))
const favicon = await readFile(resolve(base, "favicon.svg"))
const output = html
  .replace(
    script[0],
    () => `<script type="module">${js.replace(/<\/script/gi, "<\\/script")}</script>`
  )
  .replace(style[0], () => `<style>${css}</style>`)
  .replace("/favicon.svg", `data:image/svg+xml;base64,${favicon.toString("base64")}`)
const plates = await buildIllustrations(base)
const web = output.replace("</head>", () => plates.manifest + "</head>")
const standalone = web.replace("</body>", () => plates.inline + "</body>")
await writeFile(resolve(base, "classroom.html"), web)
await writeFile(
  resolve(base, "pages.html"),
  web.replace("<head>", '<head><meta name="flight-static" content="true">')
)
await writeFile(resolve(base, "architect-flight-school.html"), standalone)
console.log(`Portable application: ${(Buffer.byteLength(standalone) / 1024 / 1024).toFixed(2)} MiB`)

const worker = await readFile("scripts/service-worker.js", "utf8")
const hash = createHash("sha256").update(web).update(plates.digest).update(worker)
for (const name of [
  "app.webmanifest",
  "icons/flight-180.png",
  "icons/flight-192.png",
  "icons/flight-512.png",
])
  hash.update(await readFile(resolve(base, name)))
await writeFile(
  resolve(base, "sw.js"),
  worker
    .replace("__BUILD_DIGEST__", hash.digest("hex").slice(0, 24))
    .replace("/* PLATE_PACKS */", plates.names.map((n) => JSON.stringify(n) + ",").join(""))
)

// Ship a dependency-free validator with the Mac classroom.
await build({
  configFile: false,
  publicDir: false,
  logLevel: "error",
  resolve: { alias: { "@": resolve("src") } },
  build: {
    outDir: resolve(base, "server"),
    emptyOutDir: true,
    target: "node24",
    lib: {
      entry: resolve("src/minute/validate.ts"),
      formats: ["es"],
      fileName: () => "study-schema.mjs",
    },
  },
})
