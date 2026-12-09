import { createHash } from "node:crypto"
import { mkdir, readFile, writeFile } from "node:fs/promises"
import { join } from "node:path"
import "./course-loader.mjs"

export async function buildIllustrations(base) {
  const { chapters, course, chapterOf, examples } = await import("../src/course/catalog.ts")
  const dir = join(base, "plates")
  await mkdir(dir, { recursive: true })
  const index = {},
    inline = [],
    names = [],
    hash = createHash("sha256")
  const all = [...course, ...examples.values()]
  for (const [i, chapter] of chapters.entries()) {
    const parts = []
    let offset = 0
    for (const flight of all.filter((f) => chapterOf(f) === chapter.id)) {
      const name = flight.id.replaceAll("/", "--") + ".webp"
      const bytes = await readFile(join("public", "infographics", name))
      if (
        bytes.length < 1000 ||
        bytes.toString("ascii", 0, 4) !== "RIFF" ||
        bytes.toString("ascii", 8, 12) !== "WEBP"
      )
        throw Error("Invalid plate for " + flight.id)
      index[flight.id] = [i, offset, bytes.length]
      parts.push(bytes)
      offset += bytes.length
    }
    const pack = Buffer.concat(parts)
    const fingerprint = createHash("sha256").update(pack).digest("hex").slice(0, 16)
    const file = "plates/" + i + "-" + fingerprint + ".bin"
    await writeFile(join(base, file), pack)
    names.push(file)
    hash.update(pack)
    inline.push(
      '<script type="application/octet-stream" id="plate-pack-' +
        i +
        '">' +
        pack.toString("base64") +
        "</script>"
    )
  }
  if (Object.keys(index).length !== all.length) throw Error("Incomplete visual course index")
  const manifest =
    '<script type="application/json" id="plate-index">' +
    JSON.stringify({ entries: index, files: names }) +
    "</script>"
  return { manifest, inline: inline.join(""), names, digest: hash.digest("hex") }
}
