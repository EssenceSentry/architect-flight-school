import {
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  BookOpen,
  Check,
  ChevronRight,
  ExternalLink,
  Search,
} from "lucide-react"
import { useState } from "react"
import { askCoach } from "@/lib/coach"
import { domainNames, guide, type Profile, type Task, tasks, weights } from "@/lib/school"
export function Curriculum({ p, domain }: { p: Profile; domain: number }) {
  const [query, setQuery] = useState("")
  const matches = tasks.filter(
    (t) =>
      (!domain || Number(t.id[0]) === domain) &&
      [t.id, t.title, ...t.lessons.flatMap((l) => [l.title, l.body, ...l.skills])]
        .join(" ")
        .toLowerCase()
        .includes(query.trim().toLowerCase())
  )
  return (
    <>
      <header className="page-intro">
        <p className="kicker">SAP-C03 syllabus</p>
        <h1>Field manual</h1>
        <p>Find the design decision you need, read the briefing, then fly a task drill.</p>
      </header>
      <div className="filters">
        <label className="search">
          <Search size={17} />
          <input
            type="search"
            aria-label="Search lessons, services, or skill IDs"
            placeholder="Search lessons, services, or skill IDs"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </label>
        <label>
          Domain{" "}
          <select
            aria-label="Filter by domain"
            value={domain}
            onChange={(e) => {
              location.hash = e.target.value === "0" ? "manual" : `manual/${e.target.value}`
            }}
          >
            <option value="0">All five domains</option>
            {domainNames.map((v, i) => (
              <option key={v} value={i + 1}>
                {i + 1} · {v}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="section-line">
        <p>
          {matches.length} of {tasks.length} tasks
        </p>
        <a href={guide} target="_blank" rel="noreferrer">
          AWS exam guide <ExternalLink size={14} />
        </a>
      </div>
      {domainNames.map((d, i) => {
        const subset = matches.filter((t) => Number(t.id[0]) === i + 1)
        return (
          subset.length > 0 && (
            <section className="paper course" key={d}>
              <p className="kicker">
                Domain 0{i + 1} · {weights[i]}% of scored content
              </p>
              <h2>{d}</h2>
              {subset.map((t) => (
                <a className="course-row" key={t.id} href={`#task/${t.id}`}>
                  <span className="task-code">{t.id}</span>
                  <div>
                    <strong>{t.title}</strong>
                    <small>
                      {t.lessons.length} briefings · {t.questions.length} practice decisions
                      {p.read.some((id) => id.startsWith(`${t.id}/`))
                        ? ` · ${p.read.filter((id) => id.startsWith(`${t.id}/`)).length} read`
                        : ""}
                    </small>
                    {query.trim() && (
                      <small>
                        {t.lessons
                          .filter((l) =>
                            [l.title, l.body, ...l.skills]
                              .join(" ")
                              .toLowerCase()
                              .includes(query.trim().toLowerCase())
                          )
                          .map((l) => l.title)
                          .slice(0, 2)
                          .join(" · ")}
                      </small>
                    )}
                  </div>
                  <ChevronRight size={18} />
                </a>
              ))}
            </section>
          )
        )
      })}
      {!matches.length && (
        <div className="paper">
          <h2>No matching tasks</h2>
          <button
            type="button"
            className="quiet"
            onClick={() => {
              setQuery("")
              location.hash = "manual"
            }}
          >
            Clear filters
          </button>
        </div>
      )}
      <a
        className="rowlink paper"
        href="https://essencesentry.github.io/aws-lab/"
        target="_blank"
        rel="noreferrer"
      >
        <BookOpen size={18} />
        <span>
          <strong>Waypoint practice archive</strong>
          <small>Your earlier SAP-C02 collection · 391 additional questions</small>
        </span>
        <ExternalLink size={16} />
      </a>
    </>
  )
}
export function TaskReader({
  t,
  p,
  mark,
  drill,
  initialIndex,
}: {
  t: Task
  initialIndex?: number
  p: Profile
  mark: (key: string) => void
  drill: () => void
}) {
  const first = t.lessons.findIndex((_, i) => !p.read.includes(`${t.id}/${i}`))
  const [index, setIndex] = useState(
    initialIndex !== undefined && Number.isInteger(initialIndex) && t.lessons[initialIndex]
      ? initialIndex
      : Math.max(0, first)
  )
  const l = t.lessons[index],
    key = `${t.id}/${index}`,
    read = p.read.includes(key)
  function go(i: number) {
    setIndex(i)
    window.scrollTo(0, 0)
  }
  return (
    <>
      <a className="subtle" href={`#manual/${t.id[0]}`}>
        <ArrowLeft size={15} /> {domainNames[Number(t.id[0]) - 1]}
      </a>
      <header className="page-intro">
        <p className="kicker">Task {t.id}</p>
        <h1>{t.title}</h1>
      </header>
      <div className="reader-layout">
        <aside className="paper toc">
          <p className="kicker">Briefings</p>
          {t.lessons.map((lesson, i) => (
            <button
              type="button"
              key={lesson.title}
              aria-current={i === index ? "step" : undefined}
              className={i === index ? "picked" : ""}
              onClick={() => go(i)}
            >
              <span>
                {p.read.includes(`${t.id}/${i}`) ? (
                  <Check size={15} />
                ) : (
                  String(i + 1).padStart(2, "0")
                )}
              </span>
              {lesson.title}
            </button>
          ))}
        </aside>
        <article className="paper reader">
          <p className="kicker">
            Briefing {index + 1} / {t.lessons.length} · Skill {l.skills.join(", ")}
          </p>
          <h2>{l.title}</h2>
          {l.body.split(/\n\s*\n/).map((line) => (
            <p key={line}>{line}</p>
          ))}
          <button
            type="button"
            className="quiet"
            onClick={() =>
              askCoach({
                role: "instructor",
                title: l.title,
                task: t.id,
                source: l.source,
                context: l.body,
                starter: l.recall,
              })
            }
          >
            Discuss this briefing
          </button>
          <a href={l.source} target="_blank" rel="noreferrer">
            Read the AWS reference <ExternalLink size={14} />
          </a>
          <div className="actions">
            <button type="button" className="quiet" onClick={() => mark(key)}>
              <BookmarkCheck size={16} />
              {read ? "Marked as read" : "Mark as read"}
            </button>
            <a className="quiet" href={"#minute/" + key}>
              Practice in one minute
            </a>
            <button
              type="button"
              className="primary"
              onClick={() => {
                if (!read) mark(key)
                if (index < t.lessons.length - 1) go(index + 1)
                else drill()
              }}
            >
              {index < t.lessons.length - 1 ? "Read next" : "Start task drill"}{" "}
              <ArrowRight size={16} />
            </button>
          </div>
          <button type="button" className="subtle" onClick={drill}>
            Practice this task now →
          </button>
        </article>
      </div>
    </>
  )
}
