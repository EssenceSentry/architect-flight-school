import { ArrowRight, CalendarDays, Clock3 } from "lucide-react"
import { useState } from "react"
import { byId, type Mode, type Profile, stat, tasks, weights } from "@/lib/school"
import { credited, type StudyDays } from "./activity"
import { dispatches } from "./cases"
import { addDays, dayCode, dayIndex, type Preferences } from "./dates"
import { networks, solved } from "./networks"

type Block = {
  id: string
  title: string
  kind: string
  minutes: number
  task?: string
  link?: string
  mode?: Mode
  reason: string
}
export function timetable(p: Profile, pref: Preferences, today: string) {
  const count = Math.max(0, Math.min(365, dayIndex(pref.exam) - dayIndex(today)))
  const loggedToday = credited(p.studyDays?.[today])
  const days = Array.from({ length: count }, (_, i) => ({
    date: addDays(today, i),
    blocks: [] as Block[],
    used: 0,
    budget: Math.max(0, pref.minutes - (i === 0 ? loggedToday : 0)),
  }))
  const queues = tasks.map((t) => {
    const stats = stat(p, t.id),
      attempts =
        p.tower?.history.filter((h) => dispatches.find((c) => c.id === h.caseId)?.task === t.id) ??
        []
    const miss =
      attempts[0] &&
      (attempts[0].fault !== attempts[0].report.cause ||
        attempts[0].fault !== attempts[0].report.action)
    const order = t.lessons
      .map((l, i) => {
        const cards = t.questions
          .filter((q) => q.lesson === i)
          .map((q) => p.cards[q.id])
          .filter(Boolean)
        return { l, i, wrong: cards.reduce((sum, c) => sum + c.seen - c.right, 0) }
      })
      .filter(
        ({ i, wrong }) =>
          !p.read.includes(t.id + "/" + i) || (wrong > 0 && !p.recalls?.[t.id + "/" + i]?.streak)
      )
      .sort((a, b) => b.wrong - a.wrong || a.i - b.i)
    const blocks: Block[] = order.map(({ l, i, wrong }) => ({
      id: "read/" + t.id + "/" + i,
      title: l.title,
      kind: wrong ? "Repair" : "Briefing",
      minutes: 6,
      task: t.id,
      link: "#task/" + t.id + "/" + i,
      reason: wrong ? "Revisit a decision you missed." : "Unread field-manual briefing.",
    }))
    const lab: Block[] = []
    for (const d of dispatches.filter((d) => d.task === t.id)) {
      if (
        !attempts.some(
          (s) => s.caseId === d.id && s.fault === s.report.cause && s.fault === s.report.action
        )
      )
        lab.push({
          id: "call/" + d.id,
          title: d.title,
          kind: "Incident",
          task: t.id,
          minutes: 8,
          link: "#dispatch/" + d.id,
          reason: "Apply this task to a hidden fault.",
        })
    }
    for (const n of networks.filter((n) => n.task === t.id)) {
      const b = p.tower?.boards[n.id]
      if (!b?.tested || !solved(n, b.links))
        lab.push({
          id: "wire/" + n.id,
          title: n.title,
          kind: "Topology",
          task: t.id,
          minutes: 12,
          link: "#wiring/" + n.id,
          reason: "Verify a design against failure and isolation tests.",
        })
    }
    blocks.splice(Math.min(1, blocks.length), 0, ...lab)
    if (
      !p.history.some(
        (s) =>
          s.mode === "Task drill" &&
          s.ids.every((id) => byId.get(id)?.task === t.id) &&
          s.ids.every((id) => s.locked.includes(id)) &&
          s.ids.every((id) => (p.cards[id]?.streak ?? 0) > 0)
      )
    )
      blocks.splice(Math.min(3, blocks.length), 0, {
        id: "drill/" + t.id,
        title: t.title,
        kind: "Task drill",
        minutes: 12,
        task: t.id,
        mode: "Task drill",
        reason: "Check architecture decisions under exam-style constraints.",
      })
    const error = (stats.tries - stats.wins + 1) / (stats.tries + 2)
    return {
      task: t.id,
      domain: Number(t.id[0]) - 1,
      priority: 1 + error + (miss ? 0.75 : 0),
      served: 0,
      blocks,
    }
  })
  const mock: Block = {
    id: "mock",
    title: "Full-length exam rehearsal",
    kind: "Mock exam",
    minutes: 180,
    mode: "Mock exam",
    reason: "One uninterrupted 75-question session.",
  }
  const preferredMockDay = Math.max(0, days.length - 2)
  const mockIndex = loggedToday > 0 && preferredMockDay === 0 ? 1 : preferredMockDay
  const mockDone = p.history.some(
    (s) => s.mode === "Mock exam" && s.finished >= Date.now() - 14 * 86400000
  )

  const domainMinutes = [0, 0, 0, 0, 0],
    due = Object.values(p.cards).filter((c) => c.due <= Date.now()).length
  let mockPlaced = false
  for (const [i, day] of days.entries()) {
    if (!mockDone && i === mockIndex && (pref.mock || day.budget === 180)) {
      day.budget = 180
      day.blocks.push(mock)
      day.used = 180
      mockPlaced = true
      continue
    }
    if (i === 0 && due && day.budget >= 12) {
      day.blocks.push({
        id: "review",
        title: "Retrieve due decisions",
        kind: "Spaced review",
        minutes: 12,
        mode: "Spaced review",
        reason: due + " decisions are due today.",
      })
      day.used += 12
    }
    while (true) {
      const candidates = queues.filter(
        (q) => q.blocks.length && q.blocks[0].minutes <= day.budget - day.used
      )
      if (!candidates.length) break
      candidates.sort(
        (a, b) =>
          domainMinutes[a.domain] / weights[a.domain] -
            domainMinutes[b.domain] / weights[b.domain] ||
          a.served / a.priority - b.served / b.priority ||
          b.priority - a.priority ||
          a.task.localeCompare(b.task)
      )
      const q = candidates[0],
        block = q.blocks.shift()!
      day.blocks.push(block)
      day.used += block.minutes
      q.served += block.minutes
      domainMinutes[q.domain] += block.minutes
    }
  }
  const deferred = queues.flatMap((q) => q.blocks)
  return {
    days,
    remaining: deferred.length,
    remainingMinutes: deferred.reduce((a, b) => a + b.minutes, 0),
    mockPlaced,
    mockDone,
    loggedToday,
  }
}
const displayDate = (s: string) =>
  new Date(s + "T12:00:00").toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  })
export function Planner({
  p,
  save,
  start,
}: {
  p: Profile
  save: (v: Preferences) => void
  start: (mode: Mode, task?: string) => void
}) {
  const today = dayCode(new Date()),
    [pref, setPref] = useState<Preferences>(
      p.itinerary ?? { exam: addDays(today, 21), minutes: 35, mock: false }
    ),
    [page, setPage] = useState(0)
  const active = p.itinerary ?? { exam: addDays(today, 21), minutes: 35, mock: false },
    plan = timetable(p, active, today),
    lastPage = Math.max(0, Math.ceil(plan.days.length / 7) - 1),
    index = Math.min(page, lastPage)
  return (
    <>
      <header className="page-intro">
        <p className="kicker">
          <CalendarDays size={16} /> Exam preparation
        </p>
        <h1>Flight plan</h1>
        <p>
          Fit your remaining study work into the days before the exam. As you read, practice and
          solve incidents, the plan recalculates from your logbook.
        </p>
      </header>
      <div className="tower-grid">
        <section className="paper">
          <h2>Study window</h2>
          <form
            className="tower-form"
            onSubmit={(e) => {
              e.preventDefault()
              save(pref)
              setPage(0)
            }}
          >
            <label>
              Exam date
              <input
                name="exam"
                type="date"
                min={addDays(today, 1)}
                max={addDays(today, 365)}
                required
                value={pref.exam}
                onChange={(e) => setPref({ ...pref, exam: e.target.value })}
              />
            </label>
            <label>
              Daily study minutes
              <input
                name="minutes"
                type="number"
                min="15"
                max="180"
                required
                value={pref.minutes || ""}
                onChange={(e) => setPref({ ...pref, minutes: e.target.valueAsNumber })}
              />
            </label>
            <label className="inline-check">
              <input
                type="checkbox"
                checked={pref.mock}
                onChange={(e) => setPref({ ...pref, mock: e.target.checked })}
              />{" "}
              Reserve one extended 180-minute mock day
            </label>
            <button type="submit" className="primary">
              Save flight plan <ArrowRight size={16} />
            </button>
          </form>
        </section>
        <section className="paper">
          <p className="kicker">
            <Clock3 size={16} /> Time forecast
          </p>
          <h2>{p.itinerary ? "Your study capacity" : "Suggested study window"}</h2>
          <p>
            {plan.days.length} study days before {displayDate(active.exam)}.{" "}
            {plan.days.reduce((a, d) => a + d.used, 0)} minutes of estimated work scheduled.
          </p>
          <p>
            {plan.remaining
              ? plan.remaining +
                " activities (" +
                plan.remainingMinutes +
                " min) extend beyond this window."
              : "All remaining briefing, applied lab, and task-drill blocks fit in this window."}
          </p>
          <p>
            {plan.mockDone
              ? "You finished a full mock in the last fourteen days."
              : plan.mockPlaced
                ? "The plan reserves a continuous three-hour rehearsal."
                : "The mock exam needs a separate three-hour block."}
          </p>
          <details>
            <summary>How ordering works</summary>
            <p>
              Time is distributed using the five AWS domain weights. Within each domain, recent
              incident mistakes and question accuracy influence task priority. Unread briefings,
              missed decisions, unfinished labs and drills share the available days. The workload
              estimates are planning assumptions. Free time remains available for AWS hands-on
              practice.
            </p>
          </details>
        </section>
      </div>
      <StudyWeek days={p.studyDays ?? {}} />
      <div className="section-line">
        <h2>Study itinerary</h2>
        {plan.days.length > 7 && (
          <div className="actions">
            <button
              type="button"
              className="quiet"
              disabled={!index}
              onClick={() => setPage(index - 1)}
            >
              Previous week
            </button>
            <button
              type="button"
              className="quiet"
              disabled={index === lastPage}
              onClick={() => setPage(index + 1)}
            >
              Next week
            </button>
          </div>
        )}
      </div>
      {plan.days.length === 0 && (
        <p className="paper">Choose a future exam date to schedule study sessions.</p>
      )}
      {plan.days.slice(index * 7, index * 7 + 7).map((d) => (
        <section className="paper plan-day" key={d.date}>
          <div className="split">
            <h3>{displayDate(d.date)}</h3>
            <strong>
              {d.used} / {d.budget} min
            </strong>
          </div>
          {d.date === today && plan.loggedToday > 0 && (
            <p>
              {plan.loggedToday} estimated minutes already credited today. The remaining budget is
              shown above.
            </p>
          )}
          {!d.blocks.length && (
            <p>{d.budget ? "Open for hands-on practice or rest." : "Daily study budget used."}</p>
          )}
          {d.blocks.map((b) => (
            <div key={b.id} className="plan-row">
              <span>
                <small>
                  {b.kind}
                  {b.task ? " · Task " + b.task : ""} · {b.minutes} min
                </small>
                <strong>{b.title}</strong>
                <small>{b.reason}</small>
              </span>
              {b.link ? (
                <a className="quiet" href={b.link}>
                  Open <ArrowRight size={14} />
                </a>
              ) : (
                <button
                  type="button"
                  className="quiet"
                  onClick={() => b.mode && start(b.mode, b.task)}
                >
                  Start <ArrowRight size={14} />
                </button>
              )}
            </div>
          ))}
        </section>
      ))}
    </>
  )
}

export function StudyWeek({ days }: { days: StudyDays }) {
  const today = dayCode(new Date())
  const week = Array.from({ length: 7 }, (_, i) => {
    const date = addDays(today, i - 6)
    return { date, value: credited(days[date]) }
  })
  const peak = Math.max(1, ...week.map((d) => d.value))
  return (
    <section className="paper">
      <p className="kicker">
        <Clock3 size={15} /> Learning activity
      </p>
      <h2>Last seven days</h2>
      <div className="week-bars">
        {week.map((d) => (
          <div key={d.date}>
            <strong>{d.value}</strong>
            <div className="week-track">
              <span style={{ height: (100 * d.value) / peak + "%" }} />
            </div>
            <small>
              {new Date(d.date + "T12:00:00").toLocaleDateString(undefined, { weekday: "short" })}
            </small>
          </div>
        ))}
      </div>
      <p>
        Estimated minutes credited for completed briefings, recalls, incidents, networks and
        practice sessions. Today’s credits reduce the remaining plan. Tracking starts with this
        edition.
      </p>
    </section>
  )
}
