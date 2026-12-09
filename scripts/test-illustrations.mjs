import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readdir, readFile } from "node:fs/promises"
import { resolve } from "node:path"
import { pathToFileURL } from "node:url"
import { chromium } from "playwright"
import "./course-loader.mjs"

const { course, examples, chapterOf, chapters } = await import("../src/course/catalog.ts")
const courseFiles = [...course, ...examples.values()]
const web = await readFile("dist/classroom.html", "utf8")
const standalone = await readFile("dist/architect-flight-school.html", "utf8")
const manifest = (text) =>
  JSON.parse(text.match(/<script type="application\/json" id="plate-index">([^<]+)<\/script>/)[1])
const catalog = manifest(web)
const index = catalog.entries
assert.deepEqual(manifest(standalone), catalog)
assert.deepEqual(Object.keys(index).sort(), courseFiles.map((f) => f.id).sort())
assert(!web.includes('<script type="application/octet-stream" id="plate-pack-'))
const files = await readdir("public/infographics")
assert.deepEqual(files.sort(), courseFiles.map((f) => f.id.replaceAll("/", "--") + ".webp").sort())
const sw = await readFile("dist/sw.js", "utf8")
const hashes = new Set()
for (const [chapter, info] of chapters.entries()) {
  const name = catalog.files[chapter]
  const bytes = await readFile("dist/" + name)
  assert(name.includes(createHash("sha256").update(bytes).digest("hex").slice(0, 16)))
  assert(sw.includes(JSON.stringify(name)))
  const marker = '<script type="application/octet-stream" id="plate-pack-' + chapter + '">'
  const embeddedStart = standalone.indexOf(marker)
  assert(embeddedStart >= 0, name)
  const payload = embeddedStart + marker.length
  assert(
    Buffer.from(
      standalone.slice(payload, standalone.indexOf("</script>", payload)),
      "base64"
    ).equals(bytes),
    name
  )
  let consumed = 0
  for (const flight of courseFiles.filter((f) => chapterOf(f) === info.id)) {
    const [pack, start, length] = index[flight.id]
    assert.equal(pack, chapter)
    assert.equal(start, consumed)
    const image = await readFile("public/infographics/" + flight.id.replaceAll("/", "--") + ".webp")
    assert.equal(image.length, length)
    assert(image.equals(bytes.subarray(start, start + length)), flight.id)
    const hash = createHash("sha256").update(image).digest("hex")
    assert(!hashes.has(hash), "Duplicate artwork: " + flight.id)
    hashes.add(hash)
    consumed += length
  }
  assert.equal(consumed, bytes.length)
}
const browser = await chromium.launch()
try {
  const page = await browser.newPage()
  await page.goto(pathToFileURL(resolve("dist/architect-flight-school.html")).href)
  const decoded = await page.evaluate(async () => {
    const catalog = JSON.parse(document.getElementById("plate-index").textContent)
    let count = 0
    for (const chapter of catalog.files.keys()) {
      const raw = atob(document.getElementById("plate-pack-" + chapter).textContent)
      const blob = new Blob([Uint8Array.from(raw, (char) => char.charCodeAt(0))])
      for (const [id, [pack, start, size]] of Object.entries(catalog.entries)) {
        if (pack !== chapter) continue
        const image = await createImageBitmap(blob.slice(start, start + size, "image/webp"))
        const landscape = image.width >= 1100 && image.height >= 600 && image.width > image.height
        image.close()
        if (!landscape) throw Error("Unexpected exhibit dimensions for " + id)
        count++
      }
    }
    return count
  })
  assert.equal(decoded, courseFiles.length)
} finally {
  await browser.close()
}
console.log(
  hashes.size +
    " unique lesson illustrations verified in the online, offline and standalone editions."
)
