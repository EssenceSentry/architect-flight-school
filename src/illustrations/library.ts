// Web editions fetch a chapter on demand. Standalone copies carry the same WebP
// bytes in inert script elements so file:// works without a service worker.
type Entry = [chapter: number, start: number, size: number]
let directory: { entries: Record<string, Entry>; files: string[] } | undefined
let latest: { chapter: number; bytes: Promise<Blob> } | undefined
export function plateFilename(id: string) {
  return id.replaceAll("/", "--") + ".webp"
}
function loadChapter(chapter: number, file: string) {
  const embedded = document.getElementById("plate-pack-" + chapter)
  if (embedded) {
    const binary = atob(embedded.textContent ?? "")
    return Promise.resolve(new Blob([Uint8Array.from(binary, (c) => c.charCodeAt(0))]))
  }
  return fetch("./" + file).then((response) => {
    if (!response.ok) throw Error("Illustration download failed")
    return response.blob()
  })
}
export async function plateSource(id: string, attempt = 0) {
  const index = document.getElementById("plate-index")
  if (!index) return "./infographics/" + plateFilename(id) + (attempt ? "?retry=" + attempt : "")
  directory ??= JSON.parse(index.textContent ?? "{}")
  const entry = directory?.entries[id]
  if (!directory || !entry) throw Error("Illustration is missing from the course")
  const [chapter, start, size] = entry
  if (latest?.chapter !== chapter || attempt > 0)
    latest = { chapter, bytes: loadChapter(chapter, directory.files[chapter]) }
  const pending = latest
  try {
    const pack = await pending.bytes
    if (pack.size < start + size) throw Error("Incomplete illustration download")
    return URL.createObjectURL(pack.slice(start, start + size, "image/webp"))
  } catch (error) {
    if (latest === pending) latest = undefined
    throw error
  }
}
