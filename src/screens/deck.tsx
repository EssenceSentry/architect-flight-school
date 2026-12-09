import {
  Activity,
  ArrowRight,
  BookOpen,
  Boxes,
  ChartNoAxesColumnIncreasing,
  ChevronRight,
  Clock3,
  Compass,
  Flag,
  Gauge,
  Layers3,
  LifeBuoy,
  ListChecks,
  MoveUpRight,
  Plane,
  RadioTower,
  RotateCcw,
  ShieldCheck,
  Timer,
} from "lucide-react"
import { Meta } from "@/blocks/primitives"
import planeArt from "@/flight-deck.webp"
import {
  bank,
  domainNames,
  dueIds,
  type Mode,
  type Profile,
  stat,
  tasks,
  weakest,
  weights,
} from "@/lib/school"
export const domainIcons = [Layers3, ShieldCheck, ChartNoAxesColumnIncreasing, LifeBuoy, RadioTower]
export function Deck({ p, start }: { p: Profile; start: (mode: Mode) => void }) {
  const due = dueIds(p).length,
    active = p.active,
    first = !p.history.length && !Object.keys(p.cards).length
  const mode = active?.mode ?? (first ? "Diagnostic" : due ? "Spaced review" : "Daily flight")
  const title = active
    ? "Your flight is waiting."
    : first
      ? "Take your first flight."
      : due
        ? "Time for a review flight."
        : "Fly your next mission."
  const action = active
    ? "Resume flight"
    : first
      ? "Start diagnostic"
      : due
        ? "Start spaced review"
        : "Start daily flight"
  const lessons = tasks.reduce((s, t) => s + t.lessons.length, 0),
    weak = weakest(p)
  return (
    <>
      <header className="deck-heading">
        <div>
          <p className="kicker">
            <span className="signal" /> Training workspace
          </p>
          <h1>Flight deck</h1>
        </div>
        <span className="exam-mark">
          <span /> AWS SAP-C03
        </span>
      </header>
      <section className="hero">
        <div className="hero-copy">
          <p className="kicker">
            <Compass size={16} />
            {active ? "Active session" : "Recommended session"}
          </p>
          <h2>{title}</h2>
          <p>
            {active
              ? `Pick up at decision ${active.index + 1} of ${active.ids.length}. Your selections are saved.`
              : first
                ? "Make ten architecture decisions across all five domains. Your results will steer the next session."
                : due
                  ? `${due} decisions are due for retrieval practice. Revisit the tradeoffs before you move on.`
                  : `Practice a mix of fresh scenarios and targeted decisions on ${weak?.title.toLowerCase()}.`}
          </p>
          <div className="hero-actions">
            <button
              className="primary"
              type="button"
              onClick={() => {
                if (active) location.hash = "flight"
                else start(mode)
              }}
            >
              {action} <ArrowRight size={17} />
            </button>
            <a className="quiet" href="#studio">
              Enter design studio <MoveUpRight size={15} />
            </a>
            <span>
              <Clock3 size={14} />
              {active
                ? active.mode
                : first
                  ? "~20 min"
                  : mode === "Spaced review"
                    ? "Up to 10 decisions"
                    : "8 decisions"}
            </span>
          </div>
        </div>
        <div className="poster">
          <img
            src={planeArt}
            alt="A cream and orange training aircraft banking across a navy navigation chart"
          />
          <span>AFS / FLIGHT TRAINING</span>
        </div>
      </section>
      <section className="deck-grid">
        <div>
          <div className="section-line">
            <h2>Training routes</h2>
            <a href="#manual">
              Field manual <ArrowRight size={15} />
            </a>
          </div>
          <div className="route-list">
            {domainNames.map((d, i) => {
              const Icon = domainIcons[i],
                s = stat(p, String(i + 1))
              return (
                <a href={`#manual/${i + 1}`} key={d} className="route">
                  <span className="route-icon">
                    <Icon size={22} />
                  </span>
                  <div>
                    <p className="kicker">
                      Domain 0{i + 1} · {weights[i]}% weight
                    </p>
                    <h3>{d}</h3>
                  </div>
                  <span className="route-stat">
                    {s.seen
                      ? `${s.seen} attempted`
                      : `${tasks.filter((t) => t.id.startsWith(String(i + 1))).length} tasks`}
                  </span>
                  <ChevronRight size={17} />
                </a>
              )
            })}
          </div>
        </div>
        <aside>
          <div className="section-line">
            <h2>Practice hangar</h2>
          </div>
          <div className="hangar">
            <a href="#tower" className="activity-card">
              <span className="tile-icon">
                <RadioTower size={21} />
              </span>
              <div>
                <h3>Control tower</h3>
                <p>Investigate a live case or wire a fault-tolerant network.</p>
              </div>
              <MoveUpRight size={17} />
            </a>
            <a href="#plan" className="activity-card">
              <span className="tile-icon">
                <Compass size={21} />
              </span>
              <div>
                <h3>Flight plan</h3>
                <p>Fit your next study sessions around your exam date.</p>
              </div>
              <MoveUpRight size={17} />
            </a>
            <a href="#studio" className="activity-card">
              <span className="tile-icon">
                <Boxes size={21} />
              </span>
              <div>
                <h3>Architecture studio</h3>
                <p>Build a design and replay its behavior across seven simulation engines.</p>
              </div>
              <MoveUpRight size={17} />
            </a>
            <button type="button" className="activity-card" onClick={() => start("Mock exam")}>
              <span className="tile-icon">
                <Timer size={21} />
              </span>
              <div>
                <h3>Exam rehearsal</h3>
                <p>75 decisions · 180 minutes</p>
              </div>
              <ChevronRight size={17} />
            </button>
            <button type="button" className="activity-card" onClick={() => start("Daily flight")}>
              <span className="tile-icon">
                <Plane size={21} />
              </span>
              <div>
                <h3>Daily flight</h3>
                <p>Eight decisions shaped by your practice history.</p>
              </div>
              <ChevronRight size={17} />
            </button>
          </div>
          <div className="log-teaser">
            <p className="kicker">
              <Activity size={14} /> Personal logbook
            </p>
            <p>
              {stat(p, "").seen} / {bank.length} scenarios attempted
            </p>
            <progress aria-label="Scenario coverage" value={stat(p, "").seen} max={bank.length} />
            <a href="#logbook">
              View study record <ArrowRight size={14} />
            </a>
          </div>
        </aside>
      </section>
      <footer className="deck-meta">
        <BookOpen size={16} />
        <Meta
          wrap
          items={[
            `${lessons} briefings`,
            `${tasks.length} exam tasks`,
            `${bank.length} original scenarios`,
          ]}
        />
      </footer>
    </>
  )
}
export function Practice({ p, start }: { p: Profile; start: (mode: Mode) => void }) {
  const due = dueIds(p).length
  const items = [
    {
      mode: "Diagnostic",
      icon: Compass,
      sub: "10 decisions · all five domains",
      text: "Establish a baseline. Each answer unlocks its explanation and the relevant AWS reference.",
    },
    {
      mode: "Daily flight",
      icon: Plane,
      sub: "8 decisions · adaptive",
      text: "Interleave due reviews, questions from a priority task, and fresh material.",
    },
    {
      mode: "Spaced review",
      icon: RotateCcw,
      sub: `${due} due now · up to 10 decisions`,
      text: "Misses return after ten minutes. Correct recalls return after one, three, seven, fourteen, and then thirty days.",
    },
    {
      mode: "Mock exam",
      icon: Flag,
      sub: "75 decisions · 180 minutes",
      text: "Use flags and skip freely. The timer continues when you leave. Explanations unlock on submission. Questions follow the five domain weights and favor unseen items.",
    },
  ] as const
  return (
    <>
      <header className="page-intro">
        <p className="kicker">Practice hangar</p>
        <h1>Choose a flight</h1>
        <p>Pick a short training session or rehearse the full exam.</p>
      </header>
      <a className="rowlink paper" href="#plan">
        <span>
          <strong>Flight plan</strong>
          <small>Build a study itinerary from your deadline and performance</small>
        </span>
        <ArrowRight size={17} />
      </a>
      {p.active && (
        <a className="rowlink paper" href="#flight">
          <Gauge size={18} /> Resume {p.active.mode} <ArrowRight size={16} />
        </a>
      )}
      <div className="practice-grid">
        {items.map((it) => (
          <article className="paper" key={it.mode}>
            <it.icon className="big-icon" />
            <p className="kicker">{it.sub}</p>
            <h2>{it.mode}</h2>
            <p>{it.text}</p>
            <button
              type="button"
              className="primary"
              disabled={it.mode === "Spaced review" && !due}
              onClick={() => start(it.mode)}
            >
              {it.mode === "Spaced review" && !due
                ? "No reviews due"
                : `Start ${it.mode.toLowerCase()}`}{" "}
              <ArrowRight size={16} />
            </button>
          </article>
        ))}
      </div>
      <a href="#recall" className="rowlink paper">
        <RadioTower size={18} /> Radio check · Recall five designs out loud{" "}
        <ChevronRight size={16} />
      </a>
      <a href="#manual" className="rowlink paper">
        <ListChecks size={18} /> Choose a specific task to drill <ChevronRight size={16} />
      </a>
    </>
  )
}
