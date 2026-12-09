import {
  Activity,
  ArrowRight,
  AudioLines,
  Check,
  Clock3,
  Headphones,
  Network,
  Radio,
  ScanLine,
  SquareStack,
  Waypoints,
} from "lucide-react"
import { askCoach } from "@/lib/coach"
import { type Dispatch, dispatchById, dispatches } from "./cases"
import { networks, solved } from "./networks"
import {
  calibration,
  candidates,
  fileReport,
  mark,
  minutesAvailable,
  minutesUsed,
  openProbe,
  type Shift,
  startShift,
  type TowerLog,
} from "./record"
export type LogProps = { log: TowerLog; update: (fn: (l: TowerLog) => TowerLog) => void }
const percent = (v: number) => Math.round(100 * v) + "%"
export function TowerStats({ log }: { log: TowerLog }) {
  const c = calibration(log.history)
  const boards = networks.filter((n) => {
    const b = log.boards[n.id]
    return b?.tested && solved(n, b.links)
  }).length
  return (
    <section className="paper tower-stats">
      <h2>Command record</h2>
      <div className="tower-numbers">
        <div>
          <strong>{log.history.length}</strong>
          <small>Filed incidents</small>
        </div>
        <div>
          <strong>
            {boards} / {networks.length}
          </strong>
          <small>Networks certified</small>
        </div>
        {c && (
          <>
            <div>
              <strong>{percent(c.accuracy)}</strong>
              <small>Correct diagnoses</small>
            </div>
            <div>
              <strong>{percent(c.confidence)}</strong>
              <small>Mean confidence</small>
            </div>
          </>
        )}
      </div>
      {c && (
        <details>
          <summary>Confidence calibration</summary>
          <p>
            Across {c.n} filed {c.n === 1 ? "diagnosis" : "diagnoses"}, your Brier score is{" "}
            {c.brier.toFixed(3)}. A certain, correct diagnosis scores 0; a certain, incorrect one
            scores 1. This compares your stated confidence with your diagnosis only.
          </p>
        </details>
      )}
      {log.history.length > 0 && (
        <details>
          <summary>Past incident reports</summary>
          {log.history.map((h) => (
            <a key={h.id} className="course-row" href={"#report/" + h.id}>
              <span>{dispatchById.get(h.caseId)?.title}</span>
              <strong>
                {h.fault === h.report.cause ? "Correct diagnosis" : "Review diagnosis"} →
              </strong>
            </a>
          ))}
        </details>
      )}
    </section>
  )
}
export function Tower({ log, update, desk }: LogProps & { desk?: string }) {
  function launch(c: Dispatch) {
    if (log.active?.caseId === c.id && !log.active.filed) {
      location.hash = "investigate"
      return
    }
    if (
      log.active &&
      !log.active.filed &&
      !window.confirm(
        "Replace your unfinished incident? Filed reports stay in your command record."
      )
    )
      return
    const active = startShift(c, log)
    update((v) => ({ ...v, active }))
    location.hash = "investigate"
  }
  return (
    <>
      <header className="tower-head">
        <div className="scope-radar" aria-hidden="true">
          <i />
          <b />
          <span />
        </div>
        <div>
          <p className="kicker">
            <Radio size={16} /> Operations training
          </p>
          <h1>Control tower</h1>
          <p>Take the incident pager or build a network that can survive a fault.</p>
        </div>
      </header>
      <section className="paper">
        <p className="kicker">
          <AudioLines size={16} /> Incident dispatch
        </p>
        <h2>Pick up a call</h2>
        <p>
          Each desk has three possible faults. Spend five simulated minutes on evidence, then commit
          to a diagnosis and a recovery action.
        </p>
        <div className="dispatch-list">
          {dispatches
            .filter((c) => !desk || !dispatchById.has(desk) || c.id === desk)
            .map((c) => (
              <button type="button" className="dispatch-row" key={c.id} onClick={() => launch(c)}>
                <span className="signal-dot" />
                <span>
                  <strong>{c.title}</strong>
                  <small>{c.system}</small>
                </span>
                <span className="dispatch-state">
                  {log.active?.caseId === c.id && !log.active.filed ? "Resume" : "Dispatch"}{" "}
                  <ArrowRight size={16} />
                </span>
              </button>
            ))}
        </div>
      </section>
      <section className="paper">
        <p className="kicker">
          <Network size={16} /> Network engineering
        </p>
        <h2>Wiring bench</h2>
        <p>
          Open a partially wired system. Toggle routes, inject failures, and trace the first path
          that satisfies or violates each requirement.
        </p>
        <div className="network-menu">
          {networks.map((n) => (
            <a href={"#wiring/" + n.id} key={n.id}>
              <Waypoints size={20} />
              <span>
                <strong>{n.title}</strong>
                <small>
                  {n.nodes.length} nodes · {n.tests.length} acceptance tests
                </small>
              </span>
              <ArrowRight size={15} />
            </a>
          ))}
        </div>
      </section>
      <TowerStats log={log} />
    </>
  )
}
function shiftPrompt(c: Dispatch, s: Shift) {
  const evidence = s.probes
    .map((i) => c.probes[i].name + ": " + c.probes[i].readings[s.fault])
    .join("\n")
  askCoach({
    role: s.filed ? "examiner" : "instructor",
    title: c.title,
    task: c.task,
    source: c.aws,
    context:
      "Fictional incident: " +
      c.page +
      "\nOpened observations:\n" +
      evidence +
      (s.filed
        ? "\nLearner diagnosis: " +
          c.faults[s.report.cause].cause +
          ". Chosen action: " +
          c.faults[s.report.action].repair +
          ". Verified cause: " +
          c.faults[s.fault].cause +
          ". Diagnosis confidence " +
          s.report.confidence +
          "%."
        : "\nCoach the investigation with questions. Use only these observations and do not guess the hidden cause."),
    starter: s.filed
      ? "Challenge my reasoning using one observation from my report."
      : "Which competing explanations can I still distinguish?",
  })
}
export function Investigation({ log, update, reportId }: LogProps & { reportId?: string }) {
  const s = reportId ? log.history.find((h) => h.id === reportId) : log.active,
    c = s && dispatchById.get(s.caseId)
  if (!c || !s) return <Tower log={log} update={update} />
  const result = mark(c, s),
    available = minutesAvailable - minutesUsed(c, s),
    possible = candidates(c, s)
  const edit = (fn: (v: Shift) => Shift) =>
    update((l) => (l.active?.id === s.id && !l.active.filed ? { ...l, active: fn(l.active) } : l))
  const ordered = (key: "cause" | "repair") =>
    c.faults.map((v, i) => ({ i, label: v[key] })).sort((a, b) => a.label.localeCompare(b.label))
  return (
    <>
      <a className="subtle" href="#tower">
        ← Control tower
      </a>
      <header className="page-intro">
        <p className="kicker">
          <Radio size={16} /> {s.filed ? "Filed incident" : "Pager active"}
        </p>
        <h1>{c.title}</h1>
        <p>{c.page}</p>
      </header>
      <div className="tower-grid">
        <section className="paper">
          <p className="kicker">
            <ScanLine size={15} /> Telemetry desk
          </p>
          <h2>Request evidence</h2>
          <div className="clock-strip">
            <Clock3 size={17} />
            <strong>{available} of 5 minutes available</strong>
            <span className="clock-blocks" aria-hidden="true">
              {[1, 2, 3, 4, 5].map((x) => (
                <i key={x} className={x <= available ? "on" : ""} />
              ))}
            </span>
          </div>
          <div className="probe-list">
            {c.probes.map((p, i) => {
              const used = s.probes.includes(i)
              return (
                <div className="probe" key={p.name}>
                  <button
                    type="button"
                    disabled={s.filed || used || p.minutes > available}
                    onClick={() => edit((v) => openProbe(c, v, i))}
                  >
                    {used ? <Check size={16} /> : <Activity size={16} />}
                    <strong>{p.name}</strong>
                    <small>{used ? "Received" : p.minutes + " min"}</small>
                  </button>
                  {used && <p className="reading">{p.readings[s.fault]}</p>}
                </div>
              )
            })}
          </div>
        </section>
        <section className="paper">
          <p className="kicker">
            <SquareStack size={15} /> Decision desk
          </p>
          <h2>{s.filed ? "Filed report" : "File an incident report"}</h2>
          <form
            className="tower-form"
            onSubmit={(e) => {
              e.preventDefault()
              update((l) => (l.active ? fileReport(l, l.active) : l))
            }}
          >
            <div className="form-field">
              <label htmlFor="incident-diagnosis">Diagnosis</label>
              <select
                id="incident-diagnosis"
                name="diagnosis"
                required
                value={s.report.cause < 0 ? "" : s.report.cause}
                disabled={s.filed}
                onChange={(e) => {
                  const cause = Number(e.target.value)
                  edit((v) => ({ ...v, report: { ...v.report, cause } }))
                }}
              >
                <option value="" disabled>
                  Choose a cause
                </option>
                {ordered("cause").map((o) => (
                  <option key={o.i} value={o.i}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="incident-repair">Recovery action</label>
              <select
                id="incident-repair"
                name="repair"
                required
                disabled={s.filed}
                value={s.report.action < 0 ? "" : s.report.action}
                onChange={(e) => {
                  const action = Number(e.target.value)
                  edit((v) => ({ ...v, report: { ...v.report, action } }))
                }}
              >
                <option value="" disabled>
                  Choose an intervention
                </option>
                {ordered("repair").map((o) => (
                  <option key={o.i} value={o.i}>
                    {o.label}
                  </option>
                ))}
              </select>
            </div>
            <div className="form-field">
              <label htmlFor="incident-confidence">Confidence in your diagnosis</label>
              <select
                id="incident-confidence"
                name="confidence"
                disabled={s.filed}
                value={s.report.confidence}
                onChange={(e) => {
                  const confidence = Number(e.target.value)
                  edit((v) => ({ ...v, report: { ...v.report, confidence } }))
                }}
              >
                {[40, 55, 70, 85, 95].map((n) => (
                  <option key={n} value={n}>
                    {n}%
                  </option>
                ))}
              </select>
            </div>
            {!s.filed && (
              <>
                <button className="primary" type="submit" disabled={!s.probes.length}>
                  File incident report <ArrowRight size={15} />
                </button>
                {!s.probes.length && <small>Request at least one observation to file.</small>}
              </>
            )}
          </form>
          <button type="button" className="quiet tower-coach" onClick={() => shiftPrompt(c, s)}>
            <Headphones size={16} />
            {s.filed ? "Review report with OpenAI" : "Discuss the evidence"}
          </button>
        </section>
      </div>
      {s.filed && (
        <section className="paper">
          <p className="kicker">Post-incident review</p>
          <h2>
            {result.diagnosis && result.action
              ? "Recovery plan confirmed"
              : "Reconstruct the incident"}
          </h2>
          <div className="tower-verdicts">
            <span>Diagnosis · {result.diagnosis ? "Correct" : "Missed"}</span>
            <span>Intervention · {result.action ? "Correct" : "Missed"}</span>
            <span>Evidence · {result.evidence ? "Decisive" : "Ambiguous"}</span>
          </div>
          <h3>{c.faults[s.fault].cause}</h3>
          <p>{c.faults[s.fault].reason}</p>
          <p>
            <strong>Recovery action.</strong> {c.faults[s.fault].repair}.
          </p>
          <p>
            Your observations were consistent with {possible.length} of the three possible causes.
          </p>
          <details>
            <summary>Compare the fault signatures</summary>
            {c.faults.map((f, i) => (
              <div className="signature" key={f.cause}>
                <h3>{f.cause}</h3>
                {c.probes
                  .filter((p) => new Set(p.readings).size > 1)
                  .map((p) => (
                    <p key={p.name}>
                      <b>{p.name}</b> · {p.readings[i]}
                    </p>
                  ))}
              </div>
            ))}
          </details>
          <div className="actions">
            <a href="#tower" className="primary">
              Return to dispatch
            </a>
            <a className="quiet" href={"#task/" + c.task}>
              Study exam task {c.task}
            </a>
            <a className="quiet" href={c.aws} target="_blank" rel="noreferrer">
              AWS reference ↗
            </a>
          </div>
        </section>
      )}
    </>
  )
}
