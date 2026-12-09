import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Circle,
  Flag,
  Flame,
  Layers3,
  LockKeyhole,
  MapPin,
  Plane,
  RotateCcw,
  Timer,
  Trophy,
  Zap,
} from "lucide-react"
import { useEffect, useRef, useState } from "react"
import planeArt from "@/flight-deck.webp"
import { dayCode } from "@/tower/dates"
import { chapterOf, chapters, course, flightIndex } from "../course/catalog"
import { Instrument, Radio, Readout } from "../course/instruments"
import {
  advance,
  biteById,
  correctPick,
  exercise,
  expire,
  frontier,
  isUnlocked,
  launchFlight,
  limit,
  type Minutes,
  nextBite,
  type Run,
  respond,
  streak,
  tileOrder,
  totalXP,
} from "./model"

type Props = { s: Minutes; update: (fn: (s: Minutes) => Minutes) => void }
function navigate() {
  location.hash = "minute/play"
}
function begin(s: Minutes, update: Props["update"], id: string) {
  if (!isUnlocked(s, id)) return
  if (s.run && !s.run.end && Date.now() < s.run.began + limit) {
    if (s.run.lesson === id) {
      navigate()
      return
    }
    if (!window.confirm("Start a different lesson? Your current unfinished attempt will end."))
      return
  }
  const began = Date.now(),
    key = crypto.randomUUID(),
    seed = crypto.getRandomValues(new Uint32Array(1))[0]
  update((v) => launchFlight(v, id, began, key, seed))
  navigate()
}
export function MinuteStats({ s }: { s: Minutes }) {
  const today = dayCode(new Date()),
    done = Object.keys(s.days[today] ?? {}).length
  return (
    <div className="minute-stats">
      <span>
        <Flame size={18} />
        <strong>{streak(s, today)}</strong> day streak
      </span>
      <span>
        <Zap size={18} />
        <strong>{totalXP(s)}</strong> XP
      </span>
      <span>
        <Flag size={18} />
        <strong>
          {done}/{s.dailyGoal}
        </strong>{" "}
        today
      </span>
    </div>
  )
}
export function MinutePath({ s, update }: Props) {
  const at = frontier(s),
    done = at === course.length,
    next = course[Math.min(at, course.length - 1)],
    chapter = chapters.find((c) => c.id === chapterOf(next))!
  const active = s.run?.lesson === next.id && !s.run.end && Date.now() < s.run.began + limit
  const position = chapter.flights.findIndex((f) => f.id === next.id)
  return (
    <>
      <header className="minute-head">
        <div>
          <p className="kicker">
            <Plane size={16} /> AWS Certified Solutions Architect – Professional
          </p>
          <h1>Your lesson path</h1>
          <p>One minute, two decisions. Get both right to unlock the next flight.</p>
        </div>
        <MinuteStats s={s} />
      </header>
      <section className="minute-next">
        <img src={planeArt} alt="" />
        <div>
          <p className="kicker">
            {done
              ? "All flights mastered"
              : `Flight ${at + 1} of ${course.length} · ${next.category}`}
          </p>
          <h2>{done ? "Wings earned" : next.title}</h2>
          {done ? (
            <p>You completed the entire SAP-C03 path. Your mastered flights are available below.</p>
          ) : (
            <button className="primary" type="button" onClick={() => begin(s, update, next.id)}>
              {active
                ? "Resume minute lesson"
                : s.cards[next.id]
                  ? "Retry this lesson"
                  : "Start minute lesson"}{" "}
              <ArrowRight size={17} />
            </button>
          )}
        </div>
      </section>
      <div className="minute-grid">
        <section className="paper minute-unit">
          <p className="kicker">
            <MapPin size={16} /> {chapter.id} · Current chapter
          </p>
          <h2>{chapter.title}</h2>
          <div className="unit-score">
            <strong>
              {at} / {course.length} flights mastered
            </strong>
            <progress aria-label="Course mastery" max={course.length} value={at} />
          </div>
          <ol className="runway">
            {chapter.flights.slice(Math.max(0, position - 1), position + 5).map((f, i) => {
              const ix = flightIndex.get(f.id)!,
                past = ix < at,
                locked = ix > at,
                copy = (
                  <>
                    <span className="runway-token">
                      {past ? <Check /> : locked ? <LockKeyhole /> : <Plane />}
                    </span>
                    <span>
                      <small>
                        Flight {ix + 1} · {f.category}
                      </small>
                      <strong>{f.title}</strong>
                    </span>
                    {!locked && <ChevronRight size={17} />}
                  </>
                )
              return (
                <li key={f.id} className={"turn-" + [0, 1, 2, 1][i % 4]}>
                  {locked ? (
                    <div className="runway-node locked">{copy}</div>
                  ) : (
                    <button
                      className={"runway-node " + (past ? "mastered" : "current")}
                      type="button"
                      onClick={() => begin(s, update, f.id)}
                    >
                      {copy}
                    </button>
                  )}
                </li>
              )
            })}
          </ol>
        </section>
        <aside className="paper minute-side">
          <p className="kicker">
            <Flag size={16} /> Daily target
          </p>
          <h2>Set your pace</h2>
          <div className="goal-buttons">
            {([1, 3, 5] as const).map((n) => (
              <button
                type="button"
                key={n}
                aria-pressed={s.dailyGoal === n}
                onClick={() => update((v) => ({ ...v, dailyGoal: n }))}
              >
                {n} {n === 1 ? "lesson" : "lessons"}
              </button>
            ))}
          </div>
          <p>
            Each chapter mixes new concepts, short cases and hands-on decisions. Checkpoints bring
            earlier material back into the path.
          </p>
          <details className="course-list">
            <summary>View the course outline</summary>
            <ol>
              {chapters.map((c) => (
                <li key={c.id}>
                  <strong>{c.title}</strong>
                  <small>{c.flights.length} flights</small>
                </li>
              ))}
            </ol>
          </details>
          {at > 0 && (
            <details className="course-list">
              <summary>Replay a mastered flight</summary>
              <ol>
                {course.slice(0, at).map((f) => (
                  <li key={f.id}>
                    <button type="button" className="quiet" onClick={() => begin(s, update, f.id)}>
                      {flightIndex.get(f.id)! + 1}. {f.title}
                    </button>
                  </li>
                ))}
              </ol>
            </details>
          )}
        </aside>
      </div>
    </>
  )
}
function Answers({ r, step, submit }: { r: Run; step: number; submit: (a: number[]) => void }) {
  const e = exercise(r, step),
    order = tileOrder(r, step),
    [picked, setPicked] = useState<number[]>([])
  if (e.kind === "pick")
    return (
      <div className="bite-options">
        {order.map((i) => (
          <button key={i} type="button" onClick={() => submit([i])}>
            {e.tiles[i]}
            <ChevronRight size={17} />
          </button>
        ))}
      </div>
    )
  if (e.kind === "sequence")
    return (
      <>
        <div className="sequence-slots" aria-live="polite">
          {[0, 1, 2].map((i) => (
            <div key={i}>
              <small>{i + 1}</small>
              {picked[i] === undefined ? "…" : e.tiles[picked[i]]}
            </div>
          ))}
        </div>
        <div className="tile-rack">
          {order.map((i) => (
            <button
              type="button"
              key={i}
              disabled={picked.includes(i)}
              onClick={() => setPicked((v) => (v.includes(i) ? v : [...v, i]))}
            >
              {e.tiles[i]}
            </button>
          ))}
        </div>
        <div className="actions">
          <button
            type="button"
            className="primary"
            disabled={picked.length !== 3}
            onClick={() => submit(picked)}
          >
            Check order <Check size={15} />
          </button>
          <button
            type="button"
            className="quiet"
            disabled={!picked.length}
            onClick={() => setPicked([])}
          >
            Reset order
          </button>
        </div>
      </>
    )
  return (
    <form
      className="pair-form"
      onSubmit={(ev) => {
        ev.preventDefault()
        submit(picked)
      }}
    >
      {e.clues.map((clue, i) => (
        <div key={clue}>
          <label htmlFor={"clue-" + i}>{clue}</label>
          <select
            id={"clue-" + i}
            required
            value={picked[i] ?? ""}
            onChange={(ev) => {
              const value = Number(ev.target.value)
              setPicked((v) => {
                const a = [...v]
                a[i] = value
                return a
              })
            }}
          >
            <option value="" disabled>
              Choose a match
            </option>
            {tileOrder(r, step, i + 1).map((k) => (
              <option key={k} value={k}>
                {e.tiles[k]}
              </option>
            ))}
          </select>
        </div>
      ))}
      <button type="submit" className="primary">
        Check pairs <Check size={15} />
      </button>
    </form>
  )
}
const solution = (r: Run, i: number) => {
  const e = exercise(r, i)
  return e.kind === "pick"
    ? e.tiles[0]
    : e.kind === "sequence"
      ? e.tiles.join(" → ")
      : e.clues.map((c, j) => c + " → " + e.tiles[j]).join(" · ")
}
function Landing({ r, s, update }: { r: Run } & Props) {
  const b = biteById.get(r.lesson)!,
    score = r.answers.filter((a, i) => correctPick(exercise(r, i), a)).length,
    completed = r.end === "complete",
    next = nextBite(s, Date.now()),
    today = Object.keys(s.days[dayCode(new Date())] ?? {}).length
  const landingTitle = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    landingTitle.current?.focus({ preventScroll: true })
  }, [])
  return (
    <section className="paper minute-player landing">
      <span className="flight-emblem">
        {completed && score === 2 ? (
          <Trophy size={34} />
        ) : completed ? (
          <Flag size={34} />
        ) : (
          <Timer size={34} />
        )}
      </span>
      <p className="kicker">{completed ? "Flight complete" : "Minute elapsed"}</p>
      <h1 ref={landingTitle} tabIndex={-1}>
        {completed ? (score === 2 ? "Perfect flight" : "Try this flight again") : "Time to land"}
      </h1>
      <p>{b.title}</p>
      <div className="landing-numbers">
        <div>
          <strong>{score}/2</strong>
          <small>Correct</small>
        </div>
        <div>
          <strong>+{r.earned}</strong>
          <small>XP earned</small>
        </div>
        <div>
          <strong>{Math.ceil((r.ended - r.began) / 1000)}s</strong>
          <small>Lesson time</small>
        </div>
      </div>
      {!completed && (
        <p>
          You answered {r.answers.length} of 2 decisions. Start a fresh minute whenever you’re
          ready.
        </p>
      )}
      {completed && (
        <p>
          {today >= s.dailyGoal
            ? "Daily goal reached."
            : today + " of " + s.dailyGoal + " daily lessons complete."}{" "}
          {score === 2 ? "Both decisions mastered." : "Get both decisions right to advance."}
        </p>
      )}
      <div className="recap">
        {b.checks.map((_, i) => {
          const a = r.answers[i],
            e = exercise(r, i)
          return (
            <div key={e.prompt}>
              <span>
                {!a ? (
                  <Circle size={16} />
                ) : correctPick(e, a) ? (
                  <Check size={16} />
                ) : (
                  <RotateCcw size={16} />
                )}
              </span>
              <div>
                <small>{!a ? "Unanswered" : correctPick(e, a) ? "Correct" : "Review"}</small>
                <p>{e.prompt}</p>
                {a && !correctPick(e, a) && (
                  <small>Your choice · {a.map((v) => e.tiles[v]).join(" → ")}</small>
                )}
                <strong>{solution(r, i)}</strong>
                <p>{e.why}</p>
              </div>
            </div>
          )
        })}
      </div>
      <div className="actions">
        <button
          type="button"
          className="primary"
          onClick={() => {
            if (completed && score === 2 && frontier(s) === course.length) location.hash = "path"
            else begin(s, update, completed && score === 2 ? next.id : b.id)
          }}
        >
          {completed && score === 2
            ? frontier(s) === course.length
              ? "View earned wings"
              : "Next minute lesson"
            : "Retry this lesson"}{" "}
          <ArrowRight size={16} />
        </button>
        <a className="quiet" href="#path">
          Back to path
        </a>
      </div>
      <div className="minute-resources">
        <a href={b.source} target="_blank" rel="noreferrer">
          {b.secondSource ? "First decision · AWS ↗" : "AWS reference ↗"}
        </a>
        {b.secondSource && (
          <a href={b.secondSource} target="_blank" rel="noreferrer">
            Second decision · AWS ↗
          </a>
        )}
      </div>
    </section>
  )
}
export function MinutePlayer({ s, update }: Props) {
  const r = s.run,
    [now, setNow] = useState(Date.now),
    heading = useRef<HTMLHeadingElement>(null),
    phase = r ? (r.end ?? (r.second ? "second" : r.answers.length ? "feedback" : "first")) : "none"
  const began = r?.began,
    end = r?.end
  useEffect(() => {
    if (began === undefined || end) return
    const tick = () => {
      const n = Date.now()
      setNow(n)
      if (n >= began + limit) update((v) => expire(v, n))
    }
    tick()
    const h = setInterval(tick, 250)
    const deadline = setTimeout(tick, Math.max(0, began + limit - Date.now()))
    document.addEventListener("visibilitychange", tick)
    window.addEventListener("focus", tick)
    return () => {
      clearInterval(h)
      clearTimeout(deadline)
      document.removeEventListener("visibilitychange", tick)
      window.removeEventListener("focus", tick)
    }
  }, [began, end, update])
  useEffect(() => {
    if (phase) heading.current?.focus({ preventScroll: true })
  }, [phase])
  if (!r) return <MinutePath s={s} update={update} />
  if (r.end) return <Landing key={r.key} r={r} s={s} update={update} />
  const b = biteById.get(r.lesson)!,
    step = Number(r.second),
    e = exercise(r, step),
    feedback = r.answers.length > step,
    left = Math.min(60, Math.max(0, Math.ceil((r.began + limit - now) / 1000)))
  return (
    <section className="minute-player paper">
      <div className="player-top">
        <a href="#path" aria-label="Back to lesson path">
          <ArrowLeft size={19} />
        </a>
        <progress aria-label="Decisions answered" max={2} value={r.answers.length} />
        <span className="minute-clock">
          <Timer size={16} />
          {left}s
        </span>
      </div>
      <p className="kicker">
        <Plane size={15} /> {b.title} · {step + 1} of 2
      </p>
      {!step && (
        <div className="bite-rule">
          <Layers3 size={20} />
          <p>{b.rule}</p>
        </div>
      )}
      {b.lab && r.answers[0] && <Readout result={b.lab.observe(r.answers[0][0])} />}
      <small className="exercise-label">
        {b.lab && !step
          ? "Experiment · select and run"
          : e.kind === "pick"
            ? "Choose one"
            : e.kind === "match"
              ? "Match the pairs"
              : "Tap in order"}
      </small>
      <h1 tabIndex={-1} ref={heading}>
        {e.prompt}
      </h1>
      {feedback ? (
        <div className="bite-feedback" role="status">
          <div>
            {correctPick(e, r.answers[step]) ? <Check /> : <RotateCcw />}
            <strong>{correctPick(e, r.answers[step]) ? "Correct" : "Remember this"}</strong>
          </div>
          <b>{solution(r, step)}</b>
          <p>{e.why}</p>
          <button
            type="button"
            className="primary"
            onClick={() => update((v) => advance(v, r.key, Date.now()))}
          >
            Next decision <ArrowRight size={16} />
          </button>
        </div>
      ) : b.lab && step === 0 ? (
        <Instrument
          lab={b.lab}
          order={tileOrder(r, 0)}
          submit={(i) => update((v) => respond(v, r.key, 0, [i], Date.now()))}
        />
      ) : (
        <Answers
          key={r.key + "-" + step}
          r={r}
          step={step}
          submit={(a) => update((v) => respond(v, r.key, step, a, Date.now()))}
        />
      )}
      <Radio
        key={r.key}
        flight={b}
        decision={[
          e.prompt,
          ...tileOrder(r, step).map((i) => e.tiles[i]),
          r.answers[0] ? "First choice: " + exercise(r, 0).tiles[r.answers[0][0]] : "",
        ]
          .filter(Boolean)
          .join(" · ")}
        reading={b.lab && r.answers[0] ? b.lab.observe(r.answers[0][0]).reading : ""}
      />
    </section>
  )
}
