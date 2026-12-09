import { missions } from "../studio/catalog"
import { check, type Flight, guided, type Lab } from "./types"

const clientTerms: Record<string, string[][]> = {
  dispatch: [
    ["oldest message age", "12 seconds", "20 seconds", "worker-seconds", "740", "900"],
    ["oldest message age", "8 seconds", "12 seconds", "worker-seconds", "890", "1,200"],
  ],
  briefing: [
    [
      "minimum successful retrievals",
      "11 of 12",
      "6 of 12",
      "foreign chunks allowed",
      "Zero",
      "One per query",
    ],
    [
      "required correct answers",
      "12 of 12",
      "10 of 12",
      "maximum references per query",
      "One",
      "Three",
    ],
  ],
  manifest: [
    [
      "authorized customer",
      "Member reading its own manifest",
      "Any member reading any file",
      "external reads",
      "Deny",
      "Always permit",
    ],
    [
      "charter access window",
      "Requests 9–20",
      "All requests",
      "cross-carrier reads",
      "Deny",
      "Permit during handoff",
    ],
  ],
  edge: [
    [
      "allowed wrong responses",
      "Zero",
      "One per language",
      "origin spending limit",
      "$3.50",
      "$5.00",
    ],
    [
      "board update cadence",
      "Every three batches",
      "Once per day",
      "origin spending limit",
      "$3.50",
      "$5.00",
    ],
  ],
  storm: [
    [
      "recovery deadline",
      "9 minutes",
      "12 minutes",
      "maximum data loss",
      "120 seconds",
      "6 minutes",
    ],
    ["recovery deadline", "5 minutes", "9 minutes", "maximum data loss", "30 seconds", "2 minutes"],
  ],
  cutover: [
    [
      "cutover requirement",
      "Preserve acknowledged writes",
      "Only confirm full load",
      "change backlog at opening",
      "Zero",
      "One full minute",
    ],
    [
      "maximum write downtime",
      "5 minutes",
      "14 minutes",
      "opening deadline",
      "Minute 14",
      "Minute 20",
    ],
  ],
  canary: [
    ["maximum failed requests", "50", "150", "rollback deadline", "Minute 4", "Minute 10"],
    ["maximum failed requests", "15", "50", "promotion deadline", "Minute 10", "Minute 4"],
  ],
}
export function checkrides(): Flight[] {
  return missions.flatMap((m) =>
    m.contracts.map((c, v) => {
      const [term, a, b, term2, x, y] = clientTerms[m.id][v]
      return {
        id: "brief/" + m.id + "/" + v,
        anchor: m.task + "/" + m.lesson,
        title: c.title + " · customer brief",
        rule: c.brief,
        source: m.source,
        category: "Walkthrough",
        role: "customer",
        checks: [
          check("What is the " + term + "?", a, b, "Use the customer’s stated requirement."),
          check(
            "Confirm the " + term2 + ".",
            x,
            y,
            "Use this target to judge the next simulation."
          ),
        ],
      } as Flight
    })
  )
}
export function calculatorFlights(): Flight[] {
  const links = [
    "https://docs.aws.amazon.com/autoscaling/ec2/userguide/as-using-sqs-queue.html",
    "https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html",
    "https://docs.aws.amazon.com/vpc/latest/privatelink/vpc-endpoints-s3.html",
  ]
  const queue: Lab = {
    kind: "calculator",
    control: "Worker count",
    verb: "Measure drain time",
    options: ["65 workers", "50 workers"],
    observe(i) {
      const net = (i ? 50 : 65) * 6 - 300,
        minutes = net ? 54000 / net / 60 : Infinity
      return {
        reading: net
          ? "Net drain " + net + "/s. Backlog clears in " + minutes + " minutes."
          : "Net drain 0/s. The backlog never shrinks.",
        question: "Does this fleet clear the queue in ten minutes?",
        answer: net ? "Yes" : "No",
        foil: net ? "No" : "Yes",
        why: "Only capacity above incoming traffic drains old work.",
        trace: Array.from({ length: 11 }, (_, j) => Math.max(0, 54000 - net * 60 * j)),
      }
    },
  }
  const recovery: Lab = {
    kind: "calculator",
    control: "Standby design",
    verb: "Measure recovery",
    options: ["Warm standby", "Pilot light"],
    observe(i) {
      const time = i ? 45 : 12
      return {
        reading: "Recovery " + time + " min; data loss 2 min.",
        question: "Which target is met?",
        answer: i ? "Only data loss" : "Both recovery targets",
        foil: i ? "Both recovery targets" : "Only data loss",
        why: "Compare restoration time and data age separately.",
      }
    },
  }
  const cost: Lab = {
    kind: "calculator",
    control: "Traffic path",
    verb: "Price this path",
    options: ["S3 gateway endpoint", "Cross-AZ NAT"],
    observe(i) {
      const cost = i ? 20000 * (0.045 + 0.02) : 0
      return {
        reading: "Illustrative incremental network cost: $" + cost.toFixed(0) + " per month.",
        question: "Does this path add a per-GB network charge here?",
        answer: i ? "Yes" : "No",
        foil: i ? "No" : "Yes",
        why: "Same-Region S3 gateway endpoints have no endpoint charge.",
      }
    },
  }
  return [
    guided(
      "math/drain",
      "1.1/8",
      "Clear 54,000 messages",
      "Arrivals are 300/s. Each worker handles 6/s. Set the capacity and measure whether the backlog drains in ten minutes.",
      links[0],
      "Simulator",
      queue,
      "65 workers leave 90 messages/s of spare capacity."
    ),
    guided(
      "math/recover",
      "4.2/0",
      "Two recovery limits",
      "Restore service within 20 minutes and lose at most 5 minutes of data. Choose a standby design and run its rehearsal.",
      links[1],
      "Simulator",
      recovery,
      "Warm standby meets both modeled limits."
    ),
    guided(
      "math/route",
      "3.2/1",
      "Price a private S3 path",
      "Send 20,000 GB to same-Region S3. Select a path and price it. Cross-AZ NAT costs $0.065/GB in this exercise.",
      links[2],
      "Simulator",
      cost,
      "The existing NAT stays provisioned for other traffic."
    ),
  ]
}
export const capstoneRows = [
  [
    "Separate the bookings",
    "Changes for one booking must stay ordered. Different bookings can run concurrently.",
    "Which FIFO group key?",
    "Booking ID",
    "One airport-wide key",
    "Separate groups preserve parallelism.",
    "A refund may be retried. Protect it with…",
    "A persistent operation ID",
    "A longer visibility timeout",
    "A repeated effect needs idempotency.",
  ],
  [
    "Unstick a booking",
    "One invalid transition blocks a booking. Later changes rely on its outcome.",
    "Contain the fault in…",
    "The affected booking group",
    "Every airport worker",
    "Other groups can keep processing.",
    "Before replaying dependent updates…",
    "Repair and validate sequence",
    "Delete the failed transition silently",
    "Skipping a required change breaks state.",
  ],
  [
    "Avoid the expensive detour",
    "Private workers use NAT for same-Region S3. Keep NAT for other destinations.",
    "Which route targets S3?",
    "Gateway endpoint",
    "A public IP per worker",
    "Endpoint routing removes those bytes from NAT.",
    "Which savings belong to this change?",
    "Avoided variable NAT costs",
    "All NAT hourly costs",
    "The gateway still serves other traffic.",
  ],
  [
    "Hand off the writer",
    "A Region fails. The recovered database must own writes before booking traffic returns.",
    "First protect against…",
    "Concurrent writers",
    "An extra read replica",
    "Conflicting writes can diverge.",
    "After safe promotion, what moves?",
    "Validated client traffic",
    "Unvalidated writes first",
    "Health must include a working write path.",
  ],
  [
    "Reopen the terminal",
    "The restored homepage works. Boarding depends on booking writes and manifest reads.",
    "Which test justifies reopening?",
    "End-to-end boarding transaction",
    "One successful homepage request",
    "Test the business operation itself.",
    "After reopening, monitor…",
    "Customer error and backlog",
    "Only instance uptime",
    "Dependency failures can survive healthy hosts.",
  ],
]
