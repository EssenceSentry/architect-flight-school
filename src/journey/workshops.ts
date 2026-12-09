import { check, type Flight, type MicroCheck } from "../course/types"

const aws = "https://docs.aws.amazon.com/"
const queueSource =
  aws + "AWSSimpleQueueService/latest/SQSDeveloperGuide/standard-queues-at-least-once-delivery.html"
const natSource = aws + "vpc/latest/userguide/nat-gateway-pricing.html"
const migrationSource =
  aws + "prescriptive-guidance/latest/best-practices-migration-cutover/cutover-stage.html"
export const workshopId = (slug: string) => "backstage/" + slug
export const routeNodes = ["Checkout", "Billing queue", "Payment worker", "Payment provider"]
export function traceRequest(path: number[]) {
  const at = routeNodes.findIndex((_, i) => path[i] !== i)
  if (at < 0) return "The worker consumes the queued order and sends the charge to the provider."
  if (at === 0) return "The request starts at checkout. Your route has no entry from checkout."
  return (
    routeNodes[path[at - 1]] +
    " has no connection to " +
    routeNodes[path[at]] +
    ". The charge stops here."
  )
}
export const testimony = [
  "We can reconcile up to five minutes of lost sales.",
  "We need checkout back within one hour.",
  "Finance has approved both proposals.",
]
export const interviewQuestions = [
  "How many minutes of sales can we lose?",
  "How quickly must checkout reopen?",
  "What is the recovery budget?",
]
export const replay = [
  ["00:00", "Order accepted", "Checkout enqueues order B17."],
  ["00:02", "Worker receives B17", "The queue hides the message while the worker runs."],
  [
    "00:04",
    "Provider posts charge",
    "The bank records one charge. The message is still unacknowledged.",
  ],
  [
    "00:05",
    "Worker crashes before acknowledgement",
    "The successful charge survives. The worker loses its local state.",
  ],
  ["00:32", "Message redelivered", "The visibility timeout expires. A new worker receives B17."],
  ["00:34", "Worker retries payment", "The same order reaches the payment provider again."],
]
export const replayAnswer = 3
export function chargesAt(event: number, protectedCall: boolean) {
  if (event < 2) return 0
  return event === 5 && !protectedCall ? 2 : 1
}
export const priceSheet = { perThousand: 2, dailyFixed: 30, fleetPerThousand: 0.5 }
export function quote(thousands: number) {
  const metered = thousands * priceSheet.perThousand
  const fleet = priceSheet.dailyFixed + thousands * priceSheet.fleetPerThousand
  return {
    metered,
    fleet,
    winner:
      metered === fleet ? "Equal cost" : metered < fleet ? "Metered workers" : "Reserved fleet",
  }
}
export const reviewEvidence = [
  "Peak-day sample: 4,000 GB/month projected across AZs. The quotes differ by $0.02/GB and $50/month fixed.",
  "The two designs use the same inspection rules. Instance count does not give bytes transferred.",
  "Median request time is 80 ms on both paths. This does not give inter-AZ volume.",
]
type Artifact = { label: string; lines: string[]; decisive: number; effects: string[] }
export const artifacts: Record<string, Artifact> = {
  policy: {
    label: "IAM identity policy · statement excerpt",
    lines: [
      '"Sid": "FinanceExportGuard",',
      '"Effect": "Deny",',
      '"Action": "s3:GetObject",',
      '"Resource": "arn:aws:s3:::marquee/finance/*",',
      '"Condition": {"Bool":',
      '{"aws:SecureTransport": "false"}}',
    ],
    decisive: 1,
    effects: [
      "Sid names this statement.",
      "The matching explicit deny overrides the role's allow.",
      "The request action matches GetObject.",
      "The finance object matches this resource.",
      "The condition uses a Boolean comparison.",
      "The HTTP request matches the insecure transport condition.",
    ],
  },
  routes: {
    label: "Booking subnet · destination / next hop",
    lines: [
      "10.0.0.0/16    local",
      "10.42.0.0/16   tgw-core",
      "10.42.8.0/24   eni-inspect",
      "10.42.9.0/24   eni-canary",
      "172.16.0.0/12  tgw-core",
      "0.0.0.0/0      nat-egress",
    ],
    decisive: 2,
    effects: [
      "The destination is outside the local VPC range.",
      "The /16 matches, but the /24 is more specific.",
      "This /24 matches 10.42.8.19 and wins over the /16.",
      "The third octet is 8, outside this /24.",
      "The request is outside 172.16.0.0/12.",
      "The default loses to every more specific match.",
    ],
  },
  bill: {
    label: "Checkout egress · sample monthly cost comparison",
    lines: [
      "NAT gateway hours       $40 → $40",
      "NAT data processing     $18 → $18",
      "Inter-AZ transfer        $6 → $36",
      "Public IPv4 hours        $4 → $4",
      "Internet data transfer  $20 → $20",
      "Total                   $88 → $118",
    ],
    decisive: 2,
    effects: [
      "Gateway hours held steady.",
      "Processed volume costs held steady.",
      "The extra $30 is charged to inter-AZ transfer.",
      "The public address line is flat.",
      "Traffic leaving AWS incurred the same charge.",
      "The total shows the increase without attributing it.",
    ],
  },
  deploy: {
    label: "ECS service · deployment event excerpts",
    lines: [
      "21:04  revision 19 started",
      "21:05  task reached RUNNING",
      "21:06  target health check failed",
      "21:07  replacement tasks unhealthy",
      "21:08  circuit breaker marked FAILED",
      "21:09  rollback to revision 18",
    ],
    decisive: 2,
    effects: [
      "Starting the deployment is expected.",
      "RUNNING confirms process startup.",
      "This is the earliest failed readiness signal.",
      "Replacements repeat the earlier fault.",
      "The breaker reacts after the threshold.",
      "Rollback follows the failure decision.",
    ],
  },
}
export function canonicalRows(rows: string[], target: number) {
  return [rows[target], ...rows.filter((_, i) => i !== target)]
}
const choice = (prompt: string, options: string[], why: string): MicroCheck => ({
  ...check(prompt, options[0], options[1], why),
  extras: options.slice(2),
})
const lesson = (
  slug: string,
  anchor: string,
  title: string,
  rule: string,
  source: string,
  a: MicroCheck,
  b: MicroCheck
): Flight => ({
  id: workshopId(slug),
  anchor,
  title,
  rule,
  source,
  category: "Ticketing lab",
  role: slug === "interview" ? "customer" : "instructor",
  checks: [a, b],
})
function artifact(
  slug: string,
  anchor: string,
  title: string,
  rule: string,
  source: string,
  prompt: string,
  second: MicroCheck
) {
  const doc = artifacts[slug]
  return lesson(
    slug,
    anchor,
    title,
    rule,
    source,
    choice(prompt, canonicalRows(doc.lines, doc.decisive), doc.effects[doc.decisive]),
    second
  )
}
export const cutoverSlugs = ["freeze", "verify", "switch"]
export type Cutover = {
  source: number
  target: number
  writer: "source" | "paused" | "target"
  verified: boolean
}
export const cutoverStage = (id: string) =>
  cutoverSlugs.findIndex((slug) => workshopId(slug) === id)
export function initialCutover(seed: number): Cutover {
  return { source: 410 + (seed % 19), target: 406 + (seed % 19), writer: "source", verified: false }
}
// Each position appends one synthetic sale. Hash the same ordered rows on both ledgers.
export function ledgerDigest(position: number) {
  let digest = 2166136261
  for (let n = 1; n <= position; n++) digest = Math.imul(digest ^ n, 16777619) >>> 0
  return digest.toString(16).padStart(8, "0")
}
export function moveCutover(s: Cutover, stage: number, action: number): Cutover {
  if (stage === 0) return action === 0 ? { ...s, writer: "paused" } : { ...s, source: s.source + 1 }
  if (stage === 1)
    return action === 0 && s.writer === "paused"
      ? { ...s, target: s.source, verified: true }
      : { ...s, verified: false }
  if (action === 0 && s.verified && s.writer === "paused" && s.target === s.source)
    return { ...s, writer: "target", target: s.target + 1 }
  return { ...s, writer: "source", source: s.source + 1 }
}
export const workFlights = [
  lesson(
    "interview",
    "1.1/1",
    "One question for the box office",
    "Marquee has two recovery offers. Both reopen within an hour and fit the budget. Ask the owner one question before choosing.",
    aws +
      "wellarchitected/latest/reliability-pillar/rel_planning_for_recovery_objective_defined_recovery.html",
    choice(
      "Which question distinguishes the offers?",
      interviewQuestions,
      "The offers differ in recoverable sales history."
    ),
    check(
      "Which offer meets the owner's loss limit?",
      "Five-minute recovery points",
      "Hourly recovery points",
      "An hour-old copy can lose more than five minutes of sales."
    )
  ),
  lesson(
    "rewind",
    "1.1/2",
    "Rewind the duplicate charge",
    "Marquee charged one order twice. Scrub through the reconstructed incident, then mark the crash that made a retry unsafe.",
    queueSource,
    choice(
      "Which event strands a successful charge?",
      canonicalRows(
        replay.map((e) => e[1]),
        replayAnswer
      ),
      "The external charge survives the worker crash."
    ),
    check(
      "Where should the safeguard go?",
      "Use B17 as the provider idempotency key on every charge",
      "Generate a new key after each redelivery",
      "Both attempts must identify the same payment to the provider."
    )
  ),
  lesson(
    "memory",
    "1.1/3",
    "Rebuild the payment path",
    "Study Marquee’s payment path. Hide it when ready, then tap four components in request order.",
    queueSource,
    check(
      "Rebuild the path from checkout.",
      routeNodes[0],
      routeNodes[1],
      "One queue buffers orders for the payment worker."
    ),
    check(
      "The provider slows down. Where can orders wait?",
      "Billing queue",
      "Checkout process memory",
      "A durable queue outlives the caller."
    )
  ),
  artifact(
    "routes",
    "1.4/0",
    "Follow the venue request",
    "A venue requests 10.42.8.19. Tap the winning row in the booking subnet’s route table.",
    aws + "vpc/latest/userguide/route-tables-priority.html",
    "Which route controls the next hop?",
    check(
      "Remove only that /24. Where does 10.42.8.19 go?",
      "tgw-core",
      "nat-egress",
      "The matching /16 still outranks the default route."
    )
  ),
  artifact(
    "policy",
    "2.1/2",
    "Read the finance export guard",
    "Marquee’s role allows GetObject. A finance export over HTTP still fails. Tap the field that overrides the allow.",
    aws + "IAM/latest/UserGuide/reference_policies_evaluation-logic.html",
    "Which field decides precedence?",
    check(
      "What changes if this request uses HTTPS?",
      "This deny no longer matches",
      "GetObject is always denied",
      "The insecure transport condition becomes false; other applicable policies still count."
    )
  ),
  lesson(
    "crossover",
    "3.1/0",
    "Find the worker cost crossover",
    "Marquee compares equally capable workers. Use the sample daily rate card to predict the tie. Then slide from quiet mornings to sellouts.",
    aws + "wellarchitected/latest/framework/cost07.html",
    choice(
      "At how many thousand orders do costs tie?",
      ["20", "15", "30"],
      "Each thousand saves $1.50 on the fleet. Twenty cover its $30 fixed charge."
    ),
    check(
      "Which design costs less at 40,000 orders?",
      "Reserved fleet",
      "Metered workers",
      "At 40,000 orders the fleet costs $50 versus $80 metered."
    )
  ),
  artifact(
    "bill",
    "3.2/4",
    "Read the egress bill",
    "Marquee moved workers into a second Availability Zone. Tap the charge explaining the higher monthly total.",
    natSource,
    "Which line item accounts for the increase?",
    check(
      "Which path should you inspect first?",
      "Workers reaching a gateway across AZs",
      "Workers reading their own memory",
      "Remote gateways can add inter-AZ transfer charges."
    )
  ),
  lesson(
    "review",
    "3.2/4",
    "Chair the egress review",
    "Marquee needs inspection on every path. Both designs pass policy tests and meet latency targets. Choose the evidence that settles the cost dispute.",
    natSource,
    choice(
      "Which measurement should the chair request?",
      [
        "Inter-AZ bytes on the inspected paths",
        "Number of checkout instances",
        "Median API latency",
      ],
      "Variable transfer charges depend on bytes crossing zones."
    ),
    check(
      "Given the measured volume, which design wins?",
      "Zone-local inspection",
      "Central inspection",
      "Avoiding $80 in transfer covers the $50 extra fixed cost."
    )
  ),
  lesson(
    "freeze",
    "4.1/1",
    "Cutover 1 · Freeze sales writes",
    "Marquee is moving its order ledger. A rehearsed pause is approved. Choose one operation, then inspect both transaction positions.",
    migrationSource,
    check(
      "How do you establish a final source position?",
      "Fence source writes",
      "Keep taking source writes",
      "A write fence gives replication a stable endpoint."
    ),
    check(
      "Can the application write to the target yet?",
      "Wait for verification",
      "Open target writes now",
      "Unapplied orders could still be missing."
    )
  ),
  lesson(
    "verify",
    "4.1/2",
    "Cutover 2 · Verify the replica",
    "Resume the saved ledger. Verify order counts and checksums after the final changes arrive.",
    migrationSource,
    check(
      "How do you prove the ledger is complete?",
      "Drain changes and compare counts and checksums",
      "Check only that replication is running",
      "A running task can still lag or contain mismatches."
    ),
    check(
      "Before any target write, what permits rollback?",
      "The intact fenced source at the verified position",
      "An empty target table",
      "Resume the source only after keeping the target fenced."
    )
  ),
  lesson(
    "switch",
    "4.1/3",
    "Cutover 3 · Switch the writer",
    "Resume the verified ledger. The venue is ready to reopen. Your switch releases the next waiting transaction.",
    migrationSource,
    check(
      "Which action completes this move?",
      "Route writes to target; keep source fenced",
      "Reopen the source instead",
      "One active writer prevents divergence."
    ),
    check(
      "After the first target sale, how can you roll back safely?",
      "Fence target and reconcile new writes before routing back",
      "Immediately point traffic at the old source",
      "The source lacks transactions accepted after promotion."
    )
  ),
  artifact(
    "deploy",
    "5.2/2",
    "Read the failed ticket release",
    "Checkout rolled back after a release. Tap the earliest event showing why the new tasks could not serve traffic.",
    aws + "AmazonECS/latest/developerguide/deployment-circuit-breaker.html",
    "Which event first exposes the fault?",
    check(
      "What should the team inspect next?",
      "Target health-check path and response",
      "Desired task count alone",
      "Task startup succeeded before health checks failed."
    )
  ),
]
export function followUp(id: string, first: number | undefined): MicroCheck | undefined {
  if (first === undefined || first === 0) return
  if (id === workshopId("interview"))
    return check(
      "What must you learn before choosing a recovery point?",
      "Acceptable lost sales history",
      "The already agreed recovery time",
      "Your question confirmed a known constraint. Data-loss tolerance is still unknown."
    )
  if (id === workshopId("review"))
    return check(
      "Can this measurement settle the cost dispute?",
      "Request the missing inter-AZ byte volume",
      "Select central inspection immediately",
      "The evidence cannot price the variable portion."
    )
  if (id === workshopId("verify"))
    return check(
      "Can you reopen on the unverified replica?",
      "Keep writes paused and verify",
      "Switch immediately",
      "A running replication task is insufficient evidence."
    )
  if (id === workshopId("switch"))
    return check(
      "The source accepted another sale. What must precede another switch?",
      "Fence and revalidate the target",
      "Immediately promote the stale target",
      "The source advanced after verification."
    )
}
