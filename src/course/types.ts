export type MicroCheck = {
  prompt: string
  answer: string
  foil: string
  extras?: string[]
  other?: string
  why: string
}
export type MicroContent = { id: string; title: string; rule: string; checks: MicroCheck[] }
export type Observation = {
  reading: string
  question: string
  answer: string
  foil: string
  why: string
  trace?: number[]
  comparison?: number[]
  nodes?: string[]
}
export type Circuit = {
  nodes: { id: string; label: string; x: number; y: number }[]
  links: [string, string][]
  active: number[]
  adjustable: number
  enabledChoice: number
}
export type Lab = {
  circuit?: Circuit
  kind: "simulation" | "wiring" | "incident" | "calculator"
  control: string
  verb: string
  options: [string, string]
  observe: (choice: number) => Observation
}
export type Flight = MicroContent & {
  position?: string
  anchor: string
  category:
    | "Ticketing lab"
    | "Campaign"
    | "Exam case"
    | "Adaptive review"
    | "Field lesson"
    | "Service decision"
    | "Concept"
    | "Tradeoff"
    | "Case"
    | "Simulator"
    | "Wiring"
    | "Investigation"
    | "Checkpoint"
    | "Rehearsal"
    | "Walkthrough"
  dossier?: { id: string; title: string; stage: number }
  source: string
  secondSource?: string
  lab?: Lab
  role?: "instructor" | "customer" | "examiner"
}
export const check = (prompt: string, answer: string, foil: string, why: string): MicroCheck => ({
  prompt,
  answer,
  foil,
  why,
})
export function guided(
  id: string,
  anchor: string,
  title: string,
  rule: string,
  source: string,
  category: Flight["category"],
  lab: Lab,
  why: string,
  role: Flight["role"] = "examiner"
): Flight {
  const outcome = lab.observe(0)
  return {
    id,
    anchor,
    title,
    rule,
    source,
    category,
    lab,
    role,
    checks: [
      check(lab.control, lab.options[0], lab.options[1], why),
      check(outcome.question, outcome.answer, outcome.foil, outcome.why),
    ],
  }
}

export const isReading = (f: Flight) =>
  ["Concept", "Field lesson", "Walkthrough", "Service decision", "Tradeoff", "Case"].includes(
    f.category
  )
