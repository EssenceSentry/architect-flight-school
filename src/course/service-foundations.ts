import { campaignById } from "../journey/campaign"
import { artifacts, followUp } from "../journey/workshops"
import { activities } from "../minute/activities"
import definitions from "./service-foundations.json" with { type: "json" }
import { teachingParagraph } from "./teaching"
import type { Flight } from "./types"

export type Foundation = (typeof definitions)[number]
export const foundationByName = new Map(definitions.map((entry) => [entry.name, entry]))
const vocabulary = new Map<string, Foundation>()
for (const entry of definitions)
  for (const label of [entry.name, ...entry.aliases]) vocabulary.set(label.toLowerCase(), entry)

const escapeLabel = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
const names = [...vocabulary.keys()].sort((a, b) => b.length - a.length).map(escapeLabel)
const mentions = new RegExp("\\b(?:" + names.join("|") + ")(?![a-z0-9_])", "gi")
// These words are also ordinary English nouns or units. Only the product spelling counts.
const exact = new Set([
  "Config",
  "Organizations",
  "Shield",
  "Inspector",
  "Budgets",
  "RAM",
  "Glue",
  "Artifact",
  "Backup",
])
const generic = new Set([...exact].map((word) => word.toLowerCase()))
function inText(text: string) {
  const found = new Set<Foundation>()
  for (const [word] of text.matchAll(mentions)) {
    if (generic.has(word.toLowerCase()) && !exact.has(word)) continue
    found.add(vocabulary.get(word.toLowerCase())!)
  }
  return found
}

// A definition can use a parent service (for example DynamoDB in the DAX primer).
function prerequisiteOrder(terms: Set<Foundation>) {
  const seen = new Set<Foundation>(),
    sorted: Foundation[] = []
  function introduce(term: Foundation) {
    if (seen.has(term)) return
    seen.add(term)
    for (const dependency of inText(term.body)) introduce(dependency)
    sorted.push(term)
  }
  terms.forEach(introduce)
  return sorted
}

export const servicesInText = (text: string) => prerequisiteOrder(inText(text))

const cache = new WeakMap<Flight, { reading: Foundation[]; practice: Foundation[] }>()
export function lessonServices(f: Flight, practice: boolean, legacyMatch = false) {
  let lists = cache.get(f)
  if (!lists) {
    const reading = inText([f.title, teachingParagraph(f), f.checks[0].why].join("\n"))
    const campaign = campaignById.get(f.id)
    const extra = [
      f.rule,
      f.checks,
      activities[f.id],
      f.lab?.control,
      f.lab?.options,
      f.lab?.circuit?.nodes.map((n) => n.label),
      f.lab?.observe(0),
      f.lab?.observe(1),
      followUp(f.id, 0),
      followUp(f.id, 1),
      f.id.startsWith("backstage/") ? artifacts[f.id.slice("backstage/".length)] : undefined,
      campaign && [campaign.event, campaign.component, campaign.design, campaign.change],
    ]
    const applied = new Set([...reading, ...inText(JSON.stringify(extra))])
    lists = { reading: prerequisiteOrder(reading), practice: prerequisiteOrder(applied) }
    cache.set(f, lists)
  }
  if (practice && legacyMatch && f.id === "1.1/0")
    return [...lists.practice, foundationByName.get("Amazon ECR")!]
  return practice ? lists.practice : lists.reading
}
