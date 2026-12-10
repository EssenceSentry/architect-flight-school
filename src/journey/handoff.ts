import { blankMinutes, type Minutes, type Receipt, type Run } from "../minute/model"

const stable = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b)
function recent<T>(a: T, b: T, timestamp: (v: T) => number): T {
  const diff = timestamp(a) - timestamp(b)
  return diff > 0 ? a : diff < 0 ? b : JSON.stringify(a) >= JSON.stringify(b) ? a : b
}
function union<T>(a: Record<string, T> = {}, b: Record<string, T> = {}, both: (x: T, y: T) => T) {
  const out: Record<string, T> = {}
  for (const key of [...new Set([...Object.keys(a), ...Object.keys(b)])].sort()) {
    if (["__proto__", "prototype", "constructor"].includes(key)) continue
    out[key] =
      Object.hasOwn(a, key) && Object.hasOwn(b, key)
        ? both(a[key], b[key])
        : Object.hasOwn(a, key)
          ? a[key]
          : b[key]
  }
  return out
}
function bestRun(x: Run, y: Run) {
  if (x.key !== y.key) return recent(x, y, (r) => r.began)
  const order = (r: Run) => r.answers.length * 4 + Number(Boolean(r.end)) * 2 + Number(r.second)
  const canonical =
    order(x) !== order(y)
      ? order(x) > order(y)
        ? x
        : y
      : recent(x, y, (r) => r.modified ?? r.ended)
  const lines = new Map([...(x.lines ?? []), ...(y.lines ?? [])].map((l) => [l.id, l]))
  const sorted = [...lines.values()].sort(
    (a, b) =>
      (a.at ?? 0) - (b.at ?? 0) ||
      Number(a.role === "assistant") - Number(b.role === "assistant") ||
      a.id.localeCompare(b.id)
  )
  return {
    ...canonical,
    fresh: x.fresh === true && y.fresh === true,
    modified: Math.max(x.modified ?? 0, y.modified ?? 0),
    lines: sorted.slice(-16),
    helped: [0, 1].map((i) => !!(x.helped?.[i] || y.helped?.[i])),
  }
}
export function mergeMinutes(a: Minutes, b: Minutes): Minutes {
  if (stable(a, b)) return a
  const receipts = union(a.receipts, b.receipts, (x, y) => {
    const preferred =
      x.answers.length !== y.answers.length
        ? x.answers.length > y.answers.length
          ? x
          : y
        : recent(x, y, (v) => v.at)
    return {
      ...preferred,
      fresh: x.fresh && y.fresh,
      helped: [0, 1].map((i) => !!(x.helped[i] || y.helped[i])),
    }
  })
  const demonstrations = union(a.demonstrations, b.demonstrations, (x, y) =>
    recent(x, y, (d) => d.at)
  )
  for (const d of [
    ...Object.values(a.demonstrations ?? {}),
    ...Object.values(b.demonstrations ?? {}),
  ]) {
    const logged = receipts[d.key]
    if (logged && logged.fresh) receipts[d.key] = { ...logged, fresh: false, helped: [true, true] }
  }
  // Keep a divergent offline answer as a separate repeat for the evidence report.
  for (const k of Object.keys(a.receipts ?? {})) {
    const x = a.receipts![k],
      y = b.receipts?.[k]
    if (!y || !x.answers.some((ans, i) => y.answers[i] && !stable(ans, y.answers[i]))) continue
    const other = stable(receipts[k].answers, x.answers) ? y : x
    const id = k.slice(0, 50) + "~" + other.answers.map((v) => v.join("")).join("-")
    receipts[id] = { ...other, key: id, fresh: false }
  }
  const forgotten = Math.max(a.forgotten ?? 0, b.forgotten ?? 0)
  const memory = Object.fromEntries(
    Object.entries(union(a.memory, b.memory, (x, y) => recent(x, y, (v) => v.at))).filter(
      ([, m]) => m.at > forgotten
    )
  )
  const cards = union(a.cards, b.cards, (x, y) => ({
    ...recent(x, y, (c) => c.last),
    best: Math.max(x.best, y.best),
    attempts: Math.max(x.attempts, y.attempts),
  }))
  const completed: Record<string, number> = {}
  for (const r of Object.values(receipts) as Receipt[])
    if (r.answers.length === 2) completed[r.lesson] = (completed[r.lesson] ?? 0) + 1
  for (const [id, n] of Object.entries(completed))
    if (cards[id] && cards[id].attempts < n) cards[id] = { ...cards[id], attempts: n }
  const chosen = recent(
    { g: a.dailyGoal, t: a.goalAt ?? 0 },
    { g: b.dailyGoal, t: b.goalAt ?? 0 },
    (v) => v.t
  )
  let run = a.run && b.run ? bestRun(a.run, b.run) : (a.run ?? b.run)
  if (run && forgotten >= (run.modified ?? run.began) && run.thought) run = { ...run, thought: "" }
  return {
    dailyGoal: chosen.g,
    goalAt: chosen.t,
    introduced: union(a.introduced, b.introduced, Math.min),
    demonstrations,
    studied: union(a.studied, b.studied, Math.max),
    cards,
    exposures: union(a.exposures, b.exposures, (x, y) => recent(x, y, (v) => -v.at)),
    days: union(a.days, b.days, (x, y) => union(x, y, Math.max)),
    receipts,
    memory,
    forgotten,
    run,
  }
}
export const hasStudy = (s: Minutes) =>
  !!(
    s.run ||
    Object.keys(s.introduced ?? {}).length ||
    Object.keys(s.studied ?? {}).length ||
    Object.keys(s.cards).length ||
    s.goalAt ||
    s.forgotten ||
    s.dailyGoal !== blankMinutes().dailyGoal
  )
