import type { Flight, MicroCheck } from "../course/types"

type Row = [string, string, string, string, string]
type Scene = [string, string, string, Row, Row]
type Dossier = { id: string; title: string; scenes: Scene[] }
const dossiers: Dossier[] = [
  {
    id: "delivery",
    title: "Delivery guarantees",
    scenes: [
      [
        "1.1/2",
        "Find the delivery contract",
        "A rail operator archives every fare change. Auditing needs a replay from yesterday; live displays only need the newest value. Both teams read independently.",
        [
          "Which requirement decides retention?",
          "Replay from an earlier position",
          "Multiple display replicas",
          "Low display latency",
          "Independent replay requires retained records and consumer positions.",
        ],
        [
          "A fare changes twice. What determines ordering scope?",
          "The fare identifier",
          "The reader’s checkpoint",
          "The subscription identity",
          "Related records need a common partition key.",
        ],
      ],
      [
        "1.1/9",
        "Challenge the queue proposal",
        "The rail team proposes one standard SQS queue read by audit and displays. Auditors must replay yesterday even after displays acknowledge messages.",
        [
          "Why reject that proposal?",
          "Acknowledged work leaves the shared queue",
          "Visibility timeout limits total retention",
          "Polling cannot survive consumer restarts",
          "A shared work queue lacks independent retained consumer positions.",
        ],
        [
          "Which property would a replacement need?",
          "Independent access to retained records",
          "More pollers on the same queue",
          "A larger visibility timeout alone",
          "A visibility timeout controls redelivery of in-flight work.",
        ],
      ],
      [
        "1.3/2",
        "Dispatch blood samples",
        "Two lab teams independently replay 48 hours of custody scans. Preserve order per sample while processing samples concurrently.",
        [
          "Which ingestion layout fits?",
          "Kinesis stream partitioned by sample ID",
          "One shared standard queue",
          "One FIFO group for the whole lab",
          "A sample key gives per-sample partition order and parallelism across keys.",
        ],
        [
          "What must operations configure?",
          "At least 48 hours of retention with independent checkpoints",
          "Delete records after the first reader",
          "One shared consumer checkpoint",
          "Readers can move their own positions within the retention window.",
        ],
      ],
    ],
  },
  {
    id: "identity",
    title: "Delegated access",
    scenes: [
      [
        "2.1/0",
        "Read the contractor brief",
        "Contractors sign in through the company IdP. A project ends Friday. Their temporary AWS access must follow current group membership.",
        [
          "Which clue points to federation?",
          "The existing workforce identity provider",
          "The short project duration",
          "The number of accounts",
          "Federation can exchange a trusted identity for temporary access.",
        ],
        [
          "Where should project membership be managed?",
          "In the authorized workforce group",
          "In separate IAM user groups",
          "In each role session policy",
          "Central membership controls assignment through the federation path.",
        ],
      ],
      [
        "2.2/1",
        "Eliminate persistent keys",
        "A lead proposes individual IAM user keys for every contractor, rotated monthly. The corporate IdP already governs access.",
        [
          "Which requirement does the proposal undermine?",
          "Centralized workforce offboarding",
          "Regional data placement",
          "TLS in transit",
          "Keys remain independent credentials unless revoked.",
        ],
        [
          "When membership is withdrawn, what else matters?",
          "Lifetime of existing sessions",
          "Key rotation interval",
          "Permission-set provisioning time",
          "Previously issued sessions can remain valid until expiration or revocation.",
        ],
      ],
      [
        "2.4/2",
        "Delegate external signing",
        "A partner’s on-premises service holds an enterprise-issued X.509 certificate. It needs short-lived AWS access. Human sign-in and stored AWS keys are prohibited.",
        [
          "Which mechanism fits the workload?",
          "IAM Roles Anywhere",
          "An EC2 instance profile",
          "Workforce SAML federation",
          "Roles Anywhere exchanges trusted workload certificates for temporary credentials.",
        ],
        [
          "How should the role be scoped?",
          "Only the required signing operation and key",
          "All KMS keys in the organization",
          "A certificate trust policy alone",
          "Temporary credentials still need least-privilege permissions.",
        ],
      ],
    ],
  },
  {
    id: "cost",
    title: "Cost under constraints",
    scenes: [
      [
        "3.1/0",
        "Separate baseline from burst",
        "A service runs 40 identical compute units around the clock. Promotions add up to 90 interruptible batch workers for two hours.",
        [
          "Which usage justifies a term commitment?",
          "The measured steady baseline",
          "Every possible peak",
          "The longest single job",
          "Stable sustained usage reduces commitment waste.",
        ],
        [
          "Which jobs can tolerate Spot interruption?",
          "Checkpointed idempotent jobs",
          "Uncheckpointed multi-hour transactions",
          "Synchronous checkout requests with no fallback",
          "Recoverable work can resume after capacity is reclaimed.",
        ],
      ],
      [
        "3.2/2",
        "Reject the peak commitment",
        "Finance proposes covering all 130 units for the full term because the discount percentage is higher than On-Demand.",
        [
          "What assumption drives the waste?",
          "Peak demand persists all term",
          "Jobs use flexible instance sizes",
          "Coverage follows usage across accounts",
          "Discounts apply to the commitment even when demand falls.",
        ],
        [
          "What should finance compare?",
          "Effective total cost under utilization scenarios",
          "The highest advertised discount",
          "Coverage percentage alone",
          "Commitment utilization determines the realized economics.",
        ],
      ],
      [
        "3.4/3",
        "Price the rendering contract",
        "A rendering fleet needs 12 units continuously and 30 more only during festivals. An urgent live feed cannot pause. Batch renders can restart from checkpoints.",
        [
          "Which demand should anchor the commitment?",
          "The verified 12-unit floor",
          "All 42 possible units",
          "Only festival demand",
          "The floor is the sustained eligible demand.",
        ],
        [
          "Which festival load is the best Spot candidate?",
          "Checkpointed batch renders",
          "The live feed without failover",
          "The only copy of an in-memory transaction",
          "Interruptible batch work has a recovery path.",
        ],
      ],
    ],
  },
  {
    id: "continuity",
    title: "Recovery objectives",
    scenes: [
      [
        "4.1/0",
        "Read the recovery contract",
        "A member portal can be down for 20 minutes. A restored database may lack at most two minutes of accepted updates. Management wants evidence from drills.",
        [
          "What does the two-minute limit constrain?",
          "Recovery point",
          "Service restart duration",
          "Detection interval only",
          "It limits the age of recoverable data.",
        ],
        [
          "How should downtime be measured?",
          "Until a user transaction succeeds",
          "Until the first instance boots",
          "Until the incident is acknowledged",
          "Recovery finishes when the promised service works.",
        ],
      ],
      [
        "4.2/2",
        "Disqualify the fast restore",
        "The portal starts in eight minutes using a cross-Region snapshot that can be an hour old. The team claims its 20-minute goal is met.",
        [
          "Which requirement still fails?",
          "Two-minute data-loss limit",
          "Twenty-minute downtime limit",
          "Cross-Region access itself",
          "A quick restore can still use stale data.",
        ],
        [
          "Which drill evidence tests that requirement?",
          "Last accepted transaction present after recovery",
          "Time taken to promote the replica",
          "Duration of DNS failover",
          "Compare the recovered point with the last committed write.",
        ],
      ],
      [
        "4.3/3",
        "Restore a warehouse ledger",
        "Warehouse limits: six minutes lost, twelve offline. Standby lag: four minutes. Detection, promotion and routing take 2, 5 and 3 minutes sequentially.",
        [
          "Meets both limits?",
          "Yes, four minutes lost and ten minutes down",
          "No, the RTO is fourteen minutes",
          "No, promotion exceeds the RPO",
          "Recovery steps add. Lag measures lost writes.",
        ],
        [
          "A backlog pushes lag to nine minutes. What changes?",
          "RPO fails while measured RTO holds",
          "RTO fails while RPO holds",
          "Both objectives necessarily fail",
          "Lag affects data freshness separately from restoration time.",
        ],
      ],
    ],
  },
  {
    id: "release",
    title: "Safe releases",
    scenes: [
      [
        "5.1/0",
        "Find the deployment invariant",
        "A payments release passes staging. Production must run the same tested container bytes; rollback must remain possible after a new build.",
        [
          "Which identity should the release promote?",
          "An immutable image digest",
          "The latest tag",
          "The source branch name",
          "A digest identifies specific image content.",
        ],
        [
          "What should retention preserve?",
          "The known-good digest and dependencies",
          "Only the newest build",
          "Only the source commit",
          "Rollback requires the prior artifact to remain available.",
        ],
      ],
      [
        "5.2/2",
        "Reject the production rebuild",
        "The delivery team proposes rebuilding from the same commit in production. A base tag and an external dependency can change between builds.",
        [
          "What invalidates the equivalence claim?",
          "Mutable build inputs",
          "Different deployment roles",
          "Separate image registries",
          "Identical source can yield different artifacts when inputs move.",
        ],
        [
          "What evidence links deployment to testing?",
          "The verified digest from the test run",
          "Matching source commits",
          "Matching release version tags",
          "Comparing digests checks content identity.",
        ],
      ],
      [
        "5.4/3",
        "Release a transit validator",
        "Transit gates receive a new payment service. Policy requires tested bytes, exposure below 10% initially, and rollback when valid taps fail.",
        [
          "Which rollout fits?",
          "Promote the tested digest to a 5% canary",
          "Rebuild from source for a 5% canary",
          "Deploy the tested digest to 20%",
          "The digest preserves bytes. 5% limits exposure.",
        ],
        [
          "Which signal should stop the rollout?",
          "A sustained rise in failed valid taps",
          "Higher successful tap volume",
          "A scale-out during peak traffic",
          "Measure the customer operation the release is meant to preserve.",
        ],
      ],
    ],
  },
]
const question = ([prompt, answer, foil, other, why]: Row): MicroCheck => ({
  prompt,
  answer,
  foil,
  other,
  why,
})
export const examStages = ["Find the constraint", "Eliminate a distractor", "Solve a fresh case"]
const subjects: Record<string, string[]> = {
  delivery: ["1.1/2", "1.1/2", "1.1/2"],
  identity: ["2.1/0", "2.1/0", "2.1/4"],
  cost: ["3.1/0", "3.1/0", "3.1/0"],
  continuity: ["4.2/0", "4.2/0", "4.2/0"],
  release: ["5.2/0", "5.2/0", "5.2/4"],
}
export function examFlights(source: (anchor: string) => string): Flight[] {
  return dossiers.flatMap((d) =>
    d.scenes.map(([position, title, rule, a, b], stage) => {
      const anchor = subjects[d.id][stage]
      return {
        id: "dossier/" + d.id + "/" + stage,
        position,
        anchor,
        title,
        rule,
        category: "Exam case" as const,
        source: source(anchor),
        dossier: { id: d.id, title: d.title, stage },
        checks: [question(a), question(b)],
      }
    })
  )
}
