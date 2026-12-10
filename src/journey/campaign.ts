import { check, type Flight } from "../course/types"

export type Experiment = "queues" | "routes" | "recovery"
export type Chapter = {
  id: string
  anchor: string
  title: string
  event: string
  component: string
  design: string
  change: string
  experiment?: Experiment
  checks: ReturnType<typeof check>[]
}
const chapter = (
  id: string,
  anchor: string,
  title: string,
  event: string,
  component: string,
  design: string,
  change: string,
  a: string[],
  b: string[],
  experiment?: Experiment
): Chapter => ({
  id,
  anchor,
  title,
  event,
  component,
  design,
  change,
  experiment,
  checks: [a, b].map((x) => check(x[0], x[1], x[2], x[3])),
})
export const campaign = [
  chapter(
    "opening",
    "1.1/0",
    "Open the first box office",
    "Opening night",
    "Orders",
    "One SQS work queue",
    "Marquee sells tickets for one venue. Any free issuer can handle an order. Duplicate delivery must never issue two tickets.",
    [
      "How should issuers share the work?",
      "Poll one queue",
      "Subscribe each issuer to a separate queue",
      "One issuer needs the job. Separate subscriptions copy it.",
    ],
    [
      "What makes a retry safe?",
      "Record the order ID atomically with issuance",
      "Delete the message before issuing",
      "A stable key protects the business operation if acknowledgement fails.",
    ]
  ),
  chapter(
    "sold-out",
    "1.1/1",
    "Sell out the arena",
    "Sold-out show",
    "Orders",
    "SNS → separate billing and issuance queues",
    "Billing now needs its own copy of every order. Billing pauses while issuance drains the old shared queue. Predict the result, then revise the design.",
    [
      "Which work is missing when billing returns?",
      "Billing’s copies",
      "Issued tickets",
      "Issuance acknowledged the shared messages while billing was offline.",
    ],
    [
      "Change the design for independent retries.",
      "Subscribe one queue per team to SNS",
      "Add a second billing poller",
      "Each subscription keeps its own backlog.",
    ],
    "queues"
  ),
  chapter(
    "tour",
    "1.1/8",
    "Absorb a midnight ticket drop",
    "National tour",
    "Workers",
    "Queue-age alarm and scalable workers",
    "Both queues survive bursts. Issuance now falls behind while API latency stays normal.",
    [
      "Which alarm sees the customer delay?",
      "Age of the oldest queued order",
      "API gateway response time",
      "The wait happens after the API acknowledges the order.",
    ],
    [
      "Workers double but the database is saturated. What next?",
      "Limit concurrency and address database capacity",
      "Double workers again",
      "Additional writers can worsen contention at the bottleneck.",
    ]
  ),
  chapter(
    "merger",
    "1.4/0",
    "Connect the acquired venue",
    "Acquisition",
    "Venue API",
    "PrivateLink endpoint service",
    "Marquee buys a venue with the same VPC CIDR. It needs one private booking API. Predict what happens to the planned peering connection.",
    [
      "Where does the peering design stop?",
      "At the overlapping VPC ranges",
      "At booking API authorization",
      "Overlapping IPv4 ranges prevent the peering connection.",
    ],
    [
      "Publish only the booking service.",
      "Use an interface endpoint and endpoint service",
      "Add routes to the overlapping peer",
      "Endpoint ENIs use addresses in the consumer VPC.",
    ],
    "routes"
  ),
  chapter(
    "access",
    "2.1/2",
    "Give promoters their own doors",
    "Promoter onboarding",
    "Access",
    "Tenant-scoped sessions and records",
    "The booking API now hosts rival promoters. Each can look up only its own ticket sales.",
    [
      "Where must the tenant boundary be checked?",
      "On each authorized record access",
      "Only when the promoter logs in",
      "Authentication alone cannot authorize a particular sale.",
    ],
    [
      "What should a guessed foreign ticket ID return?",
      "An access denial or concealed result",
      "The ticket if its ID is valid",
      "An object ID does not grant another tenant access.",
    ]
  ),
  chapter(
    "margin",
    "3.2/0",
    "Keep posters off the origin",
    "International tour",
    "Posters",
    "CloudFront with stable object cache keys",
    "Visitors repeatedly load the same public tour poster. Unique tracking query strings are reaching the origin.",
    [
      "What belongs in the poster cache key?",
      "Only values that change the poster",
      "Every campaign tracking value",
      "Unnecessary variation splits reuse across equivalent objects.",
    ],
    [
      "What indicates the fix worked at equal traffic?",
      "Fewer origin fetches",
      "More distinct cache entries",
      "More requests can now be served from the same cached object.",
    ]
  ),
  chapter(
    "blackout",
    "4.2/0",
    "Reopen sales after a Region outage",
    "Regional outage",
    "Recovery",
    "Warm secondary Region and replicated orders",
    "A regional drill takes the primary offline at minute 20. The last off-site backup is from minute 5. Restore takes 18 minutes. Targets are RPO 2 and RTO 8 minutes.",
    [
      "Which target does the backup design miss?",
      "Both recovery targets",
      "Only the outage duration",
      "The backup is 15 minutes old and restoration takes 18 minutes.",
    ],
    [
      "Choose the rehearsed alternative.",
      "Warm standby: one-minute lag, six-minute recovery",
      "Keep the old backup and restore plan",
      "The measured alternative meets both targets.",
    ],
    "recovery"
  ),
  chapter(
    "encore",
    "5.2/4",
    "Release the encore safely",
    "Final show",
    "Releases",
    "Canary with customer-journey rollback",
    "A new checkout version ships during the tour. Sales must continue if the payment flow regresses.",
    [
      "Who should receive the new version first?",
      "A small measured traffic cohort",
      "All customers at once",
      "A canary limits initial exposure.",
    ],
    [
      "What should trigger rollback?",
      "A sustained purchase-success drop in the canary",
      "A successful container start",
      "A running process can still fail to sell a ticket.",
    ]
  ),
]
export const campaignById = new Map(campaign.map((c) => ["marquee/" + c.id, c]))
export function storyFlights(source: (anchor: string) => string): Flight[] {
  return campaign.map((c) => ({
    id: "marquee/" + c.id,
    position: c.anchor,
    anchor: c.id === "sold-out" ? "1.1/0" : c.anchor,
    category: "Campaign",
    title: c.title,
    rule: c.change,
    source:
      c.experiment === "queues"
        ? "https://docs.aws.amazon.com/sns/latest/dg/sns-sqs-as-subscriber.html"
        : c.experiment === "routes"
          ? "https://docs.aws.amazon.com/whitepapers/latest/building-scalable-secure-multi-vpc-network-infrastructure/aws-privatelink.html"
          : c.experiment === "recovery"
            ? "https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html"
            : source(c.anchor),
    checks: c.checks,
  }))
}

export type Beat = { place: string; result: string }
export const contracts: Record<Experiment, [string, string]> = {
  queues: ["Issue every ticket once in this drill", "Billing and issuance each need every order"],
  routes: ["Private booking API in distinct CIDRs", "Private booking API in overlapping CIDRs"],
  recovery: ["RPO 30 minutes · RTO 30 minutes", "RPO 2 minutes · RTO 8 minutes"],
}
export function ticketOrders(volume: number, revised: boolean, changed: boolean) {
  const issuance: number[] = [],
    billing: number[] = []
  for (let order = 1; order <= volume; order++) {
    issuance.push(order)
    if (revised && changed) billing.push(order)
  }
  return { issuance, billing }
}
export function simulate(
  kind: Experiment,
  revised: boolean,
  volume = 6,
  changed = true
): { meets: boolean; beats: Beat[] } {
  if (kind === "queues") {
    const { issuance, billing } = ticketOrders(volume, revised, changed)
    return {
      meets: issuance.length === volume && (!changed || billing.length === volume),
      beats: [
        { place: "Publisher", result: volume + " orders accepted" },
        {
          place: revised ? "SNS fan-out" : "Shared queue",
          result: issuance.length + billing.length + " queue entries",
        },
        { place: "Issuance online", result: issuance.length + " tickets issued" },
        ...(changed
          ? [{ place: "Billing resumes", result: billing.length + " orders available" }]
          : []),
      ],
    }
  }
  if (kind === "routes") {
    const consumer = "10.20.0.0/16",
      provider = changed ? "10.20.0.0/16" : "10.40.0.0/16"
    const connected = revised || consumer !== provider
    return {
      meets: connected,
      beats: [
        { place: "Venue client", result: volume + " requests" },
        {
          place: revised ? "Endpoint ENI" : "Peering validation",
          result: revised
            ? "Local endpoint reachable"
            : connected
              ? "Peering accepted"
              : "Overlapping ranges rejected",
        },
        { place: "Booking service", result: (connected ? volume : 0) + " requests arrive" },
      ],
    }
  }
  const outage = 20,
    point = revised ? 19 : 5,
    ready = outage + (revised ? 6 : 18)
  return {
    meets: outage - point <= (changed ? 2 : 30) && ready - outage <= (changed ? 8 : 30),
    beats: [
      { place: "Last recoverable write", result: "Minute " + point },
      { place: "Region offline", result: "Minute " + outage },
      { place: "Sales restored", result: "Minute " + ready },
      {
        place: "Drill result",
        result: outage - point + " min data gap · " + (ready - outage) + " min downtime",
      },
    ],
  }
}
