import { Check, Pause, Split } from "lucide-react"
import { WiringDiagram } from "../course/instruments"
import { evidenceFor } from "../journey/bench"
import { campaignById, simulate, ticketOrders } from "../journey/campaign"
import { artifacts, chargesAt, quote, replay, replayAnswer, routeNodes } from "../journey/workshops"
import { exercise, flightFor, type Run } from "./model"

function TicketCopies() {
  const { issuance, billing } = ticketOrders(1, true, true)
  return (
    <figure className="ticket-copies">
      <figcaption>
        <Split size={20} aria-hidden="true" />
        <strong>One sale reaches an SNS topic</strong>
      </figcaption>
      <p>SNS delivers the order to two subscribed SQS queues.</p>
      <div className="ticket-branches">
        <div>
          <strong>
            <Pause size={16} aria-hidden="true" /> Billing pauses
          </strong>
          <span>{billing.length} order waiting</span>
        </div>
        <div>
          <strong>
            <Check size={16} aria-hidden="true" /> Admissions keeps working
          </strong>
          <span>{issuance.length} ticket issued</span>
        </div>
      </div>
      <p>
        When billing resumes, it can collect its own copy. Admissions has already acknowledged the
        copy in its queue.
      </p>
    </figure>
  )
}
type ExampleStep = { label: string; text: string }
function workshopSteps(r: Run): ExampleStep[] {
  const slug = r.lesson.slice("backstage/".length),
    doc = artifacts[slug]
  if (doc)
    return [
      { label: doc.label, text: doc.lines[doc.decisive] },
      { label: "What that line changes", text: doc.effects[doc.decisive] },
    ]
  if (slug === "rewind")
    return [
      { label: replay[replayAnswer][1], text: replay[replayAnswer][2] },
      {
        label: replay.at(-1)![1],
        text: `Without a stable payment key the retry leaves ${chargesAt(5, false)} posted charges. Reusing the original key leaves ${chargesAt(5, true)}.`,
      },
    ]
  if (slug === "crossover")
    return [5, 20, 40].map((n) => {
      const rates = quote(n)
      return {
        label: n + ",000 orders per day",
        text: `Metered workers cost $${rates.metered} per day. The reserved fleet costs $${rates.fleet}.`,
      }
    })
  const e = exercise(r, 0)
  const answer = slug === "memory" ? routeNodes.map((_, i) => i) : [0]
  return [
    {
      label: e.kind === "sequence" ? e.tiles.join(" → ") : e.tiles[0],
      text: evidenceFor({ ...r, answers: [answer] }),
    },
    { label: exercise(r, 1).tiles[0], text: exercise(r, 1).why },
  ]
}
function stepsFor(r: Run): ExampleStep[] {
  const f = flightFor(r),
    lab = f.lab,
    experiment = campaignById.get(f.id)?.experiment
  if (lab)
    return [1, 0].map((choice) => ({
      label: lab.options[choice],
      text: lab.observe(choice).reading,
    }))
  if (experiment)
    return [false, true].map((revised) => ({
      label: revised ? "With the revised design" : "With the original design",
      text: simulate(experiment, revised)
        .beats.map((b) => b.place + " · " + b.result)
        .join(". "),
    }))
  if (f.category === "Ticketing lab") return workshopSteps(r)
  return f.checks.map((c) => ({
    label: c.prompt,
    text: c.answer.replace(/[.!?]$/, "") + ". " + c.why,
  }))
}
export function Demonstration({ r, revisiting }: { r: Run; revisiting: boolean }) {
  const f = flightFor(r)
  const fanout = f.id === "wire/fanout/0" || f.id === "marquee/sold-out"
  return (
    <section className="worked-example" aria-label="Worked example" tabIndex={-1}>
      <h2>
        {fanout ? "What happens when billing pauses?" : f.lab ? f.lab.control : "A worked example"}
      </h2>
      {f.lab?.circuit && !fanout && <WiringDiagram circuit={f.lab.circuit} choice="0" worked />}
      {fanout ? (
        <TicketCopies />
      ) : (
        <ol>
          {stepsFor(r).map(({ label, text }) => (
            <li key={label}>
              <strong>{label}</strong>
              <p>{text}</p>
            </li>
          ))}
        </ol>
      )}
      {fanout && revisiting && (
        <details className="journey-fold">
          <summary>What if admissions pauses too?</summary>
          <p>
            The next sale waits in both queues. Each worker can collect its own copy when it
            resumes, within the queue’s retention period.
          </p>
        </details>
      )}
      {f.lab && !fanout && <p>{f.checks[0].why}</p>}
    </section>
  )
}
