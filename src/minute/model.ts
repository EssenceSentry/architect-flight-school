import { course, examples, flightById, flightIndex, variantById } from "../course/catalog"
import { foundationByName } from "../course/service-foundations"
import { isReading } from "../course/types"
import {
  type Cutover,
  cutoverSlugs,
  cutoverStage,
  followUp,
  initialCutover,
  moveCutover,
  routeNodes,
  workshopId,
} from "../journey/workshops"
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
const legacyDeadlineMs = 60_000
const day = 86_400_000
type Pick = { kind: "pick"; prompt: string; tiles: string[]; why: string }
export type Exercise = Pick | Activity
export type RadioLine = { at?: number; id: string; role: "user" | "assistant"; content: string }
export type Memo = {
  asked?: string
  at: number
  lesson: string
  step: number
  choice: string
  thought: string
  question: string
  why: string
}
export type Receipt = {
  exerciseVersion?: 2
  cutover?: Cutover
  key: string
  lesson: string
  variant?: string
  seed: number
  alternative: boolean
  began: number
  at: number
  answers: number[][]
  helped: boolean[]
  fresh: boolean
}
export type Bench = { cursor?: number; hidden?: boolean; tiles?: number[]; voice?: string }
export type Run = {
  exerciseVersion?: 2
  demonstrating?: boolean
  practice?: boolean
  bench?: Bench
  cutover?: Cutover
  modified?: number
  variant?: string
  lines?: RadioLine[]
  helped?: boolean[]
  fresh?: boolean
  forecast?: { choice: number; guess: number }
  thought?: string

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
  introduced?: Record<string, number>
  studied?: Record<string, number>
  demonstrations?: Record<string, { key: string; variant?: string; seed: number; at: number }>
  exposures?: Record<string, { key: string; at: number }>
  goalAt?: number
  receipts?: Record<string, Receipt>
  memory?: Record<string, Memo>
  forgotten?: number
  dailyGoal: 1 | 3 | 5
  cards: Record<string, Card>
  days: Record<string, Record<string, number>>
  run?: Run
}
export const blankMinutes = (): Minutes => ({ dailyGoal: 3, cards: {}, days: {} })
type PickRun = {
  exerciseVersion?: 2
  lesson: string
  variant?: string
  alternative: boolean
  answers: number[][]
}
export const flightFor = (r: { lesson: string; variant?: string }) =>
  (r.variant && variantById(r.variant)) || biteById.get(r.lesson)!
export function exercise(r: PickRun, step: number): Exercise {
  const b = flightFor(r)
  if (step === 1 && r.alternative && activities[b.id]) {
    const activity = activities[b.id]
    if (b.id === "1.1/0" && activity.kind === "match" && !r.exerciseVersion)
      return { ...activity, tiles: [activity.tiles[0], activity.tiles[1], "ECR"] }
    return activity
  }
  if (step === 1 && b.lab) {
    const o = b.lab.observe(r.answers[0]?.[0] ?? 0)
    return { kind: "pick", prompt: o.question, tiles: [o.answer, o.foil], why: o.why }
  }
  if (step === 0 && b.id === workshopId("memory"))
    return { kind: "sequence", prompt: b.checks[0].prompt, tiles: routeNodes, why: b.checks[0].why }
  const c = (step === 1 && followUp(b.id, r.answers[0]?.[0])) || b.checks[step]
  return {
    kind: "pick",
    prompt: c.prompt,
    tiles: [c.answer, c.foil, ...(c.other ? [c.other] : []), ...(c.extras ?? [])],
    why: c.why,
  }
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
    a.length === (e.kind === "pick" ? 1 : e.kind === "match" ? 2 : e.tiles.length) &&
    a.every((v, i) => v === i)
  )
}
function validPick(e: Exercise, a: unknown): a is number[] {
  return (
    Array.isArray(a) &&
    a.length === (e.kind === "pick" ? 1 : e.kind === "match" ? 2 : e.tiles.length) &&
    a.every((v) => Number.isInteger(v) && v >= 0 && v < e.tiles.length) &&
    (e.kind !== "sequence" || new Set(a).size === a.length)
  )
}
function chooseExample(s: Minutes, id: string, now: number) {
  const index = flightIndex.get(id)!
  const previous = course.slice(0, index)
  const visited = new Set(Object.values(s.receipts ?? {}).map((r) => r.variant ?? r.lesson))
  const notes = Object.entries(s.memory ?? {})
    .filter(([, m]) => m.at > (s.forgotten ?? 0))
    .sort((a, b) => b[1].at - a[1].at)
  const reviews = Object.values(s.receipts ?? {}).filter((r) => r.variant)
  for (const [anchor, note] of notes) {
    if (reviews.some((r) => r.at >= note.at && flightFor(r).anchor === anchor)) continue
    const example = examples.get("example/" + anchor)
    if (example && !visited.has(example.id)) return example.id
    const related = previous.filter(
      (f) =>
        f.anchor === anchor &&
        f.id !== note.lesson &&
        ["Case", "Field lesson", "Concept", "Tradeoff"].includes(f.category)
    )
    const candidate =
      related.find((f) => !visited.has(f.id)) ??
      related.find((f) => f.category === "Case") ??
      related[0]
    if (candidate) return candidate.id
  }
  const eligible = [...examples.values()].filter((f) => previous.some((p) => p.anchor === f.anchor))
  const reviewLast = (key: string) =>
    Math.max(0, ...reviews.filter((r) => r.variant === key).map((r) => r.at))
  return eligible.sort(
    (a, b) =>
      Number(visited.has(a.id)) - Number(visited.has(b.id)) ||
      Number((s.cards[b.anchor]?.due ?? Infinity) <= now) -
        Number((s.cards[a.anchor]?.due ?? Infinity) <= now) ||
      reviewLast(a.id) - reviewLast(b.id) ||
      (flightIndex.get(b.anchor) ?? 0) - (flightIndex.get(a.anchor) ?? 0)
  )[0]?.id
}
export function startMinute(
  s: Minutes,
  id: string,
  now = Date.now(),
  key = crypto.randomUUID(),
  seed = crypto.getRandomValues(new Uint32Array(1))[0],
  reviewedVariant?: string
): Minutes {
  if (!biteById.has(id)) return s
  const retry =
    s.run?.lesson === id &&
    s.run.end === "complete" &&
    s.run.answers.some((a, i) => !correctPick(exercise(s.run!, i), a))
  const variant = id.startsWith("review/")
    ? (reviewedVariant ?? (retry ? s.run?.variant : undefined) ?? chooseExample(s, id, now))
    : undefined
  const stage = cutoverStage(id)
  let cutover: Cutover | undefined
  if (stage >= 0) {
    const prior = Object.values(s.receipts ?? {})
      .filter(
        (x) =>
          stage > 0 &&
          x.lesson === workshopId(cutoverSlugs[stage - 1]) &&
          x.cutover &&
          x.answers.length === 2 &&
          x.answers.every((a) => a[0] === 0)
      )
      .sort((a, b) => b.at - a.at)[0]
    cutover = prior?.cutover ? moveCutover(prior.cutover, stage - 1, 0) : initialCutover(seed)
    // A progress-only backup may lack its earlier transaction snapshot.
    if (!prior) for (let i = 0; i < stage; i++) cutover = moveCutover(cutover, i, 0)
  }
  const actual = variant ?? id
  const fresh =
    !s.exposures?.[actual] &&
    !s.cards[actual] &&
    !Object.values(s.receipts ?? {}).some((r) => (r.variant ?? r.lesson) === actual) &&
    (!s.run || (s.run.variant ?? s.run.lesson) !== actual)
  return {
    ...s,
    exposures: { ...s.exposures, [actual]: s.exposures?.[actual] ?? { key, at: now } },
    run: {
      exerciseVersion: 2,
      key,
      cutover,
      seed,
      lesson: id,
      variant,
      fresh,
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
// Preserve the submitted decisions when opening a log from the countdown edition.
export function resumeLegacy(s: Minutes): Minutes {
  const r = s.run
  return r?.end === "elapsed" ? { ...s, run: { ...r, end: null, ended: 0 } } : s
}
export function advance(s: Minutes, key: string, _now?: number): Minutes {
  const r = s.run
  if (!r || r.key !== key || r.end || r.second || r.answers.length !== 1) return s
  return { ...s, run: { ...r, second: true } }
}
export function respond(s: Minutes, key: string, step: number, a: number[], now: number): Minutes {
  const r = s.run
  if (
    !r ||
    r.key !== key ||
    r.end ||
    r.demonstrating ||
    step !== Number(r.second) ||
    r.answers.length !== step ||
    !validPick(exercise(r, step), a)
  )
    return s
  const answers = [...r.answers, [...a]]
  const at = Math.max(r.began, now),
    f = flightFor(r),
    e = exercise(r, step)
  const receipt: Receipt = {
    exerciseVersion: r.exerciseVersion,
    cutover: r.cutover,
    key: r.key,
    lesson: r.lesson,
    variant: r.variant,
    seed: r.seed,
    alternative: r.alternative,
    began: r.began,
    at,
    answers,
    helped: r.helped ?? [],
    fresh: r.fresh === true,
  }
  const memory = { ...s.memory }
  if ((!correctPick(e, a) || r.thought?.trim()) && at > (s.forgotten ?? 0)) {
    memory[f.anchor] = {
      at,
      lesson: f.id,
      step,
      choice: a.map((i) => e.tiles[i]).join(" → "),
      thought: r.thought?.trim() ?? "",
      asked: memory[f.anchor]?.asked,
      question: e.prompt,
      why: e.why,
    }
  }
  const logged = { ...s, memory, receipts: { ...s.receipts, [r.key]: receipt } }
  if (!step) return { ...logged, run: { ...r, answers, thought: "" } }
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
    ...logged,
    run: {
      ...r,
      answers,
      thought: "",
      end: "complete",
      ended: Math.max(now, r.began),
      earned: xp - prevXP,
    },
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
  const index = course.findIndex((f) => !s.cards[f.id] && !s.studied?.[f.id])
  return index < 0 ? course.length : index
}
export function finishReading(s: Minutes, key: string, now: number): Minutes {
  const run = s.run
  if (
    !run ||
    run.key !== key ||
    run.end ||
    run.practice ||
    run.answers.length ||
    !isReading(biteById.get(run.lesson)!)
  )
    return s
  return markStudied(s, run, now)
}
export function showDemonstration(s: Minutes, key: string, now: number): Minutes {
  const run = s.run
  if (
    !run ||
    run.key !== key ||
    run.end ||
    run.answers.length ||
    run.demonstrating ||
    isReading(biteById.get(run.lesson)!)
  )
    return s
  const actual = run.variant ?? run.lesson
  return {
    ...markStudied(s, run, now),
    exposures: { ...s.exposures, [actual]: s.exposures?.[actual] ?? { key, at: now } },
    demonstrations: {
      ...s.demonstrations,
      [run.lesson]: { key, at: now, seed: run.seed, variant: run.variant },
    },
    run: { ...run, demonstrating: true, practice: false, fresh: false, helped: [true, true] },
  }
}
function markStudied(s: Minutes, run: Run, now: number): Minutes {
  const date = dayCode(new Date(now)),
    today = s.days[date] ?? {}
  return {
    ...s,
    studied: { ...s.studied, [run.lesson]: now },
    days: { ...s.days, [date]: { ...today, [run.lesson]: today[run.lesson] ?? 0 } },
  }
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
    v.introduced !== undefined &&
    (!obj(v.introduced) ||
      !Object.entries(v.introduced).every(
        ([name, at]) => foundationByName.has(name) && nat(at) && at > 0
      ))
  )
    return false
  if (
    v.studied !== undefined &&
    (!obj(v.studied) ||
      !Object.entries(v.studied).every(([id, at]) => biteById.has(id) && nat(at) && at > 0))
  )
    return false
  if (
    v.demonstrations !== undefined &&
    (!obj(v.demonstrations) ||
      !Object.entries(v.demonstrations).every(([id, d]) => {
        const f = biteById.get(id)
        return (
          f &&
          !isReading(f) &&
          obj(d) &&
          typeof d.key === "string" &&
          d.key.length > 0 &&
          d.key.length <= 80 &&
          (d.variant === undefined ||
            (typeof d.variant === "string" && !!variantById(d.variant))) &&
          nat(d.seed) &&
          d.seed <= 4294967295 &&
          nat(d.at) &&
          d.at > 0
        )
      }))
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
          ([k, x]) => biteById.has(k) && typeof x === "number" && [0, 2, 7, 15].includes(x)
        )
    )
  )
    return false
  const text = (x: unknown, n: number) => typeof x === "string" && x.length <= n
  const optionalVariant = (id: unknown) =>
    id === undefined || (typeof id === "string" && !!variantById(id))
  const assisted = (a: unknown) =>
    a === undefined || (Array.isArray(a) && a.length <= 2 && a.every((h) => typeof h === "boolean"))
  const validCutover = (x: unknown, lesson: unknown) => {
    if (typeof lesson !== "string" || cutoverStage(lesson) < 0) return x === undefined
    if (!obj(x)) return false
    return (
      nat(x.source) &&
      x.source >= 410 &&
      x.source <= 428 &&
      nat(x.target) &&
      x.target >= 406 &&
      x.target <= 428 &&
      typeof x.verified === "boolean" &&
      ["source", "paused", "target"].includes(String(x.writer))
    )
  }
  if (
    v.exposures !== undefined &&
    (!obj(v.exposures) ||
      !Object.entries(v.exposures).every(
        ([id, x]) => !!variantById(id) && obj(x) && nat(x.at) && text(x.key, 80)
      ))
  )
    return false
  if (v.goalAt !== undefined && !nat(v.goalAt)) return false
  if (v.forgotten !== undefined && !nat(v.forgotten)) return false
  if (
    v.memory !== undefined &&
    (!obj(v.memory) ||
      !Object.entries(v.memory).every(
        ([a, m]) =>
          biteById.has(a) &&
          obj(m) &&
          nat(m.at) &&
          typeof m.lesson === "string" &&
          !!variantById(m.lesson) &&
          (m.step === 0 || m.step === 1) &&
          (m.asked === undefined || text(m.asked, 1500)) &&
          [m.question, m.choice, m.why, m.thought].every((x) => text(x, 1600))
      ))
  )
    return false
  if (
    v.receipts !== undefined &&
    (!obj(v.receipts) ||
      !Object.entries(v.receipts).every(([k, x]) => {
        if (
          !obj(x) ||
          (x.exerciseVersion !== undefined && x.exerciseVersion !== 2) ||
          !validCutover(x.cutover, x.lesson) ||
          x.key !== k ||
          !text(k, 80) ||
          typeof x.lesson !== "string" ||
          !biteById.has(x.lesson) ||
          !optionalVariant(x.variant) ||
          !nat(x.seed) ||
          !nat(x.at) ||
          !nat(x.began) ||
          typeof x.alternative !== "boolean" ||
          typeof x.fresh !== "boolean" ||
          !Array.isArray(x.helped) ||
          !assisted(x.helped) ||
          !Array.isArray(x.answers) ||
          x.answers.length < 1 ||
          x.answers.length > 2
        )
          return false
        const receipt = x as Receipt
        return receipt.answers.every((a, i) => validPick(exercise(receipt, i), a))
      }))
  )
    return false
  if (v.run === undefined) return true
  const r = v.run as Run
  if (
    !obj(r) ||
    (r.exerciseVersion !== undefined && r.exerciseVersion !== 2) ||
    !validCutover(r.cutover, r.lesson) ||
    (r.demonstrating !== undefined && typeof r.demonstrating !== "boolean") ||
    (r.practice !== undefined && typeof r.practice !== "boolean") ||
    (r.bench !== undefined &&
      (!obj(r.bench) ||
        typeof r.lesson !== "string" ||
        !r.lesson.startsWith("backstage/") ||
        (r.bench.cursor !== undefined && (!nat(r.bench.cursor) || r.bench.cursor > 60)) ||
        (r.bench.hidden !== undefined && typeof r.bench.hidden !== "boolean") ||
        (r.bench.voice !== undefined && !text(r.bench.voice, 3000)) ||
        (r.bench.tiles !== undefined &&
          (!Array.isArray(r.bench.tiles) ||
            r.bench.tiles.length > 4 ||
            new Set(r.bench.tiles).size !== r.bench.tiles.length ||
            !r.bench.tiles.every((k) => nat(k) && k < 4))))) ||
    (r.modified !== undefined && !nat(r.modified)) ||
    !optionalVariant(r.variant) ||
    !assisted(r.helped) ||
    (r.fresh !== undefined && typeof r.fresh !== "boolean") ||
    (r.thought !== undefined && !text(r.thought, 600)) ||
    (r.forecast !== undefined &&
      (!obj(r.forecast) ||
        ![0, 1].includes(r.forecast.choice) ||
        ![0, 1].includes(r.forecast.guess))) ||
    (r.lines !== undefined &&
      (!Array.isArray(r.lines) ||
        r.lines.length > 16 ||
        !r.lines.every(
          (l) =>
            obj(l) &&
            text(l.id, 90) &&
            (l.at === undefined || nat(l.at)) &&
            ["user", "assistant"].includes(l.role) &&
            text(l.content, 3000)
        ))) ||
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
  if (
    r.demonstrating &&
    (r.practice || r.end || r.answers.length || isReading(biteById.get(r.lesson)!))
  )
    return false
  if (r.second && r.answers.length < 1) return false
  if (r.end === "complete") return r.second && r.answers.length === 2 && r.ended >= r.began
  if (r.answers.length > 1 || r.earned) return false
  return r.end === null
    ? r.ended === 0
    : r.end === "elapsed" && r.ended === r.began + legacyDeadlineMs
}
