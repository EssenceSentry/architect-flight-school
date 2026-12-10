import d1 from "../content/domain1.json" with { type: "json" }
import d2 from "../content/domain2.json" with { type: "json" }
import d3 from "../content/domain3.json" with { type: "json" }
import d4 from "../content/domain4.json" with { type: "json" }
import d5 from "../content/domain5.json" with { type: "json" }
import { storyFlights } from "../journey/campaign"
import { examFlights } from "../journey/exam"
import { reviewExamples } from "../journey/reviews"
import { workFlights } from "../journey/workshops"
import b1 from "../minute/content/domain1.json" with { type: "json" }
import b2 from "../minute/content/domain2.json" with { type: "json" }
import b3 from "../minute/content/domain3.json" with { type: "json" }
import b4 from "../minute/content/domain4.json" with { type: "json" }
import b5 from "../minute/content/domain5.json" with { type: "json" }
import caseRows from "./case-flights.json" with { type: "json" }
import { serviceFlights, technicalFlights } from "./field"
import { investigationFlights, simulationFlights, wiringFlights } from "./labs"
import { calculatorFlights, capstoneRows, checkrides } from "./rehearsals"
import { tradeoff } from "./tradeoffs"
import { check, type Flight, type Lab } from "./types"
export const units = [...d1, ...d2, ...d3, ...d4, ...d5]
const originals = [...b1, ...b2, ...b3, ...b4, ...b5]
const cases = new Map(caseRows.map((r) => [r[0], r]))
const sims = simulationFlights(),
  desks = investigationFlights(),
  net = wiringFlights(),
  math = calculatorFlights(),
  briefs = checkrides()
const practiced = new Set<string>()
const orientation: Record<Lab["kind"], [string, string, string, string, string, string, string]> = {
  wiring: [
    "Read a wiring panel",
    "A link carries traffic from its first node to its second. Set the link, predict the observation, then test the route.",
    "Which control changes the route?",
    "The named link",
    "The result label",
    "After testing, read…",
    "The observed path",
  ],
  simulation: [
    "Run a controlled experiment",
    "You get a baseline, a target and one adjustable setting. Pick a value, predict the result, then run the workload.",
    "What changes between runs?",
    "One design setting",
    "Every input at once",
    "What tells you whether it worked?",
    "The measured result",
  ],
  incident: [
    "Read the incident instruments",
    "A symptom can have several causes. Choose a probe, predict its observation, then run it before diagnosing.",
    "What should a probe distinguish?",
    "Competing causes",
    "Service names alone",
    "Which finding supports a diagnosis?",
    "An observation specific to that fault",
  ],
  calculator: [
    "Use the rehearsal calculator",
    "The panel fixes the workload and prices. Choose the setting, predict the output and run the calculation.",
    "Which input should you change?",
    "The named setting",
    "The supplied workload",
    "What should you compare with the limit?",
    "The measured output",
  ],
}
function tutorial(f: Flight): Flight {
  const kind = f.lab!.kind,
    [title, rule, q1, a, foil, q2, b] = orientation[kind]
  return {
    id: "how/" + kind,
    anchor: f.anchor,
    title,
    rule,
    source: f.source,
    category: "Walkthrough",
    checks: [
      check(q1, a, foil, "Change the input the panel exposes."),
      check(q2, b, "The name of the selected option", "Use the output to justify the decision."),
    ],
  }
}
const sourceAt = (anchor: string) =>
  units.find((u) => u.id === anchor.split("/")[0])!.lessons[Number(anchor.split("/")[1])].source
const additions = [...storyFlights(sourceAt), ...examFlights(sourceAt), ...workFlights]
export const course: Flight[] = []
function add(f: Flight) {
  if (f.lab && !practiced.has(f.lab.kind)) {
    practiced.add(f.lab.kind)
    course.push(tutorial(f))
  }
  course.push(f)
}
for (const [unitIndex, t] of units.entries()) {
  const unitLessons = originals.filter((l) => l.id.split("/")[0] === t.id)
  const laterWiring: Flight[] = []
  for (const [i, base] of unitLessons.entries()) {
    const revisit = laterWiring.shift()
    const source = t.lessons[i].source,
      anchor = base.id
    add({ ...base, anchor, source, category: "Concept" })
    for (const f of technicalFlights(anchor, t.lessons[i].body, source)) add(f)
    for (const q of t.questions.filter((q) => q.lesson === i)) {
      const r = cases.get(q.id)
      if (!r) throw Error("Missing scenario " + q.id)
      add({
        id: "case/" + q.id,
        anchor,
        title: q.title,
        rule: r[1],
        source: q.source,
        category: "Case",
        checks: [check(r[2], r[3], r[4], r[5]), check(r[6], r[7], r[8], r[9])],
      })
    }
    const boundary = tradeoff(anchor, source)
    if (boundary) add(boundary)
    for (const b of briefs.filter((x) => x.anchor === anchor)) {
      add(b)
      const prefix = b.id.split("/").slice(1).join("/") + "/"
      sims.filter((x) => x.id.startsWith("sim/" + prefix)).forEach(add)
    }
    for (const f of [...net, ...math, ...desks].filter((l) => l.anchor === anchor)) {
      if (f.id.startsWith("wire/") && !f.id.endsWith("/0")) laterWiring.push(f)
      else add(f)
    }
    for (const f of serviceFlights.filter((f) => f.anchor === anchor)) add(f)
    for (const f of additions.filter((f) => (f.position ?? f.anchor) === anchor)) add(f)
    if (revisit) add(revisit)
    if (i === 2)
      add({
        id: "review/" + t.id,
        anchor,
        title: "Apply an earlier decision",
        category: "Adaptive review",
        source,
        rule: "Use the evidence in a different application.",
        checks: base.checks,
      })
  }
  laterWiring.forEach(add)
  const earlier = units[Math.max(0, unitIndex - 2)]
  const prior = originals.find((l) => l.id === earlier.id + "/0")!
  const current = unitLessons[unitLessons.length - 1]
  add({
    id: "checkpoint/" + t.id,
    anchor: unitLessons[0].id,
    title: "Recall · " + t.id,
    rule: "Use the clues to recall two decisions from the path.",
    source: earlier.lessons[0].source,
    secondSource: t.lessons[t.lessons.length - 1].source,
    category: "Checkpoint",
    checks: [prior.checks[1], current.checks[0]],
  })
}
for (const [i, row] of capstoneRows.entries()) {
  const anchor = ["1.1/0", "1.1/8", "3.2/1", "4.2/3", "5.3/5"][i],
    source = units.find((t) => t.id === anchor.split("/")[0])!.lessons[Number(anchor.split("/")[1])]
      .source
  course.push({
    id: "final/" + i,
    anchor,
    source,
    title: row[0],
    rule: row[1],
    category: "Rehearsal",
    checks: [check(row[2], row[3], row[4], row[5]), check(row[6], row[7], row[8], row[9])],
  })
}
export const flightById = new Map(course.map((f) => [f.id, f]))
export const flightIndex = new Map(course.map((f, i) => [f.id, i]))
export const chapterOf = (f: Flight) =>
  f.category === "Rehearsal" ? "Final approach" : (f.position ?? f.anchor).split("/")[0]
export const chapters = [
  ...units.map((t) => ({ id: t.id, title: t.title })),
  { id: "Final approach", title: "Final approach · Restore airport operations" },
].map((t) => ({ ...t, flights: course.filter((f) => chapterOf(f) === t.id) }))

export const examples = new Map(
  reviewExamples.map((f) => [f.id, { ...f, source: sourceAt(f.anchor) }])
)
export const variantById = (id: string) => examples.get(id) ?? flightById.get(id)
export const anchorTitle = (anchor: string) =>
  units.find((t) => t.id === anchor.split("/")[0])?.lessons[Number(anchor.split("/")[1])]?.title ??
  anchor
