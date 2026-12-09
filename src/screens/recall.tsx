import { ArrowRight, BookOpen, FlipHorizontal2, RotateCcw } from "lucide-react"
import { useState } from "react"
import { type Profile, shuffle, tasks } from "@/lib/school"

const all = tasks.flatMap((t) =>
  t.lessons.map((lesson, index) => ({ lesson, index, t, key: `${t.id}/${index}` }))
)
function draw(p: Profile) {
  const now = Date.now(),
    recalls = p.recalls ?? {}
  const available = shuffle(all).filter((c) => !recalls[c.key] || recalls[c.key].due <= now)
  return available
    .sort((a, b) => {
      const rank = (key: string) => (recalls[key] ? 0 : p.read.includes(key) ? 1 : 2)
      return rank(a.key) - rank(b.key)
    })
    .slice(0, 5)
}
export function Recall({ p, rate }: { p: Profile; rate: (key: string, ok: boolean) => void }) {
  const [cards, setCards] = useState(() => draw(p)),
    [index, setIndex] = useState(0),
    [open, setOpen] = useState(false),
    [wins, setWins] = useState(0)
  const card = cards[index]
  function advance(ok: boolean) {
    rate(card.key, ok)
    setWins((n) => n + Number(ok))
    setIndex((n) => n + 1)
    setOpen(false)
    window.scrollTo(0, 0)
  }
  return (
    <>
      <header className="page-intro">
        <p className="kicker">Retrieval practice</p>
        <h1>Radio check</h1>
        <p>
          Say your design out loud before revealing the briefing. Rate whether you could explain the
          deciding constraint.
        </p>
      </header>
      {card ? (
        <article className="paper reader" key={card.key}>
          <p className="kicker">
            Recall {index + 1} / {cards.length} · Skill {card.lesson.skills.join(", ")}
          </p>
          <h2>{card.lesson.recall}</h2>
          {open ? (
            <>
              <div className="feedback">
                <p className="kicker">Compare your explanation</p>
                {card.lesson.body.split(/\n\s*\n/).map((line) => (
                  <p key={line}>{line}</p>
                ))}
                <a href={card.lesson.source} target="_blank" rel="noreferrer">
                  Read AWS reference ↗
                </a>
              </div>
              <div className="actions">
                <button type="button" className="quiet" onClick={() => advance(false)}>
                  <RotateCcw size={16} /> Again in 10 min
                </button>
                <button type="button" className="primary" onClick={() => advance(true)}>
                  Recalled it <ArrowRight size={16} />
                </button>
              </div>
            </>
          ) : (
            <button type="button" className="primary" onClick={() => setOpen(true)}>
              <FlipHorizontal2 size={17} /> Reveal briefing
            </button>
          )}
        </article>
      ) : (
        <article className="paper">
          <p className="kicker">Radio check complete</p>
          <h2>
            {cards.length ? `${wins} of ${cards.length} recalled` : "All briefings are scheduled"}
          </h2>
          <p>
            Self-rated recall is tracked separately from scored practice. Misses return in ten
            minutes. A successful recall returns after one, three, seven, fourteen, then thirty
            days.
          </p>
          <div className="actions">
            {draw(p).length > 0 && (
              <button
                type="button"
                className="primary"
                onClick={() => {
                  setCards(draw(p))
                  setIndex(0)
                  setWins(0)
                }}
              >
                Draw another set <ArrowRight size={16} />
              </button>
            )}
            <a className="quiet" href="#manual">
              <BookOpen size={16} /> Field manual
            </a>
          </div>
        </article>
      )}
    </>
  )
}
