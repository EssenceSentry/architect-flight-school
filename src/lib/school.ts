import { type Minutes, validMinutes } from "@/minute/model"
import { type FlightRecord, isRecord } from "@/studio/catalog"
import { type StudyDays, validStudyDays } from "@/tower/activity"
import { type Preferences, validPreferences } from "@/tower/dates"
import { isTowerLog, type TowerLog } from "@/tower/record"
export type Lesson = {
  recall: string
  title: string
  body: string
  skills: string[]
  source: string
}
export type Question = {
  lesson: number
  id: string
  title: string
  prompt: string
  options: string[]
  correct: number[]
  reasons: string[]
  source: string
}
export type Task = { id: string; title: string; lessons: Lesson[]; questions: Question[] }
const files = import.meta.glob<Task[]>("../content/domain*.json", {
  eager: true,
  import: "default",
})
export const tasks = Object.values(files)
  .flat()
  .sort((a, b) => a.id.localeCompare(b.id, undefined, { numeric: true }))
const lessonKeys = new Set(tasks.flatMap((t) => t.lessons.map((_, i) => `${t.id}/${i}`)))
export const bank = tasks.flatMap((t) =>
  t.questions.map((q) => ({ ...q, task: t.id, domain: Number(t.id[0]) }))
)
export const byId = new Map(bank.map((q) => [q.id, q]))
export function questionFor(id: string) {
  const q = byId.get(id)
  if (!q) throw new Error("Unknown scenario " + id)
  return q
}
export const domainNames = [
  "Cloud architecture",
  "Security & governance",
  "Cost optimization",
  "Resilience & migration",
  "Operations & automation",
]
export const weights = [25, 25, 15, 15, 20]
export const guide =
  "https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/solutions-architect-professional-03.html"
export type Mode = "Diagnostic" | "Daily flight" | "Task drill" | "Spaced review" | "Mock exam"
export type Session = {
  mode: Mode
  ids: string[]
  orders: Record<string, number[]>
  choices: Record<string, number[]>
  locked: string[]
  flags: string[]
  fresh: string[]
  index: number
  started: number
  deadline: number
  finished: number
}
export type RecordCard = { seen: number; right: number; streak: number; due: number; last: number }
export type Profile = {
  version: 1
  minutes?: Minutes
  cards: Record<string, RecordCard>
  tower?: TowerLog
  studyDays?: StudyDays
  itinerary?: Preferences
  studio?: FlightRecord
  incident?: number[]
  recalls?: Record<string, RecordCard>
  read: string[]
  history: Session[]
  active: Session | null
}
export const empty = (): Profile => ({ version: 1, cards: {}, read: [], history: [], active: null })
export const storeKey = "architect-flight-school.v1"
export function shuffle<T>(items: T[]) {
  const result = [...items]
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1))
    ;[result[i], result[j]] = [result[j], result[i]]
  }
  return result
}
export function same(a: number[], b: number[]) {
  return a.length === b.length && b.every((v) => a.includes(v))
}
export function correct(s: Session, id: string) {
  return same(s.choices[id] ?? [], byId.get(id)?.correct ?? [-1])
}
export function stat(p: Profile, task: string) {
  const cards = bank
    .filter((q) => q.task.startsWith(task))
    .map((q) => p.cards[q.id])
    .filter(Boolean)
  return {
    seen: cards.length,
    right: cards.filter((c) => c.streak > 0).length,
    tries: cards.reduce((n, c) => n + c.seen, 0),
    wins: cards.reduce((n, c) => n + c.right, 0),
  }
}
export function dueIds(p: Profile, now = Date.now()) {
  return Object.keys(p.cards)
    .filter((id) => byId.has(id) && p.cards[id].due <= now)
    .sort((a, b) => p.cards[a].due - p.cards[b].due)
}
export function weakest(p: Profile) {
  return [...tasks].sort((a, b) => {
    const priority = (t: Task) => {
      const s = stat(p, t.id)
      return (
        (weights[Number(t.id[0]) - 1] * (1 - (s.wins + 1) / (s.tries + 2))) /
        tasks.filter((v) => v.id[0] === t.id[0]).length
      )
    }
    return priority(b) - priority(a)
  })[0]
}
export function newSession(p: Profile, mode: Mode, task?: string): Session {
  const now = Date.now()
  const random = shuffle(bank)
  const unseenFirst = (a: (typeof bank)[number], b: (typeof bank)[number]) =>
    (p.cards[a.id]?.seen ?? 0) - (p.cards[b.id]?.seen ?? 0)
  const ordered = random.sort(unseenFirst)
  let ids: string[] = []
  if (mode === "Mock exam" || mode === "Diagnostic") {
    const slots = mode === "Mock exam" ? [19, 19, 11, 11, 15] : [2, 2, 2, 2, 2]
    ids = shuffle(
      slots.flatMap((n, i) =>
        ordered
          .filter((q) => q.domain === i + 1)
          .slice(0, n)
          .map((q) => q.id)
      )
    )
  } else if (mode === "Spaced review") {
    ids = dueIds(p).slice(0, 10)
  } else if (mode === "Task drill") {
    ids = ordered
      .filter((q) => q.task === task)
      .slice(0, 6)
      .map((q) => q.id)
  } else {
    const priority = weakest(p)
    ids = [
      ...new Set([
        ...dueIds(p).slice(0, 4),
        ...ordered
          .filter((q) => q.task === priority?.id)
          .slice(0, 3)
          .map((q) => q.id),
        ...ordered.map((q) => q.id),
      ]),
    ].slice(0, 8)
  }
  return {
    mode,
    ids,
    orders: Object.fromEntries(
      ids.map((id) => [id, shuffle(questionFor(id).options.map((_, i) => i))])
    ),
    choices: {},
    locked: [],
    flags: [],
    fresh: ids.filter((id) => !p.cards[id]),
    index: 0,
    started: now,
    deadline: mode === "Mock exam" ? now + 180 * 60000 : 0,
    finished: 0,
  }
}
export function record(cards: Profile["cards"], id: string, ok: boolean, now: number) {
  const old = cards[id]
  const streak = ok ? (old?.streak ?? 0) + 1 : 0
  return {
    seen: (old?.seen ?? 0) + 1,
    right: (old?.right ?? 0) + Number(ok),
    streak,
    last: now,
    due: now + (ok ? [1, 3, 7, 14, 30][Math.min(streak - 1, 4)] * 86400000 : 600000),
  }
}
export function grade(p: Profile): Profile {
  const s = p.active
  if (!s || s.mode === "Mock exam") return p
  const id = s.ids[s.index]
  if (s.locked.includes(id) || !s.choices[id]?.length) return p
  return {
    ...p,
    cards: { ...p.cards, [id]: record(p.cards, id, correct(s, id), Date.now()) },
    active: { ...s, locked: [...s.locked, id] },
  }
}
export function finish(p: Profile): Profile {
  if (!p.active) return p
  const now = Date.now(),
    s = { ...p.active, finished: now },
    cards = { ...p.cards }
  if (s.mode === "Mock exam")
    for (const id of s.ids) cards[id] = record(cards, id, correct(s, id), now)
  return { ...p, cards, active: null, history: [s, ...p.history] }
}
export function validProfile(input: unknown): input is Profile {
  if (!input || typeof input !== "object") return false
  const p = input as Profile
  const obj = (v: unknown) => !!v && typeof v === "object" && !Array.isArray(v)
  const strs = (v: unknown): v is string[] =>
    Array.isArray(v) && v.every((x) => typeof x === "string")
  const nat = (v: unknown): v is number =>
    typeof v === "number" && Number.isSafeInteger(v) && v >= 0
  const validSession = (s: Session) =>
    obj(s) &&
    ["Diagnostic", "Daily flight", "Task drill", "Spaced review", "Mock exam"].includes(s.mode) &&
    strs(s.ids) &&
    s.ids.length > 0 &&
    new Set(s.ids).size === s.ids.length &&
    s.ids.every((id) => byId.has(id)) &&
    nat(s.index) &&
    s.index < s.ids.length &&
    [s.started, s.finished, s.deadline].every(nat) &&
    obj(s.orders) &&
    obj(s.choices) &&
    [s.locked, s.flags, s.fresh].every((a) => strs(a) && a.every((id) => s.ids.includes(id))) &&
    s.ids.every((id) => {
      const n = questionFor(id).options.length
      const valid = (a: unknown): a is number[] =>
        Array.isArray(a) && a.every((v) => nat(v) && v < n) && new Set(a).size === a.length
      return valid(s.orders[id]) && s.orders[id].length === n && valid(s.choices[id] ?? [])
    })
  return (
    p.version === 1 &&
    (p.studyDays === undefined || validStudyDays(p.studyDays)) &&
    (p.minutes === undefined || validMinutes(p.minutes)) &&
    (p.tower === undefined || isTowerLog(p.tower)) &&
    (p.itinerary === undefined || validPreferences(p.itinerary)) &&
    (p.studio === undefined || isRecord(p.studio)) &&
    (p.incident === undefined ||
      (Array.isArray(p.incident) &&
        p.incident.length <= 5 &&
        p.incident.every((v) => nat(v) && v < 3))) &&
    obj(p.cards) &&
    Object.entries(p.cards).every(
      ([id, c]) =>
        byId.has(id) &&
        obj(c) &&
        [c.seen, c.right, c.streak, c.due, c.last].every(nat) &&
        c.right <= c.seen &&
        c.streak <= c.right
    ) &&
    (p.recalls === undefined ||
      (obj(p.recalls) &&
        Object.entries(p.recalls).every(
          ([id, c]) =>
            lessonKeys.has(id) &&
            obj(c) &&
            [c.seen, c.right, c.streak, c.due, c.last].every(nat) &&
            c.right <= c.seen &&
            c.streak <= c.right
        ))) &&
    strs(p.read) &&
    new Set(p.read).size === p.read.length &&
    p.read.every((id) => lessonKeys.has(id)) &&
    Array.isArray(p.history) &&
    p.history.every(validSession) &&
    (p.active === null || validSession(p.active))
  )
}
