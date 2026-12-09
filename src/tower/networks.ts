export type Station = { id: string; label: string; x: number; y: number }
export type Link = [string, string]
type Delivery = { from: string; to: string; stops?: string[]; denied?: boolean; via?: string }
export type Scenario = { label: string; event: string; deliveries: Delivery[] }
export type Network = {
  id: string
  title: string
  task: string
  source: string
  brief: string
  assumptions: string
  nodes: Station[]
  links: Link[]
  starter: number[]
  tests: Scenario[]
}
const site = (id: string, label: string, x: number, y: number): Station => ({ id, label, x, y })
const delivery = (from: string, to: string, stops: string[] = [], via?: string): Delivery => ({
  from,
  to,
  stops,
  via,
})
const block = (from: string, to: string): Delivery => ({ from, to, denied: true })
const test = (label: string, event: string, ...deliveries: Delivery[]): Scenario => ({
  label,
  event,
  deliveries,
})
export const networks: Network[] = [
  {
    id: "fanout",
    title: "One event, two boarding systems",
    task: "1.1",
    source: "https://docs.aws.amazon.com/sns/latest/dg/sns-sqs-as-subscriber.html",
    brief:
      "Both the gate display and the audit worker must receive each boarding event through their own durable queue. A paused worker must leave the other branch usable.",
    assumptions:
      "Arrows represent application delivery or a worker polling its queue. Each active route is permitted by policy. Direct calls bypass buffering. The tests check topology, not delivery timing or exactly-once processing.",
    nodes: [
      site("app", "Boarding API", 9, 50),
      site("sns", "SNS topic", 33, 50),
      site("gateq", "Gate queue", 58, 23),
      site("auditq", "Audit queue", 58, 77),
      site("gate", "Gate worker", 86, 23),
      site("audit", "Audit worker", 86, 77),
    ],
    links: [
      ["app", "sns"],
      ["sns", "gateq"],
      ["sns", "auditq"],
      ["gateq", "gate"],
      ["auditq", "audit"],
      ["sns", "gate"],
      ["sns", "audit"],
      ["gateq", "audit"],
      ["auditq", "gate"],
    ],
    starter: [0, 1, 3, 6],
    tests: [
      test(
        "Deliver both copies",
        "Normal operation",
        delivery("app", "gate", [], "gateq"),
        delivery("app", "audit", [], "auditq")
      ),
      test(
        "Gate worker paused",
        "Gate worker offline",
        delivery("app", "gateq", ["gate"]),
        delivery("app", "audit", ["gate"], "auditq")
      ),
      test(
        "Audit worker paused",
        "Audit worker offline",
        delivery("app", "auditq", ["audit"]),
        delivery("app", "gate", ["audit"], "gateq")
      ),
      test(
        "Keep subscriptions isolated",
        "Inspect cross-queue routes",
        block("gateq", "audit"),
        block("auditq", "gate")
      ),
    ],
  },
  {
    id: "hybrid",
    title: "Keep the terminal connected",
    task: "1.3",
    source: "https://docs.aws.amazon.com/directconnect/latest/UserGuide/resiliency_toolkit.html",
    brief:
      "A terminal must reach bookings and cargo over dedicated connectivity after losing either colocation site. Its guest network must remain isolated from the AWS workloads.",
    assumptions:
      "Each DX site represents an independent router, circuit and location using a transit VIF. The DX gateway and associated transit gateway are represented by a single routing hub. Active arrows imply routes and advertisements in both directions; the diagram follows outbound traffic.",
    nodes: [
      site("ops", "Terminal LAN", 10, 27),
      site("guest", "Guest Wi-Fi", 10, 77),
      site("east", "DX site A", 35, 23),
      site("west", "DX site B", 35, 77),
      site("hub", "DX / TGW hub", 59, 50),
      site("book", "Bookings VPC", 86, 23),
      site("cargo", "Cargo VPC", 86, 77),
    ],
    links: [
      ["ops", "east"],
      ["ops", "west"],
      ["east", "hub"],
      ["west", "hub"],
      ["hub", "book"],
      ["hub", "cargo"],
      ["guest", "east"],
      ["guest", "west"],
      ["guest", "hub"],
    ],
    starter: [0, 2, 4, 5, 6],
    tests: [
      test(
        "Private connectivity",
        "Both sites available",
        delivery("ops", "book"),
        delivery("ops", "cargo")
      ),
      test(
        "Lose colocation A",
        "DX site A offline",
        delivery("ops", "book", ["east"]),
        delivery("ops", "cargo", ["east"])
      ),
      test(
        "Lose colocation B",
        "DX site B offline",
        delivery("ops", "book", ["west"]),
        delivery("ops", "cargo", ["west"])
      ),
      test(
        "Guest isolation",
        "Guest route propagation",
        block("guest", "book"),
        block("guest", "cargo")
      ),
    ],
  },
  {
    id: "images",
    title: "Launch tasks in an isolated VPC",
    task: "1.4",
    source: "https://docs.aws.amazon.com/AmazonECR/latest/userguide/vpc-endpoints.html",
    brief:
      "A private Fargate task pulls from a regional private ECR repository and ships logs without internet egress. Wire each dependency to the approved endpoint.",
    assumptions:
      "Fargate platform 1.4.0 or later, Linux image already in ECR. Private DNS, security groups, endpoint policies, IAM, route-table associations and subnet coverage are preconfigured. Arrows are distinct workload dependencies; the S3 gateway route serves image layers.",
    nodes: [
      site("task", "Fargate task", 10, 48),
      site("api", "ECR API", 38, 14),
      site("dkr", "ECR DKR", 38, 39),
      site("s3", "S3 gateway", 38, 65),
      site("log", "Logs endpoint", 38, 89),
      site("nat", "NAT egress", 70, 55),
      site("net", "Internet", 90, 55),
    ],
    links: [
      ["task", "api"],
      ["task", "dkr"],
      ["task", "s3"],
      ["task", "log"],
      ["task", "nat"],
      ["nat", "net"],
    ],
    starter: [0, 1, 4, 5],
    tests: [
      test("Registry authorization", "Private API request", delivery("task", "api")),
      test(
        "Manifest and layers",
        "Cold image pull",
        delivery("task", "dkr"),
        delivery("task", "s3")
      ),
      test("Log delivery", "Task emits a log", delivery("task", "log")),
      test(
        "Egress boundary",
        "Private-only requirement",
        block("task", "nat"),
        block("task", "net")
      ),
    ],
  },
  {
    id: "inspection",
    title: "Keep both directions inspected",
    task: "1.4",
    source: "https://docs.aws.amazon.com/network-firewall/latest/developerguide/architectures.html",
    brief:
      "Route the application request and its reply through the same stateful inspection endpoint. A shorter bypass in either direction breaks the policy.",
    assumptions:
      "This exercise models one Availability Zone and a stateful flow. The request and response routing tables are separate logical nodes. Arrows represent effective routes for this prefix, not physical cables. The two firewall nodes represent distinct state stores.",
    nodes: [
      site("in", "App outbound", 10, 22),
      site("reply", "Peer reply", 10, 77),
      site("fwA", "Firewall A", 50, 22),
      site("fwB", "Firewall B", 50, 77),
      site("peer", "Peer ingress", 88, 22),
      site("app", "App return", 88, 77),
    ],
    links: [
      ["in", "fwA"],
      ["in", "fwB"],
      ["fwA", "peer"],
      ["fwB", "peer"],
      ["reply", "fwA"],
      ["reply", "fwB"],
      ["fwA", "app"],
      ["fwB", "app"],
      ["in", "peer"],
      ["reply", "app"],
    ],
    starter: [0, 2, 5, 7],
    tests: [
      test(
        "Outbound inspection",
        "Approved endpoint A for this flow",
        delivery("in", "peer", [], "fwA")
      ),
      test(
        "Symmetric return",
        "Reply must hit the same state store",
        delivery("reply", "app", [], "fwA")
      ),
      test(
        "Fail closed",
        "Endpoint A unavailable",
        { from: "in", to: "peer", stops: ["fwA"], denied: true },
        { from: "reply", to: "app", stops: ["fwA"], denied: true }
      ),
    ],
  },
]
export const networkById = new Map(networks.map((n) => [n.id, n]))
export function path(
  n: Network,
  enabled: number[],
  from: string,
  to: string,
  stops: string[] = []
): string[] | null {
  const visited = new Set(stops)
  if (visited.has(from) || visited.has(to)) return null
  const queue = [[from]]
  visited.add(from)
  for (const route of queue) {
    const end = route[route.length - 1]
    if (end === to) return route
    for (const i of enabled) {
      const [a, b] = n.links[i]
      if (a === end && !visited.has(b)) {
        visited.add(b)
        queue.push([...route, b])
      }
    }
  }
  return null
}
export function evaluateNetwork(n: Network, enabled: number[]) {
  return n.tests.map((s) => ({
    scenario: s,
    checks: s.deliveries.map((d) => {
      const actual = path(n, enabled, d.from, d.to, d.stops)
      const bypass = d.via ? path(n, enabled, d.from, d.to, [...(d.stops ?? []), d.via]) : null
      const pass = d.denied ? !actual : !!actual && !bypass
      return {
        delivery: d,
        pass,
        route: bypass ?? actual,
        reason: d.denied
          ? actual
            ? "Unwanted path exists"
            : "Isolated as required"
          : !actual
            ? "No delivery path"
            : bypass
              ? "Required checkpoint bypassed"
              : "Delivered on an approved path",
      }
    }),
  }))
}
export function solved(n: Network, links: number[]) {
  return evaluateNetwork(n, links).every((r) => r.checks.every((c) => c.pass))
}
