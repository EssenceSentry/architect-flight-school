import {
  ArrowLeft,
  ArrowRight,
  ClipboardCheck,
  FileText,
  Headphones,
  MessageCircle,
} from "lucide-react"
import { useState } from "react"
import { askCoach } from "@/lib/coach"
import { caseKey, type FlightRecord, missions, type Trial } from "./catalog"
import type { Mission } from "./model"

const openings: Record<string, string> = {
  dispatch:
    "The airport is taking diverted flights tonight. Scanner events can pile up before a gate update reaches passengers. Operations wants a design it can afford to keep running.",
  briefing:
    "Our handheld reader answers staff questions from carrier handbooks. Sometimes it quotes a policy that belongs to another airline or an earlier revision.",
  manifest:
    "A charter operator needs access to encrypted manifests during a handoff. Our carrier teams share infrastructure but have different data owners.",
  edge: "A schedule change can send thousands of people to the departure board in minutes. Finance is asking about origin traffic, and passengers have reported inconsistent boards.",
  storm:
    "Our booking service has to reopen after a regional outage. Sales and operations disagree about how much standby capacity to keep ready.",
  cutover:
    "Our busiest market day is approaching. We need to move the bookings database while new reservations continue to arrive.",
  canary:
    "The deployment team keeps interrupting releases. Some alarms caught real defects, while others fired during a harmless warm-up.",
}
export function Checkride({
  m,
  record,
  save,
}: {
  m: Mission
  record: FlightRecord
  save: (key: string, trial: Trial) => void
}) {
  const c = m.contracts[1],
    key = caseKey(m.id, 1)
  const last = record[key]?.filter((r) => r.defense).at(-1)
  const [notes, setNotes] = useState(""),
    [proposal, setProposal] = useState(""),
    [config, setConfig] = useState([0, 0, 0]),
    [signed, setSigned] = useState<Trial | null>(null),
    [read, setRead] = useState(false)
  const evidence = signed ? m.simulate(signed.config, 1) : null
  function interview() {
    askCoach({
      role: "customer",
      title: c.title + " · interview",
      context:
        openings[m.id] +
        "\nCustomer's private acceptance criteria: " +
        c.brief +
        "\nInterview facts: " +
        c.client +
        ". " +
        m.assumptions,
      starter: "Who is affected, and what measurable result would make this successful?",
    })
  }
  function sign() {
    const r = {
      config: [...config],
      prediction: proposal.trim(),
      at: Date.now(),
      defense: notes.trim(),
    }
    save(key, r)
    setSigned(r)
  }
  return (
    <>
      <a className="subtle" href="#studio">
        <ArrowLeft size={15} /> Architecture studio
      </a>
      <header className="page-intro">
        <p className="kicker">
          <ClipboardCheck size={16} /> Client checkride
        </p>
        <h1>Win the design review</h1>
        <p>
          Discover the acceptance criteria, commit to a design, and see how it performs against the
          customer's workload.
        </p>
      </header>
      <label className="client-pick">
        Customer engagement{" "}
        <select
          value={m.id}
          onChange={(e) => {
            location.hash = "checkride/" + e.target.value
          }}
        >
          {missions.map((m) => (
            <option key={m.id} value={m.id}>
              {m.title}
            </option>
          ))}
        </select>
      </label>
      <div className="checkride-grid">
        <section className="paper">
          <p className="kicker">
            <MessageCircle size={15} /> Customer introduction
          </p>
          <h2>{m.title}</h2>
          <blockquote>{openings[m.id]}</blockquote>
          <div className="actions">
            <button type="button" className="primary" onClick={interview}>
              <Headphones size={16} /> Interview service owner
            </button>
            <button type="button" className="quiet" onClick={() => setRead(!read)}>
              {read ? "Close written brief" : "Read written brief"}
            </button>
          </div>
          {read && (
            <div className="feedback">
              <p>{c.client}</p>
              <p>{c.brief}</p>
            </div>
          )}
          {last?.defense && !signed && (
            <details>
              <summary>Previous design memo</summary>
              <p>{last.defense}</p>
              <p>{last.prediction}</p>
            </details>
          )}
        </section>
        <section className="paper controls">
          <p className="kicker">
            <FileText size={15} /> Your proposal
          </p>
          <h2>Architect's memo</h2>
          <label>
            Acceptance criteria
            <textarea
              maxLength={500}
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              disabled={!!signed}
              placeholder="Capture the customer's thresholds and priorities."
            />
          </label>
          {m.controls.map((o, i) => (
            <label key={o.label}>
              {o.label}
              <select
                disabled={!!signed}
                value={config[i]}
                onChange={(e) =>
                  setConfig(config.map((v, j) => (j === i ? Number(e.target.value) : v)))
                }
              >
                {o.options.map((x, k) => (
                  <option key={x} value={k}>
                    {x}
                  </option>
                ))}
              </select>
            </label>
          ))}
          <label>
            Design rationale
            <textarea
              maxLength={500}
              value={proposal}
              onChange={(e) => setProposal(e.target.value)}
              disabled={!!signed}
              placeholder="Explain the tradeoff and predict the outcome."
            />
          </label>
          {!signed && (
            <button
              type="button"
              className="primary"
              disabled={!notes.trim() || !proposal.trim()}
              onClick={sign}
            >
              Submit design for testing <ArrowRight size={15} />
            </button>
          )}
        </section>
      </div>
      {evidence && signed && (
        <section className="paper">
          <p className="kicker">Customer acceptance test</p>
          <h2>
            {evidence.checks.filter((x) => x.pass).length} of {evidence.checks.length} constraints
            met
          </h2>
          <p>{c.brief}</p>
          {evidence.checks.map((k) => (
            <div className="verdict" key={k.title}>
              <strong>{k.pass ? "Met" : "Missed"}</strong>
              <span>{k.evidence}</span>
            </div>
          ))}
          <div className="actions">
            <button
              type="button"
              className="primary"
              onClick={() =>
                askCoach({
                  role: "examiner",
                  title: m.title + " · oral defense",
                  task: m.task,
                  source: m.source,
                  context: `Customer contract: ${c.brief}. Interview notes: ${signed.defense}. Design decisions: ${m.controls.map((x, i) => x.options[signed.config[i]]).join(", ")}. Rationale: ${signed.prediction}. Measured results: ${evidence.checks.map((x) => x.evidence).join(" ")}`,
                  starter:
                    "Challenge my proposal. Identify a requirement I captured or missed, cite a measured result, then ask me one question to defend my design.",
                })
              }
            >
              Defend design with OpenAI
            </button>
            <a className="quiet" href={`#studio/${m.id}/1`}>
              Replay this design <ArrowRight size={15} />
            </a>
            <button type="button" className="quiet" onClick={() => setSigned(null)}>
              Revise proposal
            </button>
          </div>
        </section>
      )}
    </>
  )
}
