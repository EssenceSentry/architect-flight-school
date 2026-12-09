import { type Dispatch, dispatchById } from "./cases"
import { networkById } from "./networks"
export const minutesAvailable = 5
export type Report = { cause: number; action: number; confidence: number }
export type Shift = {
  id: string
  caseId: string
  fault: number
  probes: number[]
  report: Report
  filed: boolean
}
export type Board = { links: number[]; tested: boolean }
export type TowerLog = { active?: Shift; history: Shift[]; boards: Record<string, Board> }
export const emptyTower = (): TowerLog => ({ history: [], boards: {} })
export function startShift(c: Dispatch, log: TowerLog): Shift {
  const counts = c.faults.map(
    (_, i) => log.history.filter((h) => h.caseId === c.id && h.fault === i).length
  )
  const pool = counts.map((n, i) => (n === Math.min(...counts) ? i : -1)).filter((i) => i >= 0)
  const fault = pool[Math.floor(Math.random() * pool.length)]
  return {
    id: crypto.randomUUID(),
    caseId: c.id,
    fault,
    probes: [],
    report: { cause: -1, action: -1, confidence: 70 },
    filed: false,
  }
}
export function minutesUsed(c: Dispatch, s: Shift) {
  return s.probes.reduce((total, i) => total + c.probes[i].minutes, 0)
}
export function candidates(c: Dispatch, s: Shift) {
  return c.faults
    .map((_, i) => i)
    .filter((i) => s.probes.every((j) => c.probes[j].readings[i] === c.probes[j].readings[s.fault]))
}
export function mark(c: Dispatch, s: Shift) {
  return {
    diagnosis: s.fault === s.report.cause,
    action: s.fault === s.report.action,
    evidence: candidates(c, s).length === 1,
  }
}
export function openProbe(c: Dispatch, s: Shift, i: number): Shift {
  if (
    s.filed ||
    !Number.isInteger(i) ||
    !c.probes[i] ||
    s.probes.includes(i) ||
    minutesUsed(c, s) + c.probes[i].minutes > minutesAvailable
  )
    return s
  return { ...s, probes: [...s.probes, i] }
}
export function fileReport(log: TowerLog, s: Shift): TowerLog {
  if (
    s.filed ||
    s.report.cause < 0 ||
    s.report.action < 0 ||
    !s.probes.length ||
    log.active?.id !== s.id ||
    log.active.filed
  )
    return log
  const done = { ...s, filed: true }
  return {
    ...log,
    active: done,
    history: [done, ...log.history.filter((h) => h.id !== s.id)].slice(0, 120),
  }
}
export function calibration(history: Shift[]) {
  const n = history.length
  if (!n) return null
  return {
    n,
    accuracy: history.reduce((a, s) => a + Number(s.fault === s.report.cause), 0) / n,
    confidence: history.reduce((a, s) => a + s.report.confidence / 100, 0) / n,
    brier:
      history.reduce(
        (a, s) => a + (s.report.confidence / 100 - Number(s.fault === s.report.cause)) ** 2,
        0
      ) / n,
  }
}
const obj = (x: unknown) => !!x && typeof x === "object" && !Array.isArray(x)
const index = (x: unknown, n: number): x is number =>
  typeof x === "number" && Number.isInteger(x) && x >= 0 && x < n
const indices = (x: unknown, n: number): x is number[] =>
  Array.isArray(x) && x.length <= n && x.every((i) => index(i, n)) && new Set(x).size === x.length
function isShift(x: unknown): x is Shift {
  if (!obj(x)) return false
  const s = x as Shift,
    c = dispatchById.get(s.caseId)
  return (
    !!c &&
    typeof s.id === "string" &&
    s.id.length > 0 &&
    s.id.length <= 64 &&
    index(s.fault, 3) &&
    indices(s.probes, c.probes.length) &&
    minutesUsed(c, s) <= minutesAvailable &&
    typeof s.filed === "boolean" &&
    obj(s.report) &&
    [s.report.cause, s.report.action].every((v) => index(v, 3) || (!s.filed && v === -1)) &&
    [40, 55, 70, 85, 95].includes(s.report.confidence) &&
    (!s.filed || s.probes.length > 0)
  )
}
export function isTowerLog(x: unknown): x is TowerLog {
  if (!obj(x)) return false
  const log = x as TowerLog
  return (
    (log.active === undefined || isShift(log.active)) &&
    Array.isArray(log.history) &&
    log.history.length <= 120 &&
    log.history.every((s) => isShift(s) && s.filed) &&
    new Set(log.history.map((s) => s.id)).size === log.history.length &&
    obj(log.boards) &&
    Object.entries(log.boards).every(([k, b]) => {
      const n = networkById.get(k)
      return !!n && obj(b) && indices(b.links, n.links.length) && typeof b.tested === "boolean"
    })
  )
}
