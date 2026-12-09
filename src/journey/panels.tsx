import { BookOpen, Milestone, RadioTower, Ticket } from "lucide-react"
import { useState } from "react"
import { anchorTitle, flightIndex, units } from "../course/catalog"
import {
  correctPick,
  exercise,
  flightFor,
  type Minutes,
  type Receipt,
  type Run,
} from "../minute/model"
import { campaign, campaignById, contracts, type Experiment, simulate } from "./campaign"
import { examStages } from "./exam"
import { RouteTrace } from "./route"
import { workFlights } from "./workshops"

type StudyProps = { s: Minutes; update: (fn: (s: Minutes) => Minutes) => void }
export function StoryMap({ s, active }: { s: Minutes; active?: string }) {
  const built = campaign.filter((c) => s.cards["marquee/" + c.id]?.best === 2)
  const parts = new Map(built.map((c) => [c.component, c.design]))
  const contents = (
    <>
      {parts.size > 0 ? (
        <dl className="architecture-list">
          {[...parts].map(([k, v]) => (
            <div key={k}>
              <dt>{k}</dt>
              <dd>{v}</dd>
            </div>
          ))}
        </dl>
      ) : (
        <p>Your first decision establishes how the box office issues tickets.</p>
      )}
      <ol className="show-history">
        {campaign
          .filter((c) => built.includes(c) || "marquee/" + c.id === active)
          .map((c) => (
            <li key={c.id}>
              {c.event} · {c.title}
            </li>
          ))}
      </ol>
      <details className="journey-fold">
        <summary>
          Ticketing labs · {workFlights.filter((f) => s.cards[f.id]?.best === 2).length}/
          {workFlights.length} mastered
        </summary>
        <ol className="show-history">
          {workFlights.map((f) => (
            <li key={f.id}>
              Flight {flightIndex.get(f.id)! + 1} · {f.title}
              {s.cards[f.id]?.best === 2 ? " · Mastered" : ""}
            </li>
          ))}
        </ol>
      </details>
    </>
  )
  return (
    <details className={active ? "journey-fold" : "paper course-backup"}>
      <summary>
        <Ticket size={17} /> Marquee’s architecture · {built.length}/{campaign.length} milestones
      </summary>
      {contents}
    </details>
  )
}
export function SequenceLabel({ r, s }: { r: Run; s: Minutes }) {
  const f = flightFor(r),
    story = campaignById.get(r.lesson)
  if (story)
    return (
      <div className="journey-strip">
        <Ticket size={18} />
        <span>Marquee Tickets · {story.event}</span>
        <StoryMap s={s} active={r.lesson} />
      </div>
    )
  if (f.dossier) {
    const d = f.dossier
    const prior = Object.values(s.receipts ?? {})
      .filter(
        (v) =>
          v.lesson.startsWith("dossier/" + d.id + "/") && v.lesson !== r.lesson && v.at < r.began
      )
      .sort((a, b) => b.at - a.at)[0]
    return (
      <div className="journey-strip">
        <BookOpen size={18} />
        <span>
          {d.title} · {d.stage + 1}/3 · {examStages[d.stage]}
        </span>
        {prior && <small>Previous encounter on {new Date(prior.at).toLocaleDateString()}.</small>}
      </div>
    )
  }
  if (r.variant)
    return (
      <div className="journey-strip">
        <Milestone size={18} />
        <span>Return to an earlier decision · {anchorTitle(f.anchor)}</span>
      </div>
    )
  return null
}
export function ExperimentTrace({
  kind,
  revised,
  compare = false,
}: {
  kind: Experiment
  revised: boolean
  compare?: boolean
}) {
  const [design, setDesign] = useState(revised),
    [volume, setVolume] = useState(6),
    [changed, setChanged] = useState(true)
  const { beats, meets } = simulate(kind, design, volume, changed)
  return (
    <section className="trace-panel" aria-label="Marquee simulation">
      <strong>{design ? "Revised design" : "Original design"} · simulated drill</strong>
      {compare && (
        <div className="actions">
          <button type="button" className="quiet" onClick={() => setDesign((v) => !v)}>
            Run {design ? "original" : "revised"} design
          </button>
          <label>
            Requirement{" "}
            <select
              aria-label="Requirement"
              value={changed ? "new" : "old"}
              onChange={(e) => setChanged(e.target.value === "new")}
            >
              <option value="old">Before the change</option>
              <option value="new">After the change</option>
            </select>
          </label>
          {kind !== "recovery" && (
            <label>
              Requests{" "}
              <select value={volume} onChange={(e) => setVolume(Number(e.target.value))}>
                {[3, 6, 12].map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
            </label>
          )}
        </div>
      )}
      <p>
        {contracts[kind][Number(changed)]} ·{" "}
        <strong>{meets ? "Requirement met" : "Requirement missed"}</strong>
      </p>
      <RouteTrace
        changed={changed}
        key={"route-" + String(changed) + String(design) + volume}
        kind={kind}
        revised={design}
      />
      <ol className="trace-beats" aria-live="polite" key={String(design) + volume}>
        {beats.map((b, i) => (
          <li key={b.place} style={{ animationDelay: i * 90 + "ms" }}>
            <span>{b.place}</span>
            <strong>{b.result}</strong>
          </li>
        ))}
      </ol>
    </section>
  )
}
export function MemoryPanel({ s, update }: StudyProps) {
  const notes = Object.entries(s.memory ?? {})
    .filter(([, m]) => m.at > (s.forgotten ?? 0))
    .sort((a, b) => b[1].at - a[1].at)
  return (
    <details className="paper course-backup">
      <summary>
        <RadioTower size={17} /> Instructor memory · {notes.length} topics
      </summary>
      <p>
        The instructor keeps your latest missed decision, written reasoning and tutor question per
        topic. It uses these notes for follow-up questions and for examples on the path.
      </p>
      {notes.map(([anchor, m]) => (
        <details key={anchor} className="journey-fold">
          <summary>{anchorTitle(anchor)}</summary>
          <p>{m.question}</p>
          <p>Your answer · {m.choice}</p>
          {m.thought && <p>Your reasoning · {m.thought}</p>}
          {m.asked && <p>Your tutor question · {m.asked}</p>}
          <p>{m.why}</p>
        </details>
      ))}
      {notes.length > 0 && (
        <button
          className="quiet"
          type="button"
          onClick={() =>
            update((v) => ({
              ...v,
              memory: {},
              forgotten: Date.now(),
              run: v.run ? { ...v.run, thought: "" } : undefined,
            }))
          }
        >
          Clear instructor memory
        </button>
      )}
    </details>
  )
}
function EvidenceItem({ entry }: { entry: Receipt }) {
  const f = flightFor(entry)
  return (
    <details className="journey-fold" id={"evidence-" + entry.key}>
      <summary>
        {f.title} · {new Date(entry.at).toLocaleDateString()}
      </summary>
      <p>
        {entry.fresh ? "First encounter" : "Previously encountered"} ·{" "}
        {entry.helped.some(Boolean) ? "Help requested" : "No help requested"}
      </p>
      {entry.answers.map((a, i) => {
        const e = exercise(entry, i)
        return (
          <section key={e.prompt}>
            <strong>{e.prompt}</strong>
            <p>
              {correctPick(e, a) ? "Correct" : "Review"} · You chose{" "}
              {a.map((k) => e.tiles[k]).join(" → ")}.
            </p>
            <p>{e.why}</p>
          </section>
        )
      })}
      <a href={f.source} target="_blank" rel="noreferrer">
        AWS reference ↗
      </a>
    </details>
  )
}
const score = (r: Receipt) => r.answers.filter((a, i) => correctPick(exercise(r, i), a)).length
export function Readiness({ s }: { s: Minutes }) {
  const [filter, setFilter] = useState(""),
    [limit, setLimit] = useState(8)
  const rows = Object.values(s.receipts ?? {}).sort((a, b) => b.at - a.at)
  const domains = [...new Set(units.map((u) => u.id.split(".")[0]))]
  const firstByCase = new Map<string, Receipt>()
  for (const r of [...rows].sort((x, y) => x.began - y.began || x.key.localeCompare(y.key))) {
    const f = flightFor(r)
    if (
      (!s.exposures?.[f.id] || s.exposures[f.id].key === r.key) &&
      (f.dossier?.stage === 2 || r.variant?.startsWith("example/")) &&
      !firstByCase.has(f.id)
    )
      firstByCase.set(f.id, r)
  }
  const cold = [...firstByCase.values()]
    .filter((r) => r.fresh && r.answers.length === 2 && !r.helped.some(Boolean))
    .sort((a, b) => b.at - a.at)
  const misses = rows.filter((r) => score(r) < r.answers.length)
  const shown =
    filter === "cold"
      ? cold
      : filter === "assist"
        ? rows.filter((r) => r.helped.some(Boolean))
        : filter === "review"
          ? misses
          : filter
            ? rows.filter((r) => flightFor(r).anchor.startsWith(filter + "."))
            : rows
  const choose = (f: string) => {
    setFilter(f)
    setLimit(8)
  }
  return (
    <details className="paper course-backup">
      <summary>Readiness and answer history</summary>
      <p>
        Fresh cases count here on your first encounter when you complete both decisions without
        requesting help. Older progress still counts toward the course.
      </p>
      <div className="evidence-metrics">
        <button type="button" className="quiet" onClick={() => choose("cold")}>
          {cold.filter((r) => score(r) === 2).length} / {cold.length} fresh cases solved
          independently
        </button>
        <button type="button" className="quiet" onClick={() => choose("assist")}>
          {rows.filter((r) => r.helped.some(Boolean)).length} attempts with help requested
        </button>
      </div>
      {misses.length > 0 && (
        <button type="button" className="quiet" onClick={() => choose("review")}>
          Most recent missed decision · {anchorTitle(flightFor(misses[0]).anchor)}
        </button>
      )}
      <label>
        Show evidence{" "}
        <select value={filter} onChange={(e) => choose(e.target.value)}>
          <option value="">All attempts</option>
          <option value="cold">Fresh independent cases</option>
          <option value="assist">Help requested</option>
          <option value="review">Missed decisions</option>
          {domains.map((d) => (
            <option key={d} value={d}>
              Domain {d}
            </option>
          ))}
        </select>
      </label>
      {shown.length === 0 && <p>Answer a matching lesson to see its evidence here.</p>}
      {shown.slice(0, limit).map((r) => (
        <EvidenceItem key={r.key} entry={r} />
      ))}
      {shown.length > limit && (
        <button type="button" className="quiet" onClick={() => setLimit((v) => v + 20)}>
          Show earlier attempts
        </button>
      )}
    </details>
  )
}
