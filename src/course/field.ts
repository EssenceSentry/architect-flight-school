import field from "./field-cards.json" with { type: "json" }
import serviceGroups from "./service-cases.json" with { type: "json" }
import { check, type Flight } from "./types"

export const manuscript = field as Record<string, { digest: string; parts: (string | number)[][] }>
export function technicalFlights(anchor: string, body: string, source: string): Flight[] {
  const words = body.trim().split(/\s+/)
  let start = 0
  return (manuscript[anchor]?.parts ?? []).map(([count, ...row], i) => {
    const [title, prompt, answer, foil, why, prompt2, answer2, foil2, why2] = row.map(String)
    const rule = words.slice(start, start + Number(count)).join(" ")
    start += Number(count)
    return {
      id: "field/" + anchor + "/" + i,
      anchor,
      title,
      rule,
      source,
      category: "Field lesson",
      checks: [check(prompt, answer, foil, why), check(prompt2, answer2, foil2, why2)],
    }
  })
}
export const serviceFlights: Flight[] = serviceGroups.map(([intro, a, b]) => {
  const [anchor, title, rule] = intro
  const first = a[0].split(" (previously")[0],
    second = b[0].replace(/^~/, "")
  return {
    id:
      "service/" +
      a[0]
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/-$/, ""),
    anchor,
    title,
    rule,
    source: a[3],
    secondSource: b[3],
    category: "Service decision",
    checks: [
      check(a[1], first, b[0].startsWith("~") ? "AWS Backup" : second, a[2]),
      check(
        b[1],
        second,
        b[0].startsWith("~") ? "Review the replication status only" : first,
        b[2]
      ),
    ],
  }
})
