import { course, flightById, flightIndex } from "../course/catalog"
import { addDays, dayCode } from "../tower/dates"
import { type Activity, activities } from "./activities"
import one from "./content/domain1.json" with { type: "json" }
import two from "./content/domain2.json" with { type: "json" }
import three from "./content/domain3.json" with { type: "json" }
import four from "./content/domain4.json" with { type: "json" }
import five from "./content/domain5.json" with { type: "json" }
export type Check = { prompt: string; answer: string; foil: string; why: string }
export type Bite = { id: string; title: string; rule: string; checks: Check[] }
export const bites: Bite[] = [...one, ...two, ...three, ...four, ...five]
export const biteById = flightById
export const limit = 60_000
const day = 86_400_000
type Pick = { kind: "pick"; prompt: string; tiles: string[]; why: string }
export type Exercise = Pick | Activity
export type Run = {
  key: string
  lesson: string
  seed: number
  alternative: boolean
  began: number
  second: boolean
  answers: number[][]
  end: "complete" | "elapsed" | null
  ended: number
  earned: number
}
export type Card = { attempts: number; best: number; level: number; last: number; due: number }
export type Minutes = {
  dailyGoal: 1 | 3 | 5
  cards: Record<string, Card>
  days: Record<string, Record<string, number>>
  run?: Run
}
export const blankMinutes = (): Minutes => ({ dailyGoal: 3, cards: {}, days: {} })
export function exercise(r: Run, step: number): Exercise {
  const b = biteById.get(r.lesson)!
  if (step === 1 && r.alternative && activities[b.id]) return activities[b.id]
  if (step === 1 && b.lab) {
    const o = b.lab.observe(r.answers[0]?.[0] ?? 0)
    return { kind: "pick", prompt: o.question, tiles: [o.answer, o.foil], why: o.why }
  }
  const c = b.checks[step]
  return { kind: "pick", prompt: c.prompt, tiles: [c.answer, c.foil], why: c.why }
}
export function tileOrder(r: Run, step: number, salt = 0) {
  const options = exercise(r, step).tiles.map((_, i) => i)
  let x = (r.seed + step * 11717 + salt * 6700417) >>> 0
  for (let j = options.length - 1; j > 0; j--) {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0
    const i = Math.floor((x / 4294967296) * (j + 1))
    ;[options[j], options[i]] = [options[i], options[j]]
  }
  return options
}
export function correctPick(e: Exercise, a: number[]) {
  return (
    a.length === (e.kind === "pick" ? 1 : e.kind === "match" ? 2 : 3) && a.every((v, i) => v === i)
  )
}
function validPick(e: Exercise, a: unknown): a is number[] {
  return (
    Array.isArray(a) &&
    a.length === (e.kind === "pick" ? 1 : e.kind === "match" ? 2 : 3) &&
    a.every((v) => Number.isInteger(v) && v >= 0 && v < e.tiles.length) &&
    (e.kind !== "sequence" || new Set(a).size === a.length)
  )
}
export function startMinute(
  s: Minutes,
  id: string,
  now = Date.now(),
  key = crypto.randomUUID(),
  seed = crypto.getRandomValues(new Uint32Array(1))[0]
): Minutes {
  if (!biteById.has(id)) return s
  return {
    ...s,
    run: {
      key,
      seed,
      lesson: id,
      alternative: (s.cards[id]?.attempts ?? 0) % 2 === 0,
      began: now,
      second: false,
      answers: [],
      end: null,
      ended: 0,
      earned: 0,
    },
  }
}
export function expire(s: Minutes, now: number): Minutes {
  const r = s.run
  if (!r || r.end || (now >= r.began && now < r.began + limit)) return s
  return { ...s, run: { ...r, end: "elapsed", ended: r.began + limit, earned: 0 } }
}
export function advance(s: Minutes, key: string, now: number): Minutes {
  const t = expire(s, now),
    r = t.run
  if (!r || r.key !== key || r.end || r.second || r.answers.length !== 1) return t
  return { ...t, run: { ...r, second: true } }
}
export function respond(s: Minutes, key: string, step: number, a: number[], now: number): Minutes {
  const t = expire(s, now),
    r = t.run
  if (
    !r ||
    r.key !== key ||
    r.end ||
    step !== Number(r.second) ||
    r.answers.length !== step ||
    !validPick(exercise(r, step), a)
  )
    return t
  const answers = [...r.answers, [...a]]
  if (!step) return { ...s, run: { ...r, answers } }
  const score = answers.reduce((v, pick, i) => v + Number(correctPick(exercise(r, i), pick)), 0)
  const date = dayCode(new Date(now)),
    prior = s.cards[r.lesson],
    today = s.days[date] ?? {},
    prevXP = today[r.lesson] ?? 0
  const xp = Math.max(prevXP, [2, 7, 15][score])
  const level =
    score === 2
      ? Math.min(5, (prior?.level ?? 0) + Number(!prior || prior.level === 0 || now >= prior.due))
      : 0
  const due =
    score === 2
      ? prior && prior.level > 0 && now < prior.due
        ? prior.due
        : now + [1, 3, 7, 14, 30][level - 1] * day
      : now + 600000
  return {
    ...s,
    run: { ...r, answers, end: "complete", ended: now, earned: xp - prevXP },
    cards: {
      ...s.cards,
      [r.lesson]: {
        attempts: (prior?.attempts ?? 0) + 1,
        best: Math.max(prior?.best ?? 0, score),
        level,
        last: now,
        due,
      },
    },
    days: { ...s.days, [date]: { ...today, [r.lesson]: xp } },
  }
}
export function frontier(s: Minutes) {
  const index = course.findIndex((f) => s.cards[f.id]?.best !== 2)
  return index < 0 ? course.length : index
}
export function isUnlocked(s: Minutes, id: string) {
  const index = flightIndex.get(id)
  return index !== undefined && index <= frontier(s)
}
export function launchFlight(
  s: Minutes,
  id: string,
  now = Date.now(),
  key = crypto.randomUUID(),
  seed = crypto.getRandomValues(new Uint32Array(1))[0]
) {
  if (!isUnlocked(s, id)) return s
  return startMinute(s, id, now, key, seed)
}
export function nextBite(s: Minutes, _now: number) {
  return course[Math.min(frontier(s), course.length - 1)]
}
export function streak(s: Minutes, date: string) {
  let d = s.days[date] ? date : addDays(date, -1),
    n = 0
  while (s.days[d]) {
    n++
    d = addDays(d, -1)
  }
  return n
}
export function totalXP(s: Minutes) {
  return Object.values(s.days).reduce(
    (sum, events) => sum + Object.values(events).reduce((a, b) => a + b, 0),
    0
  )
}
const obj = (v: unknown): v is Record<string, unknown> =>
  !!v && typeof v === "object" && !Array.isArray(v)
const nat = (v: unknown): v is number => typeof v === "number" && Number.isSafeInteger(v) && v >= 0
export function validMinutes(v: unknown): v is Minutes {
  if (
    !obj(v) ||
    ![1, 3, 5].includes(Number(v.dailyGoal)) ||
    typeof v.dailyGoal !== "number" ||
    !obj(v.cards) ||
    !obj(v.days)
  )
    return false
  if (
    !Object.entries(v.cards).every(
      ([k, c]) =>
        biteById.has(k) &&
        obj(c) &&
        nat(c.attempts) &&
        c.attempts > 0 &&
        nat(c.best) &&
        c.best <= 2 &&
        nat(c.level) &&
        c.level <= 5 &&
        nat(c.last) &&
        nat(c.due)
    )
  )
    return false
  if (
    !Object.entries(v.days).every(
      ([d, events]) =>
        /^\d{4}-\d{2}-\d{2}$/.test(d) &&
        Number.isFinite(Date.parse(d + "T00:00:00Z")) &&
        addDays(d, 0) === d &&
        obj(events) &&
        Object.keys(events).length > 0 &&
        Object.entries(events).every(
          ([k, x]) => biteById.has(k) && typeof x === "number" && [2, 7, 15].includes(x)
        )
    )
  )
    return false
  if (v.run === undefined) return true
  const r = v.run as Run
  if (
    !obj(r) ||
    typeof r.key !== "string" ||
    !r.key.length ||
    r.key.length > 80 ||
    !biteById.has(r.lesson) ||
    !nat(r.seed) ||
    r.seed > 4294967295 ||
    typeof r.alternative !== "boolean" ||
    typeof r.second !== "boolean" ||
    !nat(r.began) ||
    !nat(r.earned) ||
    r.earned > 15 ||
    !nat(r.ended) ||
    !Array.isArray(r.answers) ||
    r.answers.length > 2 ||
    !r.answers.every((a, i) => validPick(exercise(r, i), a))
  )
    return false
  if (r.second && r.answers.length < 1) return false
  if (r.end === "complete")
    return r.second && r.answers.length === 2 && r.ended >= r.began && r.ended < r.began + limit
  if (r.answers.length > 1 || r.earned) return false
  return r.end === null ? r.ended === 0 : r.end === "elapsed" && r.ended === r.began + limit
}
