import { ArrowRight, Check, ClipboardList, RadioTower, RotateCcw } from "lucide-react"
import { useState } from "react"

type Move = { label: string; effect: string }
type Stage = {
  title: string
  time: string
  brief: string
  moves: Move[]
  best: number
  task: string
  lesson: number
}
function scenes(path: number[]): Stage[] {
  const partitioned = path[0] === 1
  const fixed = partitioned ? path[1] === 2 : path[1] === 0
  return [
    {
      time: "06:40",
      title: "Dispatch is losing updates",
      brief:
        "A storm has forced 12,000 bookings to change gates. Changes carry a per-booking sequence number. Dispatch can process different bookings in parallel, but every change for one booking must be applied in order. Producers publish each booking’s changes in sequence. Pick the first intervention.",
      best: 1,
      task: "1.1",
      lesson: 0,
      moves: [
        {
          label: "Use one FIFO message group for the entire airport.",
          effect:
            "Order is preserved, but a slow booking holds up unrelated flights. Dispatch reports a growing backlog.",
        },
        {
          label: "Use an SQS FIFO group per booking and make each database update idempotent.",
          effect:
            "Independent bookings can progress concurrently. A conditional transaction records the change ID together with its state update.",
        },
        {
          label: "Put every change on a standard queue and increase worker concurrency.",
          effect:
            "Workers now receive changes concurrently and sometimes out of sequence. Dispatch observes a gate assignment reverting to an older value.",
        },
      ],
    },
    partitioned
      ? {
          time: "06:48",
          title: "One booking is stuck",
          brief:
            "Most groups are draining. One booking has an invalid transition at its head. Newer changes for this booking depend on that transition. Other bookings must keep moving. How do you repair it?",
          best: 2,
          task: "1.1",
          lesson: 0,
          moves: [
            {
              label:
                "Acknowledge the invalid change and continue with the next change for this booking.",
              effect:
                "Dependent changes run on incomplete state. The customer itinerary now needs reconciliation.",
            },
            {
              label: "Pause all consumers until the bad transition is repaired.",
              effect:
                "The affected booking stays consistent, but dispatch stops processing every other group.",
            },
            {
              label:
                "Isolate the affected booking, preserve its pending changes, and reconcile it before ordered replay.",
              effect:
                "The affected booking pauses. Unrelated groups continue and the corrected sequence can be replayed safely.",
            },
          ],
        }
      : {
          time: "06:48",
          title: "Repair the dispatch lane",
          brief:
            path[0] === 0
              ? "A single delayed booking is blocking the entire airport. You have a durable source record and can reconcile sequence numbers. Pick a repair that restores parallel work without reordering one booking."
              : "The customer portal shows stale gates. You have a durable source record for replay. Pick a repair that prevents an older change from overwriting current state.",
          best: 0,
          task: "1.1",
          lesson: 0,
          moves: [
            {
              label:
                "Reconcile from the source record, then process ordered booking groups with conditional version checks.",
              effect:
                "The source establishes the correct state. Conditional updates prevent stale replay writes while separate groups restore concurrency.",
            },
            {
              label: "Increase the visibility timeout and double the number of workers.",
              effect:
                "Capacity and visibility cannot establish the missing partition or sequence contract. Delays or stale writes continue.",
            },
            {
              label:
                "Drop the oldest half of pending changes, then continue from the newest events.",
              effect:
                "Some transitions were required by later events. Dropping them breaks the booking history.",
            },
          ],
        },
    {
      time: "07:05",
      title: "Finance catches an expensive detour",
      brief:
        "Replay workers in private subnets read 8,000 GB of same-Region S3 objects. A zonal NAT gateway stays active for other traffic. In this exercise NAT processing is $0.045/GB. Keep bucket access private and remove that incremental processing charge.",
      best: 2,
      task: "3.2",
      lesson: 1,
      moves: [
        {
          label: "Move every worker into the NAT gateway’s Availability Zone.",
          effect:
            "You may avoid a cross-zone leg but still incur $360 in NAT processing and concentrate workers in one zone.",
        },
        {
          label: "Use S3 Transfer Acceleration while retaining the NAT route.",
          effect:
            "Acceleration addresses a different network path. The private workers still traverse NAT and incur the modeled charge.",
        },
        {
          label:
            "Associate an S3 gateway endpoint with the worker route tables and scope the endpoint and bucket policies.",
          effect:
            "The S3 route bypasses NAT. At the supplied rate, 8,000 × $0.045 removes $360 of incremental processing cost.",
        },
      ],
    },
    {
      time: "07:19",
      title: "The primary Region goes quiet",
      brief:
        (fixed
          ? "The dispatch journal is reconciled. "
          : "Some dispatch records still require reconciliation. ") +
        "A warm standby has a healthy replicated database. The business allows two minutes of lost writes and fifteen minutes of downtime. Observed lag is 20 seconds. The old writer could return. What do you do first?",
      best: 0,
      task: "4.2",
      lesson: 3,
      moves: [
        {
          label:
            "Fence the old writer, confirm lag and promotion readiness, promote the standby, validate writes, then switch traffic.",
          effect:
            "The runbook controls writer ownership and validates the recovery path before customers move.",
        },
        {
          label: "Switch DNS first and allow writes in both Regions until caches expire.",
          effect:
            "Clients can reach both writers. Divergent updates now require reconciliation beyond the original recovery task.",
        },
        {
          label: "Wait for DNS TTL expiry before considering data promotion.",
          effect:
            "A DNS TTL controls cached answers. It does not establish database ownership or promote the standby.",
        },
      ],
    },
    {
      time: "07:32",
      title: "Decide whether to reopen boarding",
      brief:
        (path[3] === 0
          ? "The standby has accepted a test write. "
          : "The team has isolated the old writer and recovered database ownership after a delay. ") +
        (fixed
          ? "The last remaining question is whether customers can complete a booking."
          : "Some events still require reconciliation, so distinguish functional success from state correctness. ") +
        "Which acceptance check should authorize a gradual traffic ramp?",
      best: 1,
      task: "5.3",
      lesson: 5,
      moves: [
        {
          label:
            "Open all traffic as soon as database CPU and load-balancer target health are normal.",
          effect:
            "Healthy infrastructure alone cannot prove the customer workflow or the correctness of the itinerary.",
        },
        {
          label:
            "Run a synthetic booking end to end, verify the expected final gate, then ramp traffic while monitoring real-user errors and latency.",
          effect:
            "A customer-path probe checks the business outcome. A staged ramp with observed user signals gives dispatch a rollback point.",
        },
        {
          label: "Confirm that the homepage loads in one browser, then reopen all boarding desks.",
          effect:
            "The homepage can succeed while downstream updates fail. The customer workflow remains untested.",
        },
      ],
    },
  ]
}
export function Incident({ path, save }: { path: number[]; save: (v: number[]) => void }) {
  const [picked, setPicked] = useState<number | null>(null)
  const stages = scenes(path),
    stage = stages[path.length],
    score = path.filter((x, i) => x === stages[i].best).length
  const advance = () => {
    if (picked === null) return
    save([...path, picked])
    setPicked(null)
    window.scrollTo(0, 0)
  }
  return (
    <>
      <header className="page-intro">
        <p className="kicker">
          <RadioTower size={15} /> Incident exercise
        </p>
        <h1>Storm approach</h1>
        <p>
          Run dispatch through five decisions as a storm disrupts flight operations. Earlier choices
          change the incident.
        </p>
      </header>
      {stage ? (
        <div className="quiz-layout">
          <article className="paper question">
            <p className="kicker">
              {stage.time} local · Decision {path.length + 1} / 5
            </p>
            <h2>{stage.title}</h2>
            <p className="stem">{stage.brief}</p>
            <fieldset disabled={picked !== null}>
              <legend>Issue a dispatch order</legend>
              {stage.moves.map((m, i) => (
                <button type="button" className="order" key={m.label} onClick={() => setPicked(i)}>
                  <span>{String.fromCharCode(65 + i)}</span>
                  {m.label}
                </button>
              ))}
            </fieldset>
            {picked !== null && (
              <div className="feedback" role="status">
                <p className="kicker">
                  {picked === stage.best ? "Constraint met" : "Dispatch consequence"}
                </p>
                <p>{stage.moves[picked].effect}</p>
                <button type="button" className="primary" onClick={advance}>
                  {path.length === 4 ? "Finish incident" : "Advance the clock"}{" "}
                  <ArrowRight size={16} />
                </button>
              </div>
            )}
          </article>
          <aside className="paper side">
            <p className="kicker">Dispatch log</p>
            <h3>
              {score} / {path.length} constraints met
            </h3>
            {path.length === 0 ? (
              <p>Your dispatch orders will appear here.</p>
            ) : (
              path.map((_a, i) => (
                <p key={stages[i].time}>
                  <b>{stages[i].time}</b> · {stages[i].title}
                </p>
              ))
            )}
          </aside>
        </div>
      ) : (
        <article className="paper">
          <p className="kicker">
            <ClipboardList size={16} /> After-action report
          </p>
          <h2>{score} / 5 constraints met</h2>
          {stages.map((s, i) => (
            <div key={s.time} className="incident-report">
              <h3>
                {path[i] === s.best ? <Check size={16} /> : <RotateCcw size={16} />} {s.title}
              </h3>
              <p>{s.moves[path[i]].effect}</p>
              {path[i] !== s.best && (
                <p>
                  <b>Preferred response.</b> {s.moves[s.best].label}
                </p>
              )}
              <a href={`#task/${s.task}/${s.lesson}`}>Study the design decision →</a>
            </div>
          ))}
          <button
            type="button"
            className="quiet"
            onClick={() => {
              save([])
              setPicked(null)
            }}
          >
            <RotateCcw size={16} /> Replay the incident
          </button>
        </article>
      )}
    </>
  )
}
