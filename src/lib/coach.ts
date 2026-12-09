import { tasks } from "./school"
export type Brief = {
  role: "instructor" | "customer" | "examiner"
  title: string
  context: string
  task?: string
  source?: string
  starter?: string
}
export function askCoach(brief: Brief) {
  window.dispatchEvent(new CustomEvent("flight-school-coach", { detail: brief }))
}
const lessons = tasks.flatMap((t) =>
  t.lessons.map((l, i) => ({ ...l, task: t.id, link: `#task/${t.id}/${i}` }))
)
const stop = new Set(
  "what which should would could about answer explain compare design architecture this that with for the how and are from can aws why you does have when into".split(
    " "
  )
)
function terms(s: string) {
  return new Set(
    s
      .toLowerCase()
      .match(/[a-z0-9]{2,}/g)
      ?.filter((w) => !stop.has(w)) ?? []
  )
}
const index = lessons.map((l) => ({ title: terms(l.title + " " + l.recall), body: terms(l.body) }))
export function evidence(question: string, brief: Brief) {
  const words = terms(question + " " + brief.title),
    freq = new Map<string, number>()
  for (const w of words)
    freq.set(w, Math.log(1 + lessons.length / (1 + index.filter((x) => x.body.has(w)).length)))
  return lessons
    .map((l, i) => ({
      l,
      score:
        (l.task === brief.task ? 3 : 0) +
        [...words].reduce(
          (sum, w) =>
            sum +
            (freq.get(w) ?? 0) * ((index[i].title.has(w) ? 3 : 0) + (index[i].body.has(w) ? 1 : 0)),
          0
        ),
    }))
    .filter((r) => r.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3)
    .map((x) => x.l)
}
