import { ArrowRight, Award, Download, Upload } from "lucide-react"
import { useRef, useState } from "react"
import {
  bank,
  correct,
  domainNames,
  dueIds,
  type Profile,
  stat,
  tasks,
  validProfile,
  weakest,
} from "@/lib/school"
import { MinuteStats } from "@/minute/school"
import { caseKey, missions } from "@/studio/catalog"
import { TowerStats } from "@/tower/dispatch"
import { StudyWeek } from "@/tower/planner"
export function Logbook({ p, restore }: { p: Profile; restore: (v: Profile) => void }) {
  const file = useRef<HTMLInputElement>(null),
    [note, setNote] = useState("")
  const covered = Object.keys(p.cards).length,
    due = dueIds(p),
    weak = weakest(p),
    s = stat(p, "")

  const nextDue = Math.min(...Object.values(p.cards).map((c) => c.due))
  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(p)], { type: "application/json" }))
    const a = document.createElement("a")
    a.href = url
    a.download = "architect-flight-log.json"
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  async function upload(f?: File) {
    if (!f) return
    try {
      const v = JSON.parse(await f.text())
      if (!validProfile(v)) throw Error()
      if (!window.confirm("Replace this browser’s flight log with the imported backup?")) return
      restore(v)
      setNote("Flight log restored.")
    } catch {
      setNote("This file is not a compatible flight log. Your current progress is still available.")
    } finally {
      if (file.current) file.current.value = ""
    }
  }
  return (
    <>
      <header className="page-intro">
        <p className="kicker">Study record</p>
        <h1>Personal logbook</h1>
        <p>Your results, review schedule, and the next task worth your time.</p>
      </header>
      <div className="metrics">
        <div>
          <small>Scenarios attempted</small>
          <strong>
            {covered}
            <em> / {bank.length}</em>
          </strong>
        </div>
        <div>
          <small>Practice accuracy</small>
          <strong>{s.tries ? `${Math.round((100 * s.wins) / s.tries)}%` : "—"}</strong>
        </div>
        <div>
          <small>Briefings read</small>
          <strong>
            {p.read.length}
            <em> / {tasks.reduce((n, t) => n + t.lessons.length, 0)}</em>
          </strong>
        </div>
      </div>
      <div className="practice-grid">
        <article className="paper">
          <p className="kicker">Next study stop</p>
          <h2>{covered ? weak.title : "Establish a baseline"}</h2>
          <p>
            {covered
              ? "Prioritized using exam weight, practice volume, and past accuracy."
              : "The ten-question diagnostic samples each domain so you can choose where to spend time."}
          </p>
          <a href={covered ? `#task/${weak.id}` : "#practice"}>
            Open {covered ? "briefing" : "practice hangar"} <ArrowRight size={15} />
          </a>
        </article>
        <article className="paper">
          <p className="kicker">Retrieval schedule</p>
          <h2>{due.length} due for review</h2>
          <p>
            {due.length
              ? "Recall these decisions before opening the explanation."
              : Number.isFinite(nextDue)
                ? `Next review opens ${new Date(nextDue).toLocaleString()}.`
                : "Your first checked decision starts the schedule."}
          </p>
          <a href="#practice">
            Review flights <ArrowRight size={15} />
          </a>
        </article>
      </div>
      <section className="paper">
        <h2>Domain performance</h2>
        {domainNames.map((d, i) => {
          const st = stat(p, String(i + 1))
          return (
            <a className="course-row" key={d} href={`#manual/${i + 1}`}>
              <span className="task-code">0{i + 1}</span>
              <div>
                <b>{d}</b>
                <small>
                  {st.seen} unique decisions · {st.tries} attempts
                </small>
              </div>
              <strong className="tail">
                {st.tries ? `${Math.round((100 * st.wins) / st.tries)}%` : "—"}
              </strong>
            </a>
          )
        })}
      </section>
      {p.minutes && (
        <section className="paper">
          <h2>One-minute flights</h2>
          <MinuteStats s={p.minutes} />
          <a className="quiet" href="#minute">
            Continue lesson path
          </a>
        </section>
      )}
      {p.studyDays && <StudyWeek days={p.studyDays} />}
      {p.tower && <TowerStats log={p.tower} />}
      {p.studio && Object.keys(p.studio).length > 0 && (
        <section className="paper">
          <p className="kicker">Simulation record</p>
          <h2>Flight tests</h2>
          {missions.flatMap((m) =>
            m.contracts.map((c, v) => {
              const attempts = p.studio?.[caseKey(m.id, v)]
              if (!attempts?.length) return null
              const passed = attempts.some((x) =>
                m.simulate(x.config, v).checks.every((k) => k.pass)
              )
              return (
                <a className="course-row" key={caseKey(m.id, v)} href={`#studio/${m.id}/${v}`}>
                  <div>
                    <strong>{c.title}</strong>
                    <small>
                      {m.title} · {attempts.length} saved designs
                    </small>
                  </div>
                  <strong className="tail">{passed ? "Contract met" : "In progress"}</strong>
                </a>
              )
            })
          )}
        </section>
      )}
      <div className="section-line">
        <h2>Completed flights</h2>
        <span className="tag">
          <Award size={14} />
          {p.history.length} logged
        </span>
      </div>
      {p.history.length ? (
        <div className="paper">
          {p.history.map((x, i) => (
            <a key={x.started} className="course-row" href={`#debrief/${i}`}>
              <div>
                <b>{x.mode}</b>
                <small>{new Date(x.finished).toLocaleString()}</small>
              </div>
              <strong className="tail">
                {x.ids.filter((id) => correct(x, id)).length} / {x.ids.length}
              </strong>
              <ArrowRight size={16} />
            </a>
          ))}
        </div>
      ) : (
        <p>Your first completed session will appear here.</p>
      )}
      <section className="paper">
        <p className="kicker">Flight log backup</p>
        <h2>Take your progress with you</h2>
        <p>
          Progress is stored in this browser. Download a backup to move it to another device or
          browser profile.
        </p>
        <div className="actions">
          <button type="button" className="quiet" onClick={download}>
            <Download size={16} /> Export log
          </button>
          <button type="button" className="quiet" onClick={() => file.current?.click()}>
            <Upload size={16} /> Import log
          </button>
          <input
            type="file"
            accept=".json,application/json"
            hidden
            ref={file}
            onChange={(e) => void upload(e.target.files?.[0])}
          />
        </div>
        <p role="status">{note}</p>
      </section>
    </>
  )
}
