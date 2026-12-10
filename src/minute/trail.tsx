import {
  ArrowLeft,
  ArrowRight,
  Check,
  ChevronRight,
  Flag,
  LockKeyhole,
  MapPin,
  Play,
} from "lucide-react"
import { chapterOf, chapters, course, flightById, flightIndex } from "../course/catalog"
import { type Foundation, foundationByName, lessonServices } from "../course/service-foundations"
import type { Flight } from "../course/types"
import { isReading } from "../course/types"
import { flightFor, frontier, type Minutes } from "./model"
import "./trail.css"

export const completed = (s: Minutes, id: string) => !!(s.studied?.[id] || s.cards[id])
export const pathHref = (id: string) => "#path?" + new URLSearchParams({ lesson: id })
export const reviewHref = (id: string, service?: string) =>
  "#revisit?" + new URLSearchParams(service ? { lesson: id, service } : { lesson: id })

export function reviewDestination(hash: string, s: Minutes) {
  if (!hash.startsWith("#revisit?")) return
  const params = new URLSearchParams(hash.slice(9))
  const id = params.get("lesson") ?? ""
  if (!flightById.has(id)) return
  const name = params.get("service")
  if (name) {
    const service = foundationByName.get(name)
    if (service && s.introduced?.[name] && (completed(s, id) || s.run?.lesson === id))
      return { id, service }
    return
  }
  if (completed(s, id)) return { id, service: undefined }
}
export type ReviewContext = { saved: Minutes; service?: Foundation }
const pageSize = 6
const bends = [0, 24, 48, 24]

export function LessonTrail({
  s,
  target,
  start,
}: {
  s: Minutes
  target?: string
  start: () => void
}) {
  const at = frontier(s),
    done = at === course.length
  const current = course[Math.min(at, course.length - 1)]
  const selected = flightById.get(target ?? "") ?? current
  const chapter = chapters.find((c) => c.id === chapterOf(selected))!
  const flights = chapter.flights
  const first = Math.floor(flights.findIndex((f) => f.id === selected.id) / pageSize) * pageSize
  const chapterIndex = chapters.indexOf(chapter)
  const totalDone = course.filter((f) => completed(s, f.id)).length
  const chapterDone = flights.filter((f) => completed(s, f.id)).length
  const active = s.run?.lesson === current.id && !s.run.end
  const action = active ? "Resume minute lesson" : "Start minute lesson"
  const visible = flights.slice(first, first + pageSize)
  const previous = flights[first - 1] ?? chapters[chapterIndex - 1]?.flights.at(-1)
  const next = flights[first + pageSize] ?? chapters[chapterIndex + 1]?.flights[0]
  const terms = lessonServices(
    active ? flightFor(s.run!) : current,
    !isReading(current) || !!(active && s.run?.practice)
  )
  return (
    <>
      <header className="trail-heading">
        <div>
          <p className="kicker">AWS Solutions Architect · Professional</p>
          <h1>Your lesson path</h1>
        </div>
        <div className="trail-total">
          <strong>
            {totalDone} / {course.length}
          </strong>{" "}
          lessons completed
          <progress aria-label="Lessons completed" value={totalDone} max={course.length} />
        </div>
      </header>
      {done && <h2>You finished the path</h2>}
      <section className="paper trail" aria-label="Lesson map">
        <header className="trail-chapter">
          <div>
            <p className="kicker">
              <Flag size={15} /> Chapter {chapterIndex + 1} of {chapters.length}
            </p>
            <h2>{chapter.title}</h2>
            <small>
              {chapterDone} completed · {flights.length - chapterDone} remaining
            </small>
          </div>
          <div className="trail-picker">
            <label htmlFor="trail-chapter">Explore chapters</label>
            <select
              id="trail-chapter"
              value={chapter.id}
              onChange={(e) => {
                const c = chapters.find((c) => c.id === e.target.value)!
                location.hash = pathHref(c.id === chapterOf(current) ? current.id : c.flights[0].id)
              }}
            >
              {chapters.map((c, i) => (
                <option key={c.id} value={c.id}>
                  {i + 1}. {c.title}
                </option>
              ))}
            </select>
          </div>
        </header>
        {!visible.includes(current) && (
          <a className="trail-place" href={pathHref(current.id)}>
            <MapPin size={16} />
            My place · Lesson {at + Number(!done)}
          </a>
        )}
        <ol className="trail-stops" start={flightIndex.get(visible[0].id)! + 1}>
          {visible.map((f, i) => {
            const number = flightIndex.get(f.id)! + 1,
              finished = completed(s, f.id),
              here = !finished && current.id === f.id
            const status = finished ? "complete" : here ? "current" : "locked"
            const bend = (first + i) % bends.length
            const x = bends[bend],
              y = bends[(bend + 1) % bends.length]
            const label = finished
              ? s.demonstrations?.[f.id] && !s.cards[f.id]
                ? "Demonstration viewed · Revisit"
                : "Completed · Revisit"
              : here
                ? "Your next lesson"
                : "Upcoming · Locked"
            const contents = (
              <>
                <span className="trail-medal" aria-hidden="true">
                  {finished ? <Check /> : here ? <Play fill="currentColor" /> : <LockKeyhole />}
                </span>
                <span className="trail-caption">
                  <small>
                    Lesson {number} · {label}
                  </small>
                  <strong>{f.title}</strong>
                  {here && (
                    <span className="trail-launch">
                      {action}
                      <ArrowRight size={15} />
                    </span>
                  )}
                </span>
              </>
            )
            return (
              <li
                key={f.id}
                className={"trail-stop trail-" + status + " trail-bend-" + bend}
                aria-current={here ? "step" : undefined}
              >
                {i < visible.length - 1 && (
                  <svg
                    className="trail-wire"
                    viewBox="0 0 100 100"
                    preserveAspectRatio="none"
                    aria-hidden="true"
                  >
                    <path
                      d={`M ${23 + x} 0 C ${23 + x} 55 ${23 + y} 45 ${23 + y} 100`}
                      vectorEffect="non-scaling-stroke"
                    />
                  </svg>
                )}
                {finished ? (
                  <a
                    className="trail-row"
                    href={reviewHref(f.id)}
                    aria-label={`Revisit lesson ${number} · ${f.title}`}
                  >
                    {contents}
                    <ChevronRight size={16} />
                  </a>
                ) : here ? (
                  <button
                    className="trail-row"
                    type="button"
                    aria-label={action}
                    aria-describedby="current-lesson-name"
                    onClick={start}
                  >
                    {contents}
                  </button>
                ) : (
                  <div className="trail-row">{contents}</div>
                )}
                {here && (
                  <div className="trail-services">
                    <span id="current-lesson-name" className="sr-only">
                      {f.title}
                    </span>
                    {terms
                      .filter(
                        (t) =>
                          !s.introduced?.[t.name] ||
                          (active && s.introduced[t.name] >= s.run!.began)
                      )
                      .map((t) =>
                        s.introduced?.[t.name] ? (
                          <a key={t.name} href={reviewHref(f.id, t.name)}>
                            <Check size={13} />
                            {t.name}
                          </a>
                        ) : (
                          <span key={t.name}>{t.name}</span>
                        )
                      )}
                  </div>
                )}
              </li>
            )
          })}
        </ol>
        <nav className="trail-pages" aria-label="Browse lesson map">
          {previous ? (
            <a href={pathHref(previous.id)} aria-label="Earlier lessons">
              <ArrowLeft size={18} />
              <span>Earlier</span>
            </a>
          ) : (
            <span />
          )}
          <small>
            Lessons {flightIndex.get(visible[0].id)! + 1}–{flightIndex.get(visible.at(-1)!.id)! + 1}
          </small>
          {next ? (
            <a href={pathHref(next.id)} aria-label="Later lessons">
              <span>Later</span>
              <ArrowRight size={18} />
            </a>
          ) : (
            <span />
          )}
        </nav>
      </section>
    </>
  )
}

export function LessonNavigation({
  s,
  id,
  previousService,
  review,
}: {
  s: Minutes
  id: string
  previousService?: Foundation
  review?: ReviewContext
}) {
  const saved = review?.saved ?? s,
    previous = course[flightIndex.get(id)! - 1]
  return (
    <nav className="lesson-navigation" aria-label="Lesson navigation">
      <a href={pathHref(id)} aria-label="Back to lesson path">
        <MapPin size={16} />
        Lesson path
      </a>
      {previous && completed(saved, previous.id) && (
        <a href={reviewHref(previous.id)}>
          <ArrowLeft size={16} />
          Previous lesson
        </a>
      )}
      {previousService && (
        <a href={reviewHref(id, previousService.name)}>
          <ArrowLeft size={16} />
          Previous card
        </a>
      )}
      {review && saved.run && !saved.run.end && (
        <a className="resume-learning" href="#minute/play">
          Resume learning
          <ArrowRight size={16} />
        </a>
      )}
    </nav>
  )
}
export function followingLesson(s: Minutes, f: Flight) {
  const next = course[flightIndex.get(f.id)! + 1]
  if (next && completed(s, next.id)) return reviewHref(next.id)
  if (next && s.run?.lesson === next.id && !s.run.end) return "#minute/play"
  return next ? pathHref(next.id) : pathHref(f.id)
}
