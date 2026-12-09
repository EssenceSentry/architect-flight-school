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
  Trophy,
  Zap,
} from "lucide-react"
import { useEffect, useRef, useState } from "react"
import planeArt from "@/flight-deck.webp"
import { dayCode } from "@/tower/dates"
import { chapterOf, chapters, course, flightIndex } from "../course/catalog"
import { Instrument, Radio, Readout } from "../course/instruments"
import { LessonPlate } from "../illustrations/lesson-plate"
import { evidenceFor, TicketBench } from "../journey/bench"
import { campaignById } from "../journey/campaign"
import { ExperimentTrace, MemoryPanel, Readiness, SequenceLabel, StoryMap } from "../journey/panels"
import {
  advance,
  biteById,
  correctPick,
  exercise,
  flightFor,
  frontier,
  isUnlocked,
  launchFlight,
  type Minutes,
  nextBite,
  type RadioLine,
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
  if (s.run && !s.run.end) {
    if (s.run.lesson === id) {
      navigate()
      return
    }
    if (!window.confirm("Start a different lesson? Your current unfinished attempt will end."))
      return
  }
  if (!isUnlocked(s, id)) return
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
  const active = s.run?.lesson === next.id && !s.run.end
  const position = chapter.flights.findIndex((f) => f.id === next.id)
  return (
    <>
      <header className="minute-head">
        <div>
          <p className="kicker">
            <Plane size={16} /> AWS Certified Solutions Architect – Professional
          </p>
          <h1>Your lesson path</h1>
          <p>
            About a minute per lesson. Take your time, ask questions, and master both decisions to
            advance.
          </p>
        </div>
        <MinuteStats s={s} />
      </header>
      {s.run && !s.run.end && s.run.lesson !== next.id && (
        <button type="button" className="quiet" onClick={navigate}>
          Resume {biteById.get(s.run.lesson)?.title}
        </button>
      )}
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
      <Readiness s={s} />
      <MemoryPanel s={s} update={update} />
      <StoryMap s={s} />
    </>
  )
}
function tutorProps(s: Minutes, r: Run, update: Props["update"]) {
  const f = flightFor(r),
    all = Object.entries(s.memory ?? {}).filter(([, m]) => m.at > (s.forgotten ?? 0))
  const relevant = all
    .sort((a, b) => Number(b[0] === f.anchor) - Number(a[0] === f.anchor) || b[1].at - a[1].at)
    .slice(0, 2)
  const memory = relevant.length
    ? "Earlier learning observations. Distinguish the learner’s stated reasoning from their selected answer. Ask a specific follow-up about a relevant failure boundary or tradeoff. " +
      relevant
        .map(([, m]) =>
          [
            m.question,
            "Selected " + m.choice,
            m.thought ? "Learner explained: " + m.thought : "",
            m.asked ? "Learner asked: " + m.asked : "",
            m.why,
          ]
            .filter(Boolean)
            .join(" ")
        )
        .join("\n")
    : ""
  return {
    lines: r.lines,
    memory,
    remember: (lines: RadioLine[]) =>
      update((v) => {
        if (v.run?.key !== r.key) return v
        const asked = lines.filter((l) => l.role === "user").at(-1)?.content
        if (!asked || (v.forgotten ?? 0) > (s.forgotten ?? 0))
          return { ...v, run: { ...v.run, lines } }
        const step = Number(r.second),
          e = exercise(r, step),
          existing = v.memory?.[f.anchor]
        const note = existing ?? {
          lesson: f.id,
          step,
          question: e.prompt,
          choice: r.answers[step]?.map((i) => e.tiles[i]).join(" → ") ?? "Pending",
          thought: r.thought ?? "",
          why: e.why,
        }
        return {
          ...v,
          run: { ...v.run, lines },
          memory: { ...v.memory, [f.anchor]: { ...note, at: Date.now(), asked } },
        }
      }),
    markHelp: () =>
      update((v) => {
        const run = v.run
        if (!run || run.key !== r.key || run.end || run.answers.length >= 2) return v
        const helped = [...(run.helped ?? [false, false])]
        if (helped[run.answers.length]) return v
        helped[run.answers.length] = true
        return { ...v, run: { ...run, helped } }
      }),
  }
}
function Prediction({ r }: { r: Run }) {
  const f = flightFor(r),
    p = r.forecast
  if (!p || !f.lab) return null
  const expected = f.lab.observe(p.guess),
    actual = f.lab.observe(p.choice)
  const divergence = actual.trace?.findIndex((v, i) => v !== expected.trace?.[i]) ?? -1
  return (
    <div className="journey-strip">
      <strong>{p.guess === p.choice ? "Prediction matched" : "Prediction differed"}</strong>
      <span>You predicted · {expected.reading}</span>
      {p.guess !== p.choice && (
        <small>
          {divergence >= 0 ? "First different sample: " + (divergence + 1) + ". " : ""}
          {actual.why}
        </small>
      )}
    </div>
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
  const b = flightFor(r),
    score = r.answers.filter((a, i) => correctPick(exercise(r, i), a)).length,
    next = nextBite(s, Date.now()),
    today = Object.keys(s.days[dayCode(new Date())] ?? {}).length
  const landingTitle = useRef<HTMLHeadingElement>(null)
  useEffect(() => {
    landingTitle.current?.focus({ preventScroll: true })
  }, [])
  return (
    <section className="paper minute-player landing">
      <span className="flight-emblem">
        {score === 2 ? <Trophy size={34} /> : <Flag size={34} />}
      </span>
      <p className="kicker">Flight complete</p>
      <h1 ref={landingTitle} tabIndex={-1}>
        {score === 2 ? "Perfect flight" : "Try this flight again"}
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
      </div>
      <p>
        {today >= s.dailyGoal
          ? "Daily goal reached."
          : today + " of " + s.dailyGoal + " daily lessons complete."}{" "}
        {score === 2 ? "Both decisions mastered." : "Get both decisions right to advance."}
      </p>
      <SequenceLabel r={r} s={s} />
      <LessonPlate key={r.key} flight={b} reveal />
      <Prediction r={r} />
      {b.category === "Ticketing lab" && <TicketBench r={r} update={update} />}
      {campaignById.get(r.lesson)?.experiment && (
        <ExperimentTrace
          kind={campaignById.get(r.lesson)!.experiment!}
          revised={r.answers[1]?.[0] === 0}
          compare
        />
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
            if (score === 2 && frontier(s) === course.length) location.hash = "path"
            else begin(s, update, score === 2 || !isUnlocked(s, r.lesson) ? next.id : r.lesson)
          }}
        >
          {score === 2
            ? frontier(s) === course.length
              ? "View earned wings"
              : "Next minute lesson"
            : isUnlocked(s, r.lesson)
              ? "Retry this lesson"
              : "Continue on the path"}{" "}
          <ArrowRight size={16} />
        </button>
        <a className="quiet" href="#path">
          Back to path
        </a>
      </div>
      <Radio
        {...tutorProps(s, r, update)}
        session={r.key}
        flight={b}
        reading={
          b.category === "Ticketing lab"
            ? evidenceFor(r)
            : b.lab && r.answers[0]
              ? b.lab.observe(r.answers[0][0]).reading
              : ""
        }
        decision={r.answers
          .map(
            (a, i) =>
              exercise(r, i).prompt +
              " Selected: " +
              a.map((k) => exercise(r, i).tiles[k]).join(", ") +
              ". " +
              exercise(r, i).why
          )
          .join("\n")}
      />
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
    heading = useRef<HTMLHeadingElement>(null),
    phase = r ? (r.end ?? (r.second ? "second" : r.answers.length ? "feedback" : "first")) : "none"
  useEffect(() => {
    if (phase) heading.current?.focus({ preventScroll: true })
  }, [phase])
  if (!r) return <MinutePath s={s} update={update} />
  if (r.end) return <Landing key={r.key} r={r} s={s} update={update} />
  const b = flightFor(r),
    step = Number(r.second),
    e = exercise(r, step),
    feedback = r.answers.length > step
  return (
    <section className="minute-player paper">
      <div className="player-top">
        <a href="#path" aria-label="Back to lesson path">
          <ArrowLeft size={19} />
        </a>
        <progress aria-label="Decisions answered" max={2} value={r.answers.length} />
      </div>
      <p className="kicker">
        <Plane size={15} /> {b.title} · {step + 1} of 2
      </p>
      <SequenceLabel r={r} s={s} />
      {!step && (
        <div className="bite-rule">
          <Layers3 size={20} />
          <p>{b.rule}</p>
        </div>
      )}
      {r.lesson !== "backstage/memory" && (
        <LessonPlate
          key={r.key}
          flight={b}
          reveal={!r.variant && ["Concept", "Field lesson", "Walkthrough"].includes(b.category)}
          onHint={() =>
            update((v) => {
              const current = v.run
              if (!current || current.key !== r.key || current.end) return v
              const helped = [
                current.answers.length === 0 || !!current.helped?.[0],
                current.answers.length < 2 || !!current.helped?.[1],
              ]
              return { ...v, run: { ...current, helped } }
            })
          }
        />
      )}
      {r.answers[0] && campaignById.get(r.lesson)?.experiment && (
        <div className="journey-strip">
          <strong>{r.answers[0][0] === 0 ? "Prediction matched" : "Prediction differed"}</strong>
          <span>You predicted · {exercise(r, 0).tiles[r.answers[0][0]]}</span>
          <small>{b.checks[0].why}</small>
        </div>
      )}
      {r.answers[0] && campaignById.get(r.lesson)?.experiment && (
        <ExperimentTrace kind={campaignById.get(r.lesson)!.experiment!} revised={false} />
      )}
      {r.answers[0] && <Prediction r={r} />}
      {b.lab && r.answers[0] && <Readout result={b.lab.observe(r.answers[0][0])} />}
      <small className="exercise-label">
        {b.category === "Ticketing lab" && !step
          ? "Campaign decision"
          : b.lab && !step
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
      {b.category === "Ticketing lab" && <TicketBench r={r} update={update} />}
      {!feedback && (
        <details className="journey-fold">
          <summary>Explain your reasoning</summary>
          <label>
            Which constraint decided it?
            <textarea
              value={r.thought ?? ""}
              maxLength={600}
              onChange={(ev) => {
                const thought = ev.target.value
                update((v) => (v.run?.key === r.key ? { ...v, run: { ...v.run, thought } } : v))
              }}
            />
          </label>
        </details>
      )}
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
      ) : b.category === "Ticketing lab" &&
        (step === 0 ||
          (r.lesson === "backstage/crossover" && r.bench?.cursor !== 40)) ? null : b.lab &&
        step === 0 ? (
        <Instrument
          lab={b.lab}
          order={tileOrder(r, 0)}
          submit={(i, guess) =>
            update((v) =>
              v.run?.key === r.key
                ? respond(
                    { ...v, run: { ...v.run, forecast: { choice: i, guess } } },
                    r.key,
                    0,
                    [i],
                    Date.now()
                  )
                : v
            )
          }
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
        {...tutorProps(s, r, update)}
        key={r.key}
        session={r.key}
        flight={b}
        decision={[
          e.prompt,
          ...tileOrder(r, step).map((i) => e.tiles[i]),
          r.answers[0] ? "First choice: " + exercise(r, 0).tiles[r.answers[0][0]] : "",
        ]
          .filter(Boolean)
          .join(" · ")}
        reading={
          b.category === "Ticketing lab"
            ? evidenceFor(r)
            : b.lab && r.answers[0]
              ? b.lab.observe(r.answers[0][0]).reading
              : ""
        }
      />
    </section>
  )
}
