import { Activity, ArrowRight, Gauge, GitBranch, RadioTower, RotateCcw } from "lucide-react"
import { useState } from "react"

const labs = [
  {
    title: "Clear the event backlog",
    icon: RadioTower,
    tag: "Event-driven systems",
    brief:
      "A telemetry pipeline has 54,000 messages waiting. New events arrive at 300 per second. Keep up with traffic and drain the backlog within 10 minutes. Each worker processes 6 messages per second.",
    link: "https://docs.aws.amazon.com/autoscaling/ec2/userguide/as-using-sqs-queue.html",
  },
  {
    title: "Recover the manifest",
    icon: Activity,
    tag: "Disaster recovery",
    brief:
      "A regional outage has grounded a booking system. Recover service within 20 minutes and lose at most 5 minutes of writes. Select the least expensive plan that meets both targets using the measured rehearsal results below.",
    link: "https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html",
  },
  {
    title: "Reroute the data",
    icon: GitBranch,
    tag: "Network economics",
    brief:
      "Private workers in three Availability Zones read 20,000 GB per month from same-Region S3. A NAT gateway must remain provisioned for other traffic. Find the lowest incremental cost for this S3 traffic with these illustrative rates.",
    link: "https://docs.aws.amazon.com/vpc/latest/privatelink/vpc-endpoints-s3.html",
  },
]
const recovery = [
  { name: "Backup and restore", rto: 180, rpo: 60, cost: 1 },
  { name: "Pilot light", rto: 45, rpo: 2, cost: 2 },
  { name: "Warm standby", rto: 12, rpo: 2, cost: 5 },
  { name: "Multi-site active/active", rto: 2, rpo: 1, cost: 9 },
]
const paths = [
  { name: "Existing NAT in a different AZ", rate: 0.045, cross: 0.02, fixed: 0 },
  { name: "S3 interface endpoints in three AZs", rate: 0.01, cross: 0, fixed: 21.6 },
  { name: "S3 gateway endpoint", rate: 0, cross: 0, fixed: 0 },
]
export function Simulator() {
  const [lab, setLab] = useState(0),
    [workers, setWorkers] = useState(50),
    [plan, setPlan] = useState(0),
    [path, setPath] = useState(0),
    [run, setRun] = useState(false)
  const item = labs[lab],
    drain = workers * 6 - 300,
    minutes = drain > 0 ? 900 / drain : Infinity,
    r = recovery[plan],
    p = paths[path]
  const success = lab === 0 ? minutes <= 10 : lab === 1 ? plan === 2 : path === 2
  const reset = () => {
    setRun(false)
    setWorkers(50)
    setPlan(0)
    setPath(0)
  }
  return (
    <>
      <header className="page-intro">
        <p className="kicker">Training hangar</p>
        <h1>Architecture simulator</h1>
        <p>Change a design, run the rehearsal, and inspect the consequence.</p>
      </header>
      <a href="#tower" className="rowlink paper">
        <span>
          <strong>Control tower</strong>
          <small>Incident dispatch and fault-injection wiring bench</small>
        </span>
        <ArrowRight size={17} />
      </a>
      <a href="#studio" className="rowlink paper">
        <Activity size={22} />
        <span>
          <strong>Architecture studio</strong>
          <small>
            Seven animated simulation engines · 14 contracts · OpenAI customer interviews
          </small>
        </span>
        <ArrowRight size={18} />
      </a>
      <a href="#incident" className="rowlink paper">
        <RadioTower size={21} />
        <span>
          <strong>Storm approach</strong>
          <small>Branching incident · 5 dispatch decisions</small>
        </span>
        <ArrowRight size={17} />
      </a>
      <div className="lab-tabs">
        {labs.map((l, i) => (
          <button
            type="button"
            key={l.title}
            className={i === lab ? "picked" : ""}
            aria-pressed={lab === i}
            onClick={() => {
              setLab(i)
              reset()
            }}
          >
            <l.icon size={19} />
            {l.tag}
          </button>
        ))}
      </div>
      <article className="paper simulator">
        <p className="kicker">Rehearsal {lab + 1} / 3</p>
        <h2>{item.title}</h2>
        <p className="lead">{item.brief}</p>
        {lab === 0 ? (
          <>
            <div className="pipeline">
              <span>
                Event producers
                <br />
                <b>300 msg/s</b>
              </span>
              <ArrowRight />
              <span>
                SQS backlog
                <br />
                <b>54,000 messages</b>
              </span>
              <ArrowRight />
              <span>
                Workers
                <br />
                <b>{workers * 6} msg/s</b>
              </span>
            </div>
            <label className="range">
              Worker count <strong>{workers}</strong>
              <input
                type="range"
                min="30"
                max="100"
                step="1"
                value={workers}
                onChange={(e) => {
                  setWorkers(Number(e.target.value))
                  setRun(false)
                }}
              />
            </label>
          </>
        ) : (
          <fieldset className="sim-choices">
            <legend>{lab === 1 ? "Recovery plans from the last drill" : "S3 traffic path"}</legend>
            {(lab === 1 ? recovery : paths).map((o, i) => (
              <label key={o.name} className="option">
                <input
                  type="radio"
                  name="design"
                  checked={i === (lab === 1 ? plan : path)}
                  onChange={() => {
                    if (lab === 1) setPlan(i)
                    else setPath(i)
                    setRun(false)
                  }}
                />
                <span>
                  <b>{o.name}</b>
                  <small>
                    {"rto" in o
                      ? `Recovery ${o.rto} min · data loss ${o.rpo} min · relative cost ${o.cost}×`
                      : `Endpoint processing $${o.rate}/GB · cross-AZ $${o.cross}/GB · extra fixed $${o.fixed}/month`}
                  </small>
                </span>
              </label>
            ))}
          </fieldset>
        )}
        <div className="actions">
          <button className="primary" type="button" onClick={() => setRun(true)}>
            <Gauge size={17} /> Run rehearsal
          </button>
          <button type="button" className="quiet" onClick={reset}>
            <RotateCcw size={15} /> Reset design
          </button>
        </div>
        {run && (
          <div className="feedback" role="status">
            <p className="kicker">{success ? "Mission accomplished" : "Revise the design"}</p>
            <h3>
              {lab === 0
                ? minutes === Infinity
                  ? drain === 0
                    ? "The queue stays at 54,000."
                    : "The queue keeps growing."
                  : `Backlog clears in ${minutes.toFixed(1)} minutes.`
                : lab === 1
                  ? `Service restored in ${r.rto} minutes.`
                  : `Monthly incremental cost: $${(20000 * (p.rate + p.cross) + p.fixed).toLocaleString()}.`}
            </h3>
            <p>
              {lab === 0
                ? `Net drain is ${workers} × 6 − 300 = ${drain} messages/s. To clear 54,000 in 600 seconds, reserve another 90 messages/s above arrivals. In production, watch age, retries, and downstream capacity.`
                : lab === 1
                  ? `Data loss is ${r.rpo} minutes. ${plan < 2 ? "The restore exceeds the outage budget. Pre-provision more of the recovery stack." : plan === 3 ? "This meets the time targets. Warm standby also meets them at a lower measured cost." : "Warm standby fits both budgets. Rehearse promotion, scaling, and routing as one recovery path."}`
                  : "Gateway endpoints add a route to the S3 prefix list for associated route tables. They have no endpoint processing or hourly charge. An interface endpoint buys different connectivity, including from on premises. These figures assume local routing and illustrative rates."}
            </p>
            <a href={item.link} target="_blank" rel="noreferrer">
              Read the AWS design guidance ↗
            </a>
          </div>
        )}
      </article>
    </>
  )
}
