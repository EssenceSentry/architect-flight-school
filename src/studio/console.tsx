import type { VizTokens } from "@atelier/theme/viz"
import * as Plot from "@observablehq/plot"
import {
  Activity,
  ArrowLeft,
  ArrowRight,
  AudioLines,
  BookOpen,
  CheckCircle2,
  ChevronRight,
  ChevronsRight,
  CircleDot,
  Database,
  Flag,
  GitCompareArrows,
  Globe2,
  Headphones,
  Layers3,
  Network,
  Pause,
  Play,
  Radar,
  RadioTower,
  Rewind,
  ShieldCheck,
  SlidersHorizontal,
  StepForward,
  TriangleAlert,
  Waves,
} from "lucide-react"
import { useCallback, useEffect, useId, useMemo, useState } from "react"
import { baseOptions, labelWidth, PlotFigure } from "@/blocks/plot-figure"
import { askCoach } from "@/lib/coach"
import { caseKey, type FlightRecord, missions, type Trial } from "./catalog"
import { type Frame, format, type Mission, type Trace } from "./model"

const logos = {
  radio: RadioTower,
  book: BookOpen,
  shield: ShieldCheck,
  globe: Globe2,
  radar: Radar,
  database: Database,
  tower: Activity,
}
function Icon({ m, size = 22 }: { m: Mission; size?: number }) {
  const Glyph = logos[m.icon as keyof typeof logos] ?? Layers3
  return <Glyph size={size} />
}
const chain = [
  [12, 50],
  [35, 50],
  [62, 50],
  [88, 50],
]
const diamond = [
  [12, 50],
  [38, 27],
  [62, 73],
  [88, 50],
]
function RouteDiagram({ m, frame: f, playing }: { m: Mission; frame: Frame; playing: boolean }) {
  const id = useId().replace(/:/g, ""),
    points = m.links.every(([a, b]) => b === a + 1) ? chain : diamond
  return (
    <figure className="topology" aria-label="Architecture traffic diagram">
      <div className="mesh-board">
        <svg viewBox="0 0 1000 260" preserveAspectRatio="none" aria-hidden="true">
          <title>Modeled service connections</title>
          {m.links.map(([a, b], i) => {
            const [x, y] = points[a],
              [u, v] = points[b],
              path = `M ${x * 10} ${y * 2.6} C ${(x * 0.5 + u * 0.5) * 10} ${y * 2.6}, ${(x * 0.5 + u * 0.5) * 10} ${v * 2.6}, ${u * 10} ${v * 2.6}`,
              flow = Math.min(1, Math.max(0, f.flow[i] ?? 0))
            return (
              <g key={a + "-" + b}>
                <path
                  id={id + "p" + i}
                  d={path}
                  fill="none"
                  className={flow ? "edge carrying" : "edge"}
                  strokeWidth={flow ? 2 + flow * 3 : 2}
                />
                {playing && flow > 0 && (
                  <circle r="5" className="packet">
                    <animateMotion
                      dur={`${1.7 - flow * 0.75}s`}
                      repeatCount="indefinite"
                      path={path}
                    />
                  </circle>
                )}
              </g>
            )
          })}
        </svg>
        {m.stationNames.map((name, i) => {
          const Glyph = [AudioLines, Layers3, Network, Database][i]
          return (
            <div
              key={name}
              className="mesh-node"
              style={{ left: points[i][0] + "%", top: points[i][1] + "%" }}
            >
              <span>
                <Glyph size={22} />
              </span>
              <b>{name}</b>
              <small>{f.labels[i]}</small>
            </div>
          )
        })}
      </div>
      <figcaption>
        <span className="route-swatch" /> Traffic in this step{" "}
        <span className="route-swatch inactive" /> Idle path
      </figcaption>
    </figure>
  )
}
export function Atlas({ record }: { record: FlightRecord }) {
  const complete = missions.reduce(
    (sum, m) =>
      sum +
      m.contracts.filter((_, v) =>
        record[caseKey(m.id, v)]?.some((r) => m.simulate(r.config, v).checks.every((c) => c.pass))
      ).length,
    0
  )
  return (
    <>
      <header className="page-intro">
        <p className="kicker">
          <Radar size={15} /> Simulation wing
        </p>
        <h1>Architecture studio</h1>
        <p>
          Interview the customer, wire up a design, and fly the workload twice. Each replay uses the
          same inputs so you can isolate what changed.
        </p>
      </header>
      <section className="studio-banner">
        <div>
          <p className="kicker">SAP-C03 · Five domains</p>
          <h2>Flight test program</h2>
          <p>Seven engines. Fourteen customer contracts.</p>
          <a className="quiet checkride-button" href="#checkride/storm">
            Begin a client checkride <ArrowRight size={16} />
          </a>
        </div>
        <div className="stamp">
          <strong>
            {complete}
            <small> / 14</small>
          </strong>
          <span>contracts met</span>
        </div>
      </section>
      <div className="mission-grid">
        {missions.map((m, i) => {
          const cleared = m.contracts.filter((_, v) =>
            record[caseKey(m.id, v)]?.some((r) =>
              m.simulate(r.config, v).checks.every((c) => c.pass)
            )
          ).length
          return (
            <a href={`#studio/${m.id}/0`} className="mission-card" key={m.id}>
              <div className={`mission-emblem tint-${i % 4}`}>
                <Icon m={m} size={32} />
                <i />
                <b />
              </div>
              <div>
                <p className="kicker">
                  Domain {m.domain} · {m.concept}
                </p>
                <h2>{m.title}</h2>
                <p>{m.contracts[0].brief}</p>
                <small>
                  {cleared}/2 contracts met <ArrowRight size={14} />
                </small>
              </div>
            </a>
          )
        })}
      </div>
    </>
  )
}
function Instrument({
  m,
  trace,
  compare,
  metric,
}: {
  m: Mission
  trace: Trace
  compare: Trace | null
  metric: number
}) {
  const build = useCallback(
    (t: VizTokens, width: number) => {
      const seq = trace.frames.map((f, i) => ({
          x: i + (m.id === "cutover" ? 1 : 0),
          y: f.values[metric],
        })),
        prev =
          compare?.frames.map((f, i) => ({
            x: i + (m.id === "cutover" ? 1 : 0),
            y: f.values[metric],
          })) ?? [],
        max = Math.max(1, ...seq.map((d) => d.y), ...prev.map((d) => d.y))
      return {
        ...baseOptions(t, width),
        marginLeft: Math.max(42, labelWidth(t, [format(max)]) + 12),
        marginBottom: 30,
        marginRight: 15,
        x: { label: m.time, ticks: 5 },
        y: { label: null, grid: true, ticks: 4, domain: [0, max * 1.06] },
        marks: [
          Plot.ruleY([0], { stroke: t.grid }),
          Plot.lineY(prev, {
            x: "x",
            y: "y",
            stroke: t.series[1],
            strokeDasharray: "5,4",
            strokeWidth: 2,
          }),
          Plot.lineY(seq, { x: "x", y: "y", stroke: t.series[0], strokeWidth: 2.5 }),
        ],
      }
    },
    [m, trace, compare, metric]
  )
  return <PlotFigure build={build} height={155} />
}
export function Studio({
  m,
  v,
  record,
  save,
}: {
  m: Mission
  v: number
  record: FlightRecord
  save: (key: string, r: Trial) => void
}) {
  const key = caseKey(m.id, v),
    history = record[key] ?? [],
    latest = history.at(-1),
    c = m.contracts[v]
  const [cfg, setCfg] = useState(latest?.config ?? [0, 0, 0]),
    [prediction, setPrediction] = useState(latest?.prediction ?? ""),
    [active, setActive] = useState<Trial | null>(latest ?? null),
    [tick, setTick] = useState(0),
    [playing, setPlaying] = useState(false),
    [speed, setSpeed] = useState(1),
    [metric, setMetric] = useState(0),
    [baseline, setBaseline] = useState<number | null>(null)
  const trace = useMemo(() => (active ? m.simulate(active.config, v) : null), [m, active, v]),
    prior = history.find((x) => x.at === baseline),
    comp = useMemo(() => (prior ? m.simulate(prior.config, v) : null), [prior, m, v]),
    last = (trace?.frames.length ?? 1) - 1,
    displayTick = m.id === "cutover" ? tick + 1 : tick
  const f = trace?.frames[tick] ?? {
    labels: m.stationNames.map(() => "Awaiting run"),
    flow: m.links.map(() => 0),
    values: [0, 0, 0],
    event: "",
  }
  const event = trace?.frames
    .slice(0, tick + 1)
    .reverse()
    .find((x) => x.event)?.event
  const reduced = () => matchMedia("(prefers-reduced-motion: reduce)").matches
  useEffect(() => {
    if (!playing || !trace) return
    const tm = setInterval(() => setTick((t) => Math.min(last, t + 1)), 190 / speed)
    return () => clearInterval(tm)
  }, [playing, last, speed, trace])
  useEffect(() => {
    if (tick === last) setPlaying(false)
  }, [tick, last])
  function run() {
    const trial = { config: [...cfg], prediction: prediction.trim(), at: Date.now() }
    save(key, trial)
    setBaseline(active?.at ?? null)
    setActive(trial)
    setTick(0)
    setPlaying(!reduced())
  }
  function seek(n: number) {
    setPlaying(false)
    setTick(Math.max(0, Math.min(n, last)))
  }
  const summary =
    trace?.checks
      .map((x) => (x.pass ? "Met: " : "Missed: ") + x.title + ". " + x.evidence)
      .join("\n") ?? ""
  function coach(role: "customer" | "examiner") {
    askCoach({
      role,
      title: role === "customer" ? c.title + " · customer" : m.title + " · examiner",
      task: m.task,
      source: m.source,
      context:
        `Mission: ${m.title}. Contract: ${c.brief}. Customer facts: ${c.client}. Model: ${m.assumptions}. ` +
        (role === "examiner" && active
          ? `Tested configuration: ${m.controls.map((k, i) => k.label + " = " + k.options[active.config[i]]).join("; ")}. Learner prediction: ${active.prediction || "none"}. Actual results: ${summary}. Previous run: ${comp?.checks.map((x) => x.evidence).join(" ") ?? "none"}`
          : ""),
      starter:
        role === "customer"
          ? "What failure matters most to you and what is the acceptance test?"
          : "Compare my prediction with this run. What changed the outcome?",
    })
  }
  return (
    <>
      <a className="subtle" href="#studio">
        <ArrowLeft size={15} /> All simulations
      </a>
      <header className="page-intro">
        <p className="kicker">
          <Icon m={m} size={16} /> Domain {m.domain} · {m.concept}
        </p>
        <h1>{m.title}</h1>
      </header>
      <div className="case-switch">
        {m.contracts.map((k, i) => (
          <a
            key={k.title}
            href={`#studio/${m.id}/${i}`}
            aria-current={i === v ? "page" : undefined}
          >
            {i ? "Transfer challenge" : "Base contract"} · {k.title}
          </a>
        ))}
      </div>
      <section className="brief-strip">
        <div>
          <p className="kicker">
            <Flag size={15} /> Customer contract
          </p>
          <p>{c.brief}</p>
        </div>
        <button type="button" className="quiet" onClick={() => coach("customer")}>
          <Headphones size={16} /> Interview customer
        </button>
      </section>
      <div className="studio-work">
        <section className="paper controls">
          <p className="kicker">
            <SlidersHorizontal size={14} /> Design controls
          </p>
          <h2>Configure the run</h2>
          {m.controls.map((opt, i) => (
            <label key={opt.label}>
              {opt.label}
              <select
                value={cfg[i]}
                onChange={(e) => setCfg(cfg.map((x, j) => (i === j ? Number(e.target.value) : x)))}
              >
                {opt.options.map((v, j) => (
                  <option key={v} value={j}>
                    {v}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <label>
            Your prediction <small>Optional</small>
            <textarea
              rows={2}
              maxLength={500}
              value={prediction}
              onChange={(e) => setPrediction(e.target.value)}
              placeholder="Which constraint breaks first?"
            />
          </label>
          <button className="primary" type="button" onClick={run}>
            <Play size={16} /> Run simulation
          </button>
          {active && cfg.some((x, i) => x !== active.config[i]) && (
            <small>Run again to test your edited design.</small>
          )}
        </section>
        <section className="paper trace-panel">
          <div className="split">
            <div>
              <p className="kicker">
                <CircleDot size={14} /> Flight recorder
              </p>
              <h2>Service topology</h2>
            </div>
            <span className="tag">{active ? `T+${displayTick} ${m.time}` : "Ready"}</span>
          </div>
          <RouteDiagram m={m} frame={f} playing={playing && !reduced()} />
          {trace && (
            <>
              <div className="playbar">
                <button type="button" aria-label="Rewind trace" onClick={() => seek(0)}>
                  <Rewind size={17} />
                </button>
                <button
                  type="button"
                  aria-label={playing ? "Pause trace" : "Play trace"}
                  onClick={() => {
                    if (tick === last) setTick(0)
                    setPlaying(!playing)
                  }}
                >
                  {playing ? <Pause size={17} /> : <Play size={17} />}
                </button>
                <input
                  type="range"
                  aria-label="Trace position"
                  min={0}
                  max={last}
                  value={tick}
                  onChange={(e) => seek(Number(e.target.value))}
                />
                <button type="button" aria-label="Advance one step" onClick={() => seek(tick + 1)}>
                  <StepForward size={16} />
                </button>
                <button type="button" aria-label="Jump to end" onClick={() => seek(last)}>
                  <ChevronsRight size={16} />
                </button>
                <button
                  type="button"
                  onClick={() => setSpeed(speed === 4 ? 1 : speed * 2)}
                  aria-label={`Playback speed ${speed} times`}
                >
                  {speed}×
                </button>
              </div>
              <p className="event-readout">
                <Waves size={16} />
                {event || "The workload begins."}
              </p>
            </>
          )}
          <div className="telemetry">
            {m.measures.map((k, i) => (
              <div key={k}>
                <small>{k}</small>
                <strong>{active ? format(f.values[i]) : "—"}</strong>
                <span>{m.units[i]}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
      {trace && active && (
        <>
          <section className="paper">
            <div className="split wrap">
              <div>
                <p className="kicker">
                  <GitCompareArrows size={14} /> Test evidence
                </p>
                <h2>Run comparison</h2>
              </div>
              <label>
                Compare with{" "}
                <select
                  value={baseline ?? ""}
                  onChange={(e) => setBaseline(e.target.value ? Number(e.target.value) : null)}
                >
                  <option value="">Current only</option>
                  {history
                    .filter((h) => h.at !== active.at)
                    .map((h) => (
                      <option key={h.at} value={h.at}>
                        {m.controls.map((opt, i) => opt.options[h.config[i]]).join(" / ")} ·{" "}
                        {new Date(h.at).toLocaleTimeString()}
                      </option>
                    ))}
                </select>
              </label>
            </div>
            <div className="lab-tabs">
              {m.measures.map((n, i) => (
                <button
                  className={metric === i ? "picked" : ""}
                  aria-pressed={metric === i}
                  type="button"
                  key={n}
                  onClick={() => setMetric(i)}
                >
                  {n}
                </button>
              ))}
            </div>
            <div className="plot-legend">
              <span>━ Current run</span>
              {comp && <span>┄ Prior run</span>}
            </div>
            <Instrument m={m} trace={trace} metric={metric} compare={comp} />
          </section>
          <section className="paper">
            <div className="split wrap">
              <div>
                <p className="kicker">Contract debrief</p>
                <h2>
                  {trace.checks.filter((c) => c.pass).length} of {trace.checks.length} constraints
                  met
                </h2>
              </div>
              <button type="button" className="quiet" onClick={() => coach("examiner")}>
                <Headphones size={15} /> Debrief with OpenAI
              </button>
            </div>
            {active.prediction && (
              <p>
                <b>Your prediction.</b> {active.prediction}
              </p>
            )}
            {trace.checks.map((x, i) => (
              <div className="verdict" key={x.title}>
                {x.pass ? <CheckCircle2 size={18} /> : <TriangleAlert size={18} />}
                <div>
                  <strong>
                    {x.title} · {x.pass ? "Met" : "Missed"}
                  </strong>
                  <p>{x.evidence}</p>
                  {comp && <small>Previous · {comp.checks[i].evidence}</small>}
                </div>
              </div>
            ))}
            <div className="actions">
              <a className="quiet" href={`#task/${m.task}/${m.lesson}`}>
                <BookOpen size={15} /> Study the decision
              </a>
              <a className="quiet" href={`#studio/${m.id}/${1 - v}`}>
                Switch contract <ChevronRight size={15} />
              </a>
            </div>
          </section>
        </>
      )}
      <details className="paper">
        <summary>Model assumptions and AWS reference</summary>
        <p>{m.assumptions}</p>
        <a href={m.source} target="_blank" rel="noreferrer">
          Read AWS guidance ↗
        </a>
      </details>
    </>
  )
}
