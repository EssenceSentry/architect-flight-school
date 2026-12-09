import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  FlaskConical,
  Headphones,
  Network,
  Pause,
  Play,
  Route,
  Unplug,
} from "lucide-react"
import { useEffect, useState } from "react"
import { askCoach } from "@/lib/coach"
import type { LogProps } from "./dispatch"
import { evaluateNetwork, type Network as Net, networkById, networks, solved } from "./networks"

function Diagram({
  n,
  links,
  route,
  step,
  stops,
}: {
  n: Net
  links: number[]
  route: string[]
  step: number
  stops: string[]
}) {
  const points = new Map(n.nodes.map((v) => [v.id, { x: 60 + v.x * 6.2, y: 20 + v.y * 2.5 }]))
  const label = (id: string) => n.nodes.find((v) => v.id === id)?.label ?? id
  return (
    <svg
      className="circuit"
      viewBox="0 0 740 300"
      role="img"
      aria-label={
        "Topology for " +
        n.title +
        ". Enabled connections: " +
        links.map((i) => n.links[i].map(label).join(" to ")).join(", ")
      }
    >
      <defs>
        <pattern id="pins" width="16" height="16" patternUnits="userSpaceOnUse">
          <circle cx="1" cy="1" r="1" className="pin" />
        </pattern>
        <marker
          id="arrow-wire"
          viewBox="0 0 8 8"
          refX="7"
          refY="4"
          markerWidth="5"
          markerHeight="5"
          orient="auto-start-reverse"
        >
          <path d="M0 0 L8 4 L0 8 Z" fill="currentColor" />
        </marker>
      </defs>
      <rect width="740" height="300" fill="url(#pins)" />
      {links.map((i) => {
        const [a, b] = n.links[i],
          p = points.get(a)!,
          q = points.get(b)!,
          span = Math.hypot(q.x - p.x, q.y - p.y),
          ux = (q.x - p.x) / span,
          uy = (q.y - p.y) / span
        const traced = route.some((v, k) => v === a && route[k + 1] === b)
        return (
          <line
            key={i}
            className={traced ? "live-wire" : "idle-wire"}
            x1={p.x + ux * 16}
            y1={p.y + uy * 16}
            x2={q.x - ux * 19}
            y2={q.y - uy * 19}
            markerEnd="url(#arrow-wire)"
          />
        )
      })}
      {n.nodes.map((v, i) => {
        const p = points.get(v.id)!
        const off = stops.includes(v.id)
        return (
          <g
            key={v.id}
            transform={`translate(${p.x} ${p.y})`}
            className={off ? "wire-off" : route[step] === v.id ? "wire-active" : "wire-site"}
          >
            <circle r="16" />
            <text textAnchor="middle" y="5" className="station-num">
              {off ? "×" : i + 1}
            </text>
            <text textAnchor="middle" y="36" className="station-label">
              {v.label}
            </text>
          </g>
        )
      })}
    </svg>
  )
}
export function Wiring({ id, log, update }: LogProps & { id: string }) {
  const n = networkById.get(id) ?? networks[0],
    b = log.boards[n.id] ?? { links: n.starter, tested: false }
  const [selection, setSelection] = useState([0, 0]),
    [step, setStep] = useState(0),
    [play, setPlay] = useState(false)
  const tests = evaluateNetwork(n, b.links),
    selected = tests[selection[0]],
    detail = selected.checks[selection[1]],
    route = (b.tested && detail.route) || [],
    max = Math.max(0, route.length - 1),
    activeStep = Math.min(step, max)
  useEffect(() => {
    if (!play) return
    if (step >= max) {
      setPlay(false)
      return
    }
    const t = setTimeout(() => setStep((v) => v + 1), 650)
    return () => clearTimeout(t)
  }, [play, step, max])
  function reset() {
    setStep(0)
    setPlay(false)
  }
  function choose(i: number, j: number) {
    reset()
    setSelection([i, j])
  }
  function toggle(i: number) {
    reset()
    update((l) => {
      const links = l.boards[n.id]?.links ?? n.starter
      return {
        ...l,
        boards: {
          ...l.boards,
          [n.id]: {
            links: links.includes(i)
              ? links.filter((x) => x !== i)
              : [...links, i].sort((a, b) => a - b),
            tested: false,
          },
        },
      }
    })
  }
  function run() {
    reset()
    const first = tests.findIndex((t) => t.checks.some((c) => !c.pass))
    const j = first < 0 ? 0 : tests[first].checks.findIndex((c) => !c.pass)
    setSelection([Math.max(0, first), j])
    update((l) => ({
      ...l,
      boards: { ...l.boards, [n.id]: { links: l.boards[n.id]?.links ?? n.starter, tested: true } },
    }))
  }
  const name = (id: string) => n.nodes.find((v) => v.id === id)?.label ?? id
  const passed = tests.filter((t) => t.checks.every((c) => c.pass)).length,
    all = passed === tests.length
  const removable =
    all && b.tested
      ? b.links.filter((i) =>
          solved(
            n,
            b.links.filter((j) => j !== i)
          )
        )
      : []
  return (
    <>
      <a className="subtle" href="#tower">
        <ArrowLeft size={15} /> Control tower
      </a>
      <header className="page-intro">
        <p className="kicker">
          <Network size={16} /> Wiring bench
        </p>
        <h1>{n.title}</h1>
        <p>{n.brief}</p>
      </header>
      <div className="wire-layout">
        <section className="paper wire-console">
          <div className="split">
            <h2>Connection map</h2>
            <span>{b.links.length} active links</span>
          </div>
          <Diagram
            n={n}
            links={b.links}
            route={route}
            step={activeStep}
            stops={b.tested ? (detail.delivery.stops ?? []) : []}
          />
          <p>
            {b.tested ? selected.scenario.event : "Edit the links and run the acceptance tests."}
          </p>
          {b.tested && (
            <div className="trace-reader" aria-live="polite">
              <strong>{detail.reason}</strong>
              <p>
                {route.length
                  ? route.map(name).join(" → ")
                  : name(detail.delivery.from) + " ⇥ " + name(detail.delivery.to)}
              </p>
              {route.length > 0 && (
                <div className="actions">
                  <button
                    type="button"
                    className="quiet"
                    onClick={() => {
                      if (activeStep === max) setStep(0)
                      setPlay(!play)
                    }}
                  >
                    {play ? <Pause size={15} /> : <Play size={15} />}{" "}
                    {play ? "Pause trace" : "Play trace"}
                  </button>
                  <button
                    type="button"
                    className="quiet"
                    disabled={activeStep === max}
                    onClick={() => {
                      setPlay(false)
                      setStep((v) => v + 1)
                    }}
                  >
                    Next hop <ChevronRight size={15} />
                  </button>
                  <small>
                    {name(route[activeStep])} · {activeStep + 1}/{route.length}
                  </small>
                </div>
              )}
            </div>
          )}
          <details>
            <summary>Model assumptions</summary>
            <p>{n.assumptions}</p>
            <a href={n.source} target="_blank" rel="noreferrer">
              Read the AWS architecture guidance ↗
            </a>
          </details>
        </section>
        <section className="paper">
          <p className="kicker">
            <Unplug size={15} /> Patch panel
          </p>
          <h2>Configure connections</h2>
          <fieldset className="wire-switches">
            <legend className="sr-only">Active directed links</legend>
            {n.links.map(([a, z], i) => (
              <label key={a + z}>
                <input type="checkbox" checked={b.links.includes(i)} onChange={() => toggle(i)} />
                <span>
                  {name(a)} → {name(z)}
                </span>
              </label>
            ))}
          </fieldset>
          <button className="primary" type="button" onClick={run}>
            <FlaskConical size={16} /> Run acceptance tests
          </button>
        </section>
      </div>
      {b.tested && (
        <section className="paper">
          <p className="kicker">
            <Route size={15} /> Fault injection results
          </p>
          <h2>
            {passed} of {tests.length} tests passed
          </h2>
          <p>Select a delivery to trace the observed route.</p>
          <div className="wire-tests">
            {tests.map((r, i) => (
              <div key={r.scenario.label}>
                <h3>{r.scenario.label}</h3>
                {r.checks.map((c, j) => (
                  <button
                    type="button"
                    aria-pressed={i === selection[0] && j === selection[1]}
                    key={c.delivery.from + c.delivery.to}
                    onClick={() => choose(i, j)}
                  >
                    {c.pass ? <Check size={16} /> : <Unplug size={16} />}
                    <strong>{c.pass ? "Pass" : "Fail"}</strong>
                    {name(c.delivery.from)} → {name(c.delivery.to)}
                    <ArrowRight size={14} />
                  </button>
                ))}
              </div>
            ))}
          </div>
          {all && (
            <p>
              {removable.length
                ? "You can remove any one of these links and still pass the suite: " +
                  removable.map((i) => n.links[i].map(name).join(" → ")).join("; ") +
                  "."
                : "Every enabled link is needed for at least one tested requirement."}
            </p>
          )}
          <div className="actions">
            <button
              type="button"
              className="quiet"
              onClick={() =>
                askCoach({
                  role: "examiner",
                  title: n.title,
                  task: n.task,
                  source: n.source,
                  context:
                    n.brief +
                    "\nModel: " +
                    n.assumptions +
                    "\nEnabled: " +
                    b.links.map((i) => n.links[i].map(name).join(" → ")).join(", ") +
                    "\nMeasured tests: " +
                    tests
                      .flatMap((r) =>
                        r.checks.map(
                          (c) =>
                            r.scenario.label +
                            " / " +
                            name(c.delivery.from) +
                            " to " +
                            name(c.delivery.to) +
                            ": " +
                            c.reason +
                            "; " +
                            (c.route?.map(name).join(" → ") ?? "no route")
                        )
                      )
                      .join("\n"),
                  starter: "Challenge a routing choice using a measured path from my fault tests.",
                })
              }
            >
              <Headphones size={16} /> Defend this topology
            </button>
            <a className="quiet" href={"#task/" + n.task}>
              Study task {n.task}
            </a>
          </div>
        </section>
      )}
    </>
  )
}
