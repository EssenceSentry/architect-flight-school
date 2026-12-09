import { access } from "./governance"
import { migrate, recovery } from "./recovery"
import { release } from "./release"
import { retrieval } from "./retrieval"
import { cache, dispatch } from "./traffic"
export const missions = [dispatch, retrieval, access, cache, recovery, migrate, release]
export const missionById = new Map(missions.map((m) => [m.id, m]))
export type Trial = { config: number[]; prediction: string; at: number; defense?: string }
export type FlightRecord = Record<string, Trial[]>
export const caseKey = (id: string, v: number) => `${id}/${v}`
export function isRecord(x: unknown): x is FlightRecord {
  if (!x || typeof x !== "object" || Array.isArray(x)) return false
  return Object.entries(x).every(([key, list]) => {
    const [id, v] = key.split("/"),
      m = missionById.get(id)
    return (
      !!m &&
      ["0", "1"].includes(v) &&
      key === caseKey(id, Number(v)) &&
      Array.isArray(list) &&
      list.length <= 12 &&
      list.every(
        (s) =>
          s &&
          Array.isArray(s.config) &&
          s.config.length === m.controls.length &&
          s.config.every(
            (val: unknown, i: number) =>
              typeof val === "number" &&
              Number.isInteger(val) &&
              val >= 0 &&
              val < m.controls[i].options.length
          ) &&
          (s.defense === undefined || (typeof s.defense === "string" && s.defense.length <= 500)) &&
          typeof s.prediction === "string" &&
          s.prediction.length <= 500 &&
          Number.isSafeInteger(s.at) &&
          s.at >= 0
      )
    )
  })
}

export function rememberTrial(key: string, previous: Trial[], trial: Trial) {
  const all = [...previous, trial]
  if (all.length <= 12) return all
  const [id, variant] = key.split("/")
  const mission = missionById.get(id)
  const passed = (r: Trial) =>
    mission?.simulate(r.config, Number(variant)).checks.every((c) => c.pass)
  const recent = all.slice(-12)
  if (!recent.some(passed) && passed(all[0])) return [all[0], ...all.slice(-11)]
  return recent
}
