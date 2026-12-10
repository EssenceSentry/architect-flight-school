import { flightById, units } from "./catalog"
import concepts from "./concept-explanations.json" with { type: "json" }
import type { Flight } from "./types"

const examples: Record<string, string> = concepts
const cases = new Map(
  units.flatMap((unit) => unit.questions.map((q) => ["case/" + q.id, q] as const))
)
const experiments: Record<string, string> = {
  "wire/fanout":
    "A topic copies an event onto each subscribed queue. A paused worker stops consuming from its queue, while the subscription can still receive events. Follow the arrows to distinguish delivery to a queue from processing by its worker.",
  "wire/hybrid":
    "Trace a packet from the premises to the VPC, removing the failed site from the drawing. Two logical routes that depend on that site can disappear together. A surviving route must also follow the required checkpoints.",
  "wire/images":
    "A private workload needs a working path for each dependency in an image pull. Follow the request from the workload to the service it needs. A route to one endpoint does not establish reachability to every dependency.",
  "wire/inspection":
    "An inspection requirement concerns the path a packet actually takes. Follow the route in both directions and check whether either direction bypasses the inspection point. A reachable destination can still violate the routing policy.",
  "sim/dispatch":
    "A queue grows whenever arrivals outpace completed work. Extra workers take time to start, and their capacity costs money while they run. Compare the final backlog, oldest message and worker time against the customer’s limits.",
  "sim/briefing":
    "A retrieval system first selects passages, then uses them to generate a response. A faster answer can still miss the supporting passage. Change one setting and compare the measured evidence with the customer’s quality and latency requirements.",
  "sim/manifest":
    "An identity can have permission to read an object and still fail another required authorization check. Separate intended readers from unintended readers. Judge the policy by both the legitimate reads it allows and the access it blocks.",
  "sim/edge":
    "A cache reuses a stored response until its key or freshness rules require a new one. Two requests sharing a key must be allowed to receive the same content. Compare correct responses as well as origin traffic after the change.",
  "sim/cutover":
    "An initial copy goes stale while the source accepts writes. Replicate later changes and track the gap before handing ownership to the target. Check the actual missing rows or downtime at the cutover point.",
  "sim/storm":
    "Recovery depends on when the service can complete useful work again and which writes survive the disruption. Read the recovery timeline and data gap separately. An early health signal can precede a usable application.",
  "sim/canary":
    "A canary sends a limited share of real traffic to a new release. The size of that share and the time until rollback determine how many requests see a fault. Inspect both the signal and the resulting customer impact.",
  "desk/baggage":
    "A delayed job can be waiting for a worker, failing during execution, or repeating after a retry. Trace one job through its queue and worker. Match the evidence to the failing stage before changing the fleet.",
  "desk/manifest":
    "Reading an encrypted S3 object requires the relevant S3 and KMS permissions. Trace the caller, object and key as separate parts of the request. Repair the specific failing check while preserving the intended access boundary.",
  "desk/departures":
    "The origin can hold the correct departure board while the edge serves an older revision or another language. Compare the requested variant, cached response and origin response to isolate the faulty cache behavior.",
  "desk/migration":
    "A target can be reachable while some committed source writes are missing. Compare replication progress, validation results and write ownership before switching traffic. Diagnose the missing condition before choosing a repair.",
  "desk/canary":
    "A healthy host can serve a broken release. Compare customer outcomes for the candidate and stable groups and check when the alarm evaluates them. The right repair depends on whether detection, routing or rollback failed.",
  "math/drain":
    "Subtract the arrival rate from the fleet’s processing rate. Only spare capacity drains existing messages. For example, if eight jobs arrive each second and ten finish, a backlog of twenty takes ten seconds to clear.",
  "math/route":
    "Price the bytes that traverse each charged hop. Rerouting one service’s traffic can eliminate its processing fee while a gateway still incurs an hourly charge for other traffic. Keep fixed and incremental costs separate.",
  "math/recover":
    "Start the recovery clock at the disruption and stop it when the customer operation succeeds. Measure the age of the last recoverable write separately. One is elapsed downtime and the other is the window of lost data.",
}
const walkthroughs: Record<string, string> = {
  "how/wiring":
    "Read each arrow from its starting service to its destination. A path exists only if all the links along it work. Pick the named link, predict whether the destination will receive traffic, then test it. Compare the path you expected with the path the panel actually reports.",
  "how/simulation":
    "A simulation holds the workload fixed while you change one design choice. Read the customer’s target, predict the outcome, then run the setting. Compare the observed number with the target. For an upper limit, a lower result passes; for a minimum, the direction reverses.",
  "how/incident":
    "A useful probe separates two possible faults. For example, a successful object read using one identity does not prove another identity can use its encryption key. Inspect the evidence for the failing step, choose the smallest repair that addresses it, and use the result to check your diagnosis.",
  "how/calculator":
    "A unit rate becomes a workload cost or capacity only after you multiply by the matching quantity. Keep the units visible: jobs per second times workers gives fleet throughput if the first rate is per worker. Change the offered input, run the calculation, and compare the result with the stated requirement.",
}
const chapterLens: Record<string, string> = {
  "1.1": "Trace what one request produces, who receives it, and what survives when a worker stops.",
  "1.2":
    "Trace the data and permissions across retrieval, model invocation, and any action a tool can take.",
  "1.3":
    "Trace the on-premises and cloud ends of the connection, including the part that disappears in a failure.",
  "1.4":
    "Distinguish the path a packet takes from the policy that permits it to reach the destination.",
  "1.5":
    "Start with the application’s read and write patterns, its storage interface, and the freshness it needs.",
  "2.1":
    "Identify the principal first, then trace which policies can grant, limit, or deny its request.",
  "2.2":
    "Identify what is being protected, who controls the key, and where plaintext or trust changes hands.",
  "2.3":
    "Decide which account owns the resource, which controls apply across accounts, and what evidence verifies them.",
  "2.4":
    "Turn the compliance requirement into an observable behavior and identify the evidence an auditor could inspect.",
  "2.5": "Separate what the model is allowed to say from what the application is authorized to do.",
  "3.1":
    "Compare costs for the same completed workload and distinguish continuous commitments from variable demand.",
  "3.2":
    "Trace actual bytes from source to destination, including the services and boundaries that can charge for them.",
  "3.3":
    "Choose the unit of attribution, then reconcile the assigned costs to the amount on the bill.",
  "3.4":
    "Price the required access and recovery behavior alongside the cost of keeping the data stored.",
  "4.1": "Track which system owns writes while the source and target are both running.",
  "4.2":
    "Measure time until the application works and how far its recovered data trails the last committed write.",
  "4.3":
    "Identify the failure boundary and test whether the surviving system can complete the customer’s transaction.",
  "5.1":
    "Compare intended, deployed and actual configuration, then choose where a control can detect or prevent a change.",
  "5.2":
    "Follow the tested artifact into production and define when the release should stop or roll back.",
  "5.3":
    "Pick a signal that can distinguish the suspected causes and that measures the customer’s actual outcome.",
  "5.4":
    "Identify the binding limit and bound the repair so a local fault cannot spread across the fleet.",
}
export const chapterIdea = (f: Flight) => chapterLens[f.anchor.split("/")[0]]
export function teachingParagraph(f: Flight): string {
  const [a, b] = f.checks
  if (examples[f.id]) return examples[f.id]
  if (f.id === "field/1.1/0/0")
    return "A refund must follow its adjustment for the same order, but two different orders can run in parallel. In an SQS FIFO (first-in, first-out) queue, put each order ID in its own message group. Messages in that group keep their sequence. Giving every order the same group would make unrelated orders wait for each other."
  if (f.category === "Field lesson") return f.rule
  if (walkthroughs[f.id]) return walkthroughs[f.id]
  const mechanism = experiments[f.id.split("/").slice(0, 2).join("/")]
  if (mechanism) {
    if (f.id.startsWith("desk/") && f.id.endsWith("/signal"))
      return (
        f.rule +
        " " +
        mechanism +
        " The evidence to distinguish here is “" +
        f.lab!.observe(0).reading +
        "” versus “" +
        f.lab!.observe(1).reading +
        "”."
      )
    if (f.id.startsWith("sim/"))
      return (
        f.rule +
        " " +
        mechanism +
        " For the " +
        f.title.split(" · ")[0].toLowerCase() +
        " workload, compare " +
        f.lab!.options[0] +
        " with " +
        f.lab!.options[1] +
        "."
      )
    return f.rule + " " + mechanism
  }
  const q = cases.get(f.id)
  if (q) {
    const chosen = q.correct[0]
    const rationale = q.correct.map((i) => q.reasons[i]).join(" ")
    const design = q.options[chosen].replace(/[.]$/, "") + "."
    return f.rule + " " + design + " " + rationale
  }
  if (f.category === "Tradeoff") return f.rule + " " + a.why + " " + b.why + " " + chapterIdea(f)
  if (f.category === "Adaptive review")
    return (
      f.rule +
      " " +
      chapterIdea(f) +
      " Identify the requirement that changed when applying the design to this workload."
    )
  if (f.category === "Exam case" || f.category === "Rehearsal") return f.rule + " " + chapterIdea(f)
  if (f.category === "Checkpoint") {
    const concept = flightById.get(f.anchor)!
    return (
      "This checkpoint returns to " +
      concept.title.replace(/[?.!]$/, "").toLowerCase() +
      ". " +
      chapterIdea(f) +
      " Use the changed workload in each question to decide which earlier design assumption still holds."
    )
  }
  if (f.id.startsWith("brief/"))
    return f.rule + " " + (experiments["sim/" + f.id.split("/")[1]] ?? chapterIdea(f))
  return f.rule + " " + a.why + " " + b.why
}
