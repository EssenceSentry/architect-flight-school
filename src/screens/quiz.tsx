import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Clock3,
  Flag,
  ListChecks,
  PlaneLanding,
} from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { askCoach } from "@/lib/coach"
import { correct, domainNames, questionFor, type Session, tasks } from "@/lib/school"
import { missions } from "@/studio/catalog"

export function Evidence({ s, id }: { s: Session; id: string }) {
  const q = questionFor(id)
  const mission = missions.find((m) => m.task === q.task)
  return (
    <div className="feedback">
      <p className="kicker">
        {correct(s, id)
          ? "Correct decision"
          : s.choices[id]?.length
            ? "Revisit this decision"
            : "Unanswered"}
      </p>
      <h3>{q.title}</h3>
      {s.orders[id].map((idx, i) => (
        <div key={q.options[idx]} className="reason">
          <b>
            {String.fromCharCode(65 + i)} ·{" "}
            {q.correct.includes(idx) ? "Correct option" : "Alternative"}
            {s.choices[id]?.includes(idx) ? " · your choice" : ""}
          </b>
          <p>{q.reasons[idx]}</p>
        </div>
      ))}
      <a className="lesson-link" href={`#task/${q.task}/${q.lesson}`}>
        Study this decision · {tasks.find((t) => t.id === q.task)?.lessons[q.lesson].title} →
      </a>
      {mission && (
        <a className="lesson-link" href={`#studio/${mission.id}/0`}>
          Test the architecture in {mission.title} →
        </a>
      )}
      <a href={q.source} target="_blank" rel="noreferrer">
        AWS reference ↗
      </a>
    </div>
  )
}
export function Quiz({
  s,
  patch,
  grade,
  finish,
  now,
}: {
  s: Session
  patch: (v: Partial<Session>) => void
  grade: () => void
  finish: () => void
  now: number
}) {
  const [submit, setSubmit] = useState(false)
  const confirmation = useRef<HTMLElement>(null)
  useEffect(() => {
    if (submit) confirmation.current?.focus()
  }, [submit])
  const id = s.ids[s.index],
    q = questionFor(id),
    mock = s.mode === "Mock exam",
    locked = s.locked.includes(id),
    chosen = s.choices[id] ?? [],
    multi = q.correct.length > 1
  const unanswered = s.ids.filter(
    (k) => (s.choices[k]?.length ?? 0) !== questionFor(k).correct.length
  ).length
  const seconds = Math.max(0, Math.ceil((s.deadline - now) / 1000))
  function choose(i: number) {
    if (locked) return
    const a = multi ? (chosen.includes(i) ? chosen.filter((x) => x !== i) : [...chosen, i]) : [i]
    patch({ choices: { ...s.choices, [id]: a } })
  }
  const go = (i: number) => {
    patch({ index: i })
    window.scrollTo(0, 0)
    setSubmit(false)
  }
  return (
    <>
      <header className="page-intro">
        <p className="kicker">In flight · SAP-C03</p>
        <h1>{s.mode}</h1>
      </header>
      <div className="quiz-layout">
        <section className="paper question">
          <div className="split">
            <span className="kicker">
              Decision {s.index + 1} / {s.ids.length}
            </span>
            <span className="tag">{mock ? "Exam conditions" : domainNames[q.domain - 1]}</span>
          </div>
          <progress value={s.index + 1} max={s.ids.length} aria-label="Session position" />
          <h2>Architecture brief</h2>
          <div className="stem">{q.prompt}</div>
          <fieldset disabled={locked}>
            <legend>
              {multi ? `Select ${q.correct.length} responses` : "Select one response"}
            </legend>
            {s.orders[id].map((i, k) => (
              <label
                key={q.options[i]}
                className={`option ${chosen.includes(i) ? "selected" : ""}`}
              >
                <input
                  type={multi ? "checkbox" : "radio"}
                  name={id}
                  checked={chosen.includes(i)}
                  onChange={() => choose(i)}
                />
                <span>
                  <b className="letter">{String.fromCharCode(65 + k)}</b>
                  {q.options[i]}
                </span>
              </label>
            ))}
          </fieldset>
          <div className="actions">
            {!mock && !locked ? (
              <button
                type="button"
                className="primary"
                disabled={chosen.length !== q.correct.length}
                onClick={grade}
              >
                Check decision <Check size={16} />
              </button>
            ) : (
              <button
                type="button"
                className="primary"
                onClick={() =>
                  s.index < s.ids.length - 1 ? go(s.index + 1) : mock ? setSubmit(true) : finish()
                }
              >
                {s.index < s.ids.length - 1
                  ? "Next decision"
                  : mock
                    ? "Review submission"
                    : "Finish flight"}{" "}
                <ArrowRight size={16} />
              </button>
            )}
            {mock && (
              <button
                type="button"
                className="quiet"
                aria-pressed={s.flags.includes(id)}
                onClick={() =>
                  patch({
                    flags: s.flags.includes(id)
                      ? s.flags.filter((x) => x !== id)
                      : [...s.flags, id],
                  })
                }
              >
                <Flag size={16} />
                {s.flags.includes(id) ? "Flagged" : "Flag for review"}
              </button>
            )}
          </div>
          {multi && chosen.length > q.correct.length && (
            <p role="status">
              Deselect {chosen.length - q.correct.length} to complete this response.
            </p>
          )}
          {locked && (
            <div role="status">
              <Evidence s={s} id={id} />
            </div>
          )}
        </section>
        <aside className="paper side">
          <p className="kicker">{mock ? "Exam controls" : "Flight notes"}</p>
          {mock ? (
            <>
              <h3>
                <Clock3 size={18} /> {Math.floor(seconds / 3600)}h {Math.floor(seconds / 60) % 60}m{" "}
                {seconds % 60}s
              </h3>
              <p>
                {unanswered} incomplete · {s.flags.length} flagged
              </p>
              <div className="question-map">
                {s.ids.map((key, i) => (
                  <button
                    type="button"
                    key={key}
                    className={`${i === s.index ? "current" : ""} ${s.flags.includes(key) ? "flagged" : ""} ${s.choices[key]?.length ? "answered" : ""}`}
                    onClick={() => go(i)}
                    aria-label={`Question ${i + 1}${s.flags.includes(key) ? ", flagged" : ""}${s.choices[key]?.length ? ", answered" : ""}`}
                  >
                    {i + 1}
                  </button>
                ))}
              </div>
              <button type="button" className="quiet" onClick={() => setSubmit(true)}>
                Submit exam
              </button>
            </>
          ) : (
            <>
              <h3>Find the constraint</h3>
              <button
                className="quiet"
                type="button"
                onClick={() =>
                  askCoach({
                    role: "instructor",
                    title: locked ? q.title : "Architecture brief",
                    task: q.task,
                    source: q.source,
                    context:
                      q.prompt +
                      "\nOptions in presentation order:\n" +
                      s.orders[id]
                        .map((j, k) => String.fromCharCode(65 + k) + ". " + q.options[j])
                        .join("\n") +
                      (locked
                        ? "\nRecorded decision: " +
                          chosen.map((i) => q.options[i]).join(" / ") +
                          "\nAnswer rationale: " +
                          q.reasons.join(" ")
                        : "\nThe learner has not checked this decision. Give a hint without naming the right option."),
                    starter: locked
                      ? "Explain the tradeoff in my answer."
                      : "Give me a hint without revealing the answer.",
                  })
                }
              >
                {locked ? "Discuss this answer" : "Ask for a hint"}
              </button>
              <p>
                What must the design preserve? Look for the time limit, ownership boundary, or cost
                condition that rules out the closest alternative.
              </p>
              <p>Each checked answer updates your review schedule.</p>
            </>
          )}
          <a href="#deck" className="subtle">
            <ArrowLeft size={14} /> Return to flight deck
          </a>
        </aside>
      </div>
      {submit && (
        <section
          ref={confirmation}
          tabIndex={-1}
          className="paper confirm"
          aria-label="Confirm submission"
        >
          <h3>Submit this mock exam?</h3>
          <p>
            {unanswered} incomplete responses will be scored incorrect. The debrief unlocks after
            submission.
          </p>
          <div className="actions">
            <button type="button" className="primary" onClick={finish}>
              Submit and score
            </button>
            <button type="button" className="quiet" onClick={() => setSubmit(false)}>
              Keep working
            </button>
          </div>
        </section>
      )}
    </>
  )
}
export function Debrief({ s }: { s: Session }) {
  const [missOnly, setMissOnly] = useState(false)
  const n = s.ids.filter((id) => correct(s, id)).length,
    unseen = s.fresh.filter((id) => correct(s, id)).length
  const wrongTasks = [
    ...new Set(s.ids.filter((id) => !correct(s, id)).map((id) => questionFor(id).task)),
  ]
  return (
    <>
      <header className="page-intro">
        <p className="kicker">
          <PlaneLanding size={15} /> Flight complete
        </p>
        <h1>{s.mode} debrief</h1>
        <p>
          {s.mode === "Mock exam"
            ? "Raw practice results. AWS uses a scaled score and includes unscored questions. This simulator scores every item."
            : "Use the missed decisions to choose your next lesson."}
        </p>
      </header>
      <div className="metrics">
        <div>
          <small>Correct decisions</small>
          <strong>
            {n} / {s.ids.length}
          </strong>
        </div>
        <div>
          <small>Accuracy</small>
          <strong>{Math.round((100 * n) / s.ids.length)}%</strong>
        </div>
        <div>
          <small>First-seen correct</small>
          <strong>
            {unseen} / {s.fresh.length}
          </strong>
        </div>
      </div>
      <div className="paper">
        <h2>Next study stop</h2>
        {wrongTasks.length ? (
          wrongTasks.map((t) => (
            <a className="rowlink" key={t} href={`#task/${t}`}>
              <ListChecks size={17} />
              <b>{t}</b> {tasks.find((x) => x.id === t)?.title}
              <ChevronRight size={16} />
            </a>
          ))
        ) : (
          <p>You answered every item correctly. Try a fresh task or return for spaced review.</p>
        )}
        <a className="subtle" href="#deck">
          Back to flight deck →
        </a>
      </div>
      <div className="section-line">
        <h2>Decision review</h2>
        <label>
          <input
            type="checkbox"
            checked={missOnly}
            onChange={(e) => setMissOnly(e.target.checked)}
          />{" "}
          Missed only
        </label>
      </div>
      {s.ids
        .filter((id) => !missOnly || !correct(s, id))
        .map((id) => {
          const q = questionFor(id)
          return (
            <details key={id} className="paper decision">
              <summary>
                {correct(s, id) ? "✓" : "×"} · {q.title}
              </summary>
              <p className="stem">{q.prompt}</p>
              {s.orders[id].map((idx, i) => (
                <p key={q.options[idx]}>
                  <b>{String.fromCharCode(65 + i)}.</b> {q.options[idx]}
                </p>
              ))}
              <Evidence s={s} id={id} />
            </details>
          )
        })}
    </>
  )
}
