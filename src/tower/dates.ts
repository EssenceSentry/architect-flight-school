export type Preferences = { exam: string; minutes: number; mock: boolean }
export function dayCode(date: Date) {
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, "0"),
    String(date.getDate()).padStart(2, "0"),
  ].join("-")
}
export function dayIndex(s: string) {
  return Date.parse(s + "T00:00:00Z") / 86400000
}
export function addDays(s: string, days: number) {
  return new Date((dayIndex(s) + days) * 86400000).toISOString().slice(0, 10)
}
export function validPreferences(x: unknown): x is Preferences {
  if (!x || typeof x !== "object") return false
  const p = x as Preferences
  return (
    typeof p.exam === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(p.exam) &&
    Number.isFinite(dayIndex(p.exam)) &&
    addDays(p.exam, 0) === p.exam &&
    Number.isInteger(p.minutes) &&
    p.minutes >= 15 &&
    p.minutes <= 180 &&
    typeof p.mock === "boolean"
  )
}
