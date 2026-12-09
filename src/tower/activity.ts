import type { Profile } from "@/lib/school"
import { addDays, dayIndex } from "./dates"
import { networks, solved } from "./networks"
// Minutes are planning credits for observed completions, not a wall-clock timer.
export type StudyDays = Record<string, Record<string, number>>
const object = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v)
export function validStudyDays(x: unknown): x is StudyDays {
  if (!object(x)) return false
  const days = Object.entries(x)
  return (
    days.length <= 90 &&
    days.every(
      ([d, entries]) =>
        /^\d{4}-\d{2}-\d{2}$/.test(d) &&
        Number.isFinite(dayIndex(d)) &&
        addDays(d, 0) === d &&
        object(entries) &&
        Object.entries(entries).length <= 512 &&
        Object.entries(entries).every(
          ([k, v]) =>
            k.length <= 95 &&
            /^(read|wire|call|session|recall|minute)\//.test(k) &&
            [1, 2, 6, 8, 12, 16, 20, 180].includes(Number(v)) &&
            typeof v === "number"
        )
    )
  )
}
export const credited = (d?: Record<string, number>) =>
  Object.values(d ?? {}).reduce((a, b) => a + b, 0)
export function activityChange(before: Profile, after: Profile): Record<string, number> {
  const entries: Record<string, number> = {}
  const minute = after.minutes?.run
  if (
    minute?.end === "complete" &&
    (before.minutes?.run?.key !== minute.key || before.minutes.run.end !== "complete")
  )
    entries["minute/" + minute.key] = 1
  if (before.read !== after.read)
    for (const key of after.read) if (!before.read.includes(key)) entries["read/" + key] = 6
  if (before.recalls !== after.recalls)
    for (const [k, c] of Object.entries(after.recalls ?? {}))
      if (c.last > (before.recalls?.[k]?.last ?? 0)) entries["recall/" + k] = 2
  if (before.tower !== after.tower) {
    const known = new Set(before.tower?.history.map((r) => r.id))
    for (const r of after.tower?.history ?? []) if (!known.has(r.id)) entries["call/" + r.id] = 8
    for (const n of networks) {
      const b = after.tower?.boards[n.id],
        old = before.tower?.boards[n.id]
      if (b?.tested && solved(n, b.links) && !(old?.tested && solved(n, old.links)))
        entries["wire/" + n.id] = 12
    }
  }
  if (before.history !== after.history) {
    const known = new Set(before.history.map((x) => x.started))
    for (const s of after.history)
      if (!known.has(s.started))
        entries["session/" + s.started] = {
          "Mock exam": 180,
          Diagnostic: 20,
          "Daily flight": 16,
          "Task drill": 12,
          "Spaced review": 12,
        }[s.mode]
  }
  return entries
}
export function recordActivity(days: StudyDays, date: string, entries: Record<string, number>) {
  const prior = days[date] ?? {}
  const fresh = Object.entries(entries)
    .filter(([id]) => !Object.hasOwn(prior, id))
    .slice(0, Math.max(0, 512 - Object.keys(prior).length))
  if (!fresh.length) return days
  const merged = { ...days, [date]: { ...prior, ...Object.fromEntries(fresh) } }
  return Object.fromEntries(
    Object.keys(merged)
      .sort()
      .slice(-90)
      .map((d) => [d, merged[d]])
  )
}
