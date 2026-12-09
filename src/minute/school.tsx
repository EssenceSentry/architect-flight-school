import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronRight,
  Circle,
  Flag,
  Flame,
  Headphones,
  Layers3,
  MapPin,
  Plane,
  RotateCcw,
  Timer,
  Trophy,
  Zap,
} from "lucide-react"
import { useEffect, useRef, useState } from "react"
import planeArt from "@/flight-deck.webp"
import { askCoach } from "@/lib/coach"
import { domainNames, tasks } from "@/lib/school"
import { dayCode } from "@/tower/dates"
import {
  advance,
  biteById,
  bites,
  correctPick,
  exercise,
  expire,
  limit,
  type Minutes,
  nextBite,
  type Run,
  respond,
  startMinute,
  streak,
  tileOrder,
  totalXP,
} from "./model"

type Props = { s: Minutes; update: (fn: (s: Minutes) => Minutes) => void }
const taskOf = (id: string) => id.split("/")[0]
const lessonOf = (id: string) =>
  tasks.find((t) => t.id === taskOf(id))!.lessons[Number(id.split("/")[1])]
function navigate() {
  location.hash = "minute/play"
}
function begin(s: Minutes, update: Props["update"], id: string) {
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
  update((v) => startMinute(v, id, began, key, seed))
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
export function MinutePath({ s, update, preferred }: Props & { preferred?: string }) {
  const now = Date.now(),
    active = s.run && !s.run.end && now < s.run.began + limit ? s.run : null
  const next =
    preferred && biteById.has(preferred)
      ? biteById.get(preferred)!
      : active
        ? biteById.get(active.lesson)!
        : nextBite(s, now)
  const [unit, setUnit] = useState(taskOf(next.id))
  const t = tasks.find((t) => t.id === unit)!,
    domain = Number(unit[0]),
    units = tasks.filter((t) => Number(t.id[0]) === domain)
  const nodes = bites.filter((b) => taskOf(b.id) === unit)
  const done = nodes.filter((b) => s.cards[b.id]?.best === 2).length,
    expiry = s.run && !s.run.end ? s.run.began + limit : 0
  useEffect(() => {
    if (!expiry) return
    const tick = () => {
      if (Date.now() >= expiry) update((v) => expire(v, Date.now()))
    }
    tick()
    const h = setTimeout(tick, Math.max(0, expiry - Date.now()))
    window.addEventListener("focus", tick)
    return () => {
      clearTimeout(h)
      window.removeEventListener("focus", tick)
    }
  }, [expiry, update])
  return (
    <>
      <header className="minute-head">
        <div>
          <p className="kicker">
            <Plane size={16} /> One-minute flights
          </p>
          <h1>Your lesson path</h1>
          <p>
            Learn one architecture decision, then use it twice. Each flight lands within 60 seconds.
          </p>
        </div>
        <MinuteStats s={s} />
      </header>
      <section className="minute-next">
        <img src={planeArt} alt="" />
        <div>
          <p className="kicker">
            {active?.lesson === next.id
              ? "Flight in progress"
              : preferred
                ? "Selected lesson"
                : s.cards[next.id]
                  ? "Recommended review"
                  : "Next on your path"}
          </p>
          <h2>{next.title}</h2>
          <button type="button" className="primary" onClick={() => begin(s, update, next.id)}>
            {active?.lesson === next.id ? "Resume minute lesson" : "Start minute lesson"}{" "}
            <ArrowRight size={17} />
          </button>
        </div>
      </section>
      <div className="minute-grid">
        <section className="paper minute-unit">
          <p className="kicker">
            <MapPin size={16} /> Course map
          </p>
          <h2>{t.title}</h2>
          <div className="minute-selects">
            <div>
              <label htmlFor="minute-domain">Exam domain</label>
              <select
                id="minute-domain"
                value={domain}
                onChange={(e) =>
                  setUnit(tasks.find((t) => Number(t.id[0]) === Number(e.target.value))!.id)
                }
              >
                {domainNames.map((name, i) => (
                  <option key={name} value={i + 1}>
                    {i + 1}. {name}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="minute-unit">Unit</label>
              <select id="minute-unit" value={unit} onChange={(e) => setUnit(e.target.value)}>
                {units.map((u) => (
                  <option key={u.id} value={u.id}>
                    {u.id} · {u.title}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="unit-score">
            <strong>
              {done} / {nodes.length} mastered
            </strong>
            <progress aria-label="Unit mastery" value={done} max={nodes.length} />
          </div>
          <p className="minute-note">Choose any lesson to start its clock.</p>
          <ol className="runway">
            {nodes.map((b, i) => {
              const c = s.cards[b.id],
                current = next.id === b.id,
                status = current
                  ? "Up next"
                  : c?.due <= now
                    ? "Review due"
                    : c?.best === 2
                      ? "Mastered"
                      : c
                        ? "Practice again"
                        : "New"
              return (
                <li key={b.id} className={"turn-" + [0, 1, 2, 1][i % 4]}>
                  <button
                    type="button"
                    className={
                      "runway-node " + (current ? "current" : c?.best === 2 ? "mastered" : "")
                    }
                    onClick={() => begin(s, update, b.id)}
                  >
                    <span className="runway-token">
                      {current ? (
                        <Plane />
                      ) : c?.best === 2 ? (
                        <Check />
                      ) : c ? (
                        <RotateCcw />
                      ) : (
                        <Flag />
                      )}
                    </span>
                    <span>
                      <small>
                        {status} · Lesson {i + 1}
                      </small>
                      <strong>{b.title}</strong>
                    </span>
                    <ChevronRight size={17} />
                  </button>
                </li>
              )
            })}
          </ol>
          {done === nodes.length && (
            <p className="unit-badge">
              <Trophy size={20} /> Unit wings earned
            </p>
          )}
        </section>
        <aside className="paper minute-side">
          <p className="kicker">
            <Flag size={16} /> Daily target
          </p>
          <h2>Build a habit</h2>
          <p>Choose how many different lessons to finish each day.</p>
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
            Earn up to 15 XP per lesson each day. A perfect flight schedules a spaced review. A
            missed decision returns after ten minutes.
          </p>
          <a href="#practice">
            Open longer practice <ArrowRight size={14} />
          </a>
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
    l = lessonOf(r.lesson),
    score = r.answers.filter((a, i) => correctPick(exercise(r, i), a)).length,
    completed = r.end === "complete",
    next = nextBite(s, Date.now()),
    today = Object.keys(s.days[dayCode(new Date())] ?? {}).length
  const landingTitle = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    landingTitle.current?.focus({ preventScroll: true })
  }, [])
  function coach() {
    askCoach({
      role: "instructor",
      title: b.title,
      task: taskOf(b.id),
      source: l.source,
      context:
        b.rule +
        "\n" +
        r.answers
          .map((a, i) => {
            const e = exercise(r, i)
            return (
              e.prompt +
              " The learner selected " +
              a.map((v) => e.tiles[v]).join(", ") +
              ". Correct: " +
              solution(r, i) +
              ". " +
              e.why
            )
          })
          .join("\n"),
      starter: "Give me a short counterexample that would change the decision.",
    })
  }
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
        {completed ? (score === 2 ? "Perfect flight" : "Lesson complete") : "Time to land"}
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
          {score === 2
            ? "This lesson is scheduled for spaced review."
            : "This lesson returns for review in ten minutes."}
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
          onClick={() => begin(s, update, completed ? next.id : b.id)}
        >
          {completed ? "Next minute lesson" : "Retry this lesson"} <ArrowRight size={16} />
        </button>
        <a className="quiet" href="#minute">
          Back to path
        </a>
      </div>
      <div className="minute-resources">
        <a href={"#task/" + b.id}>
          <BookOpen size={15} /> Full briefing
        </a>
        <button type="button" onClick={coach}>
          <Headphones size={15} /> Ask about this lesson
        </button>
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
        <a href="#minute" aria-label="Back to lesson path">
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
      <small className="exercise-label">
        {e.kind === "pick" ? "Choose one" : e.kind === "match" ? "Match the pairs" : "Tap in order"}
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
      ) : (
        <Answers
          key={r.key + "-" + step}
          r={r}
          step={step}
          submit={(a) => update((v) => respond(v, r.key, step, a, Date.now()))}
        />
      )}
    </section>
  )
}
