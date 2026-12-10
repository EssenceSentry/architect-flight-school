export type Sequence = {
  kind: "sequence"
  prompt: string
  tiles: string[]
  why: string
}
export type Match = {
  kind: "match"
  prompt: string
  clues: [string, string]
  tiles: [string, string, string]
  why: string
}
export type Activity = Sequence | Match
const order = (prompt: string, a: string, b: string, c: string, why: string): Sequence => ({
  kind: "sequence",
  prompt,
  tiles: [a, b, c],
  why,
})
const match = (
  prompt: string,
  first: string,
  a: string,
  second: string,
  b: string,
  foil: string,
  why: string
): Match => ({ kind: "match", prompt, clues: [first, second], tiles: [a, b, foil], why })
export const activities: Record<string, Activity> = {
  "1.1/0": match(
    "Match the delivery contract.",
    "Shared work backlog",
    "SQS",
    "Independent copies",
    "SNS fanout",
    "Direct call to one worker",
    "A queue distributes work; a topic fans out."
  ),
  "1.1/2": order(
    "Build the historical query path.",
    "Capture records",
    "Land files in S3",
    "Query with Athena",
    "Capture and persist the records before querying them."
  ),
  "1.1/7": order(
    "Promote exactly what passed.",
    "Build image",
    "Test digest",
    "Deploy same digest",
    "Testing attaches evidence to the exact artifact."
  ),
  "1.2/2": match(
    "Match the response deadline.",
    "Interactive chat",
    "Streaming",
    "Nightly scoring",
    "Batch",
    "Embedding index",
    "The response deadline determines the serving mode."
  ),
  "1.2/3": order(
    "Trace a grounded answer.",
    "Retrieve passages",
    "Build context",
    "Generate answer",
    "Retrieved passages supply the model’s evidence."
  ),
  "1.3/3": match(
    "Match the resolver direction.",
    "Query enters AWS",
    "Inbound",
    "Query leaves AWS",
    "Outbound",
    "Zone apex",
    "Name direction from the VPC resolver’s perspective."
  ),
  "1.3/0": order(
    "Verify a redundant path.",
    "Establish alternate route",
    "Withdraw primary route",
    "Measure successful traffic",
    "Observe traffic after routing changes."
  ),
  "1.4/2": match(
    "Match the network control.",
    "Stateful instance traffic",
    "Security group",
    "Stateless subnet traffic",
    "Network ACL",
    "Route table",
    "Statefulness determines how return traffic is handled."
  ),
  "1.4/1": order(
    "Allocate a routable range.",
    "Inventory connected ranges",
    "Reserve unused CIDR",
    "Create VPC",
    "Reserve nonoverlapping space before deployment."
  ),
  "1.5/1": match(
    "Match the feature lookup.",
    "Current entity value",
    "Online store",
    "Historical training rows",
    "Offline store",
    "Routing table",
    "Current serving and historical training use different paths."
  ),
  "1.5/5": order(
    "Serve a cache miss.",
    "Read cache",
    "Fetch authoritative value",
    "Populate cache",
    "Only available authoritative data can fill the missing entry."
  ),
  "2.1/1": match(
    "Match the principal.",
    "Mobile app customer",
    "Cognito user pool",
    "EKS workload",
    "Pod IAM role",
    "Shared root credential",
    "Customers and workloads receive different identity mechanisms."
  ),
  "2.1/4": order(
    "Get an external workload session.",
    "Present trusted certificate",
    "Receive temporary credentials",
    "Sign AWS request",
    "The workload exchanges its identity for short-lived credentials."
  ),
  "2.2/3": match(
    "Match the cryptographic purpose.",
    "Verify publisher",
    "ML-DSA",
    "Establish shared secret",
    "ML-KEM",
    "SHA-256 alone",
    "Signing and key encapsulation serve different goals."
  ),
  "2.2/1": order(
    "Trace a re-encrypted request.",
    "Client sends HTTPS",
    "ALB terminates TLS",
    "ALB opens backend TLS",
    "Each TLS connection protects one hop."
  ),
  "2.3/1": match(
    "Match the evidence.",
    "API actor",
    "CloudTrail",
    "Resource configuration",
    "AWS Config",
    "AWS Budgets",
    "API events and configuration records answer different questions."
  ),
  "2.3/5": order(
    "Remediate vulnerable nodes.",
    "Identify affected nodes",
    "Apply tested patch",
    "Verify remediation",
    "Finding, fixing and verification are distinct actions."
  ),
  "2.4/4": match(
    "Match the evidence owner.",
    "AWS audit report",
    "AWS Artifact",
    "Your bucket settings",
    "Configuration records",
    "Pricing Calculator",
    "Provider evidence cannot establish your own settings."
  ),
  "2.4/5": order(
    "Validate a control.",
    "Define allowed behavior",
    "Exercise the boundary",
    "Record observed result",
    "Tests need expected behavior and recorded evidence."
  ),
  "2.5/2": order(
    "Execute an approved action.",
    "Propose exact action",
    "Obtain scoped approval",
    "Execute approved action",
    "The approval must precede the external effect."
  ),
  "2.5/0": match(
    "Match the safeguard.",
    "Filter model text",
    "Guardrails",
    "Authorize a tool call",
    "Permission check",
    "Temperature setting",
    "A content policy cannot grant permission."
  ),
  "3.1/0": match(
    "Match the demand profile.",
    "Steady eligible usage",
    "Savings Plans",
    "Interruptible batch",
    "Spot",
    "On-Demand Capacity Reservation alone",
    "Commitments and spare capacity address different patterns."
  ),
  "3.1/2": order(
    "Compare worker architectures.",
    "Fix workload target",
    "Benchmark both workers",
    "Compare cost per success",
    "Equal output makes the cost comparison meaningful."
  ),
  "3.2/0": order(
    "Remove useless cache variation.",
    "Compare origin responses",
    "Identify inert parameter",
    "Remove it from key",
    "Confirm responses are equivalent before merging cache entries."
  ),
  "3.2/4": match(
    "Match the connection need.",
    "One private service",
    "Interface endpoint",
    "Many routed networks",
    "Transit Gateway",
    "An object prefix",
    "Service access and network routing have different scopes."
  ),
  "3.3/5": match(
    "Choose a cost signal.",
    "Set spend threshold",
    "AWS Budgets",
    "Unusual spending",
    "Cost Anomaly Detection",
    "CloudTrail",
    "A budget tests a limit; anomaly detection tests a pattern."
  ),
  "3.3/4": order(
    "Allocate shared inference cost.",
    "Record tenant usage",
    "Apply category rates",
    "Reconcile with bill",
    "Per-tenant metering supports a checkable allocation."
  ),
  "3.4/2": match(
    "Match the limiting dimension.",
    "Operations per second",
    "IOPS",
    "Bytes per second",
    "Throughput",
    "Retention",
    "Bandwidth and operation count constrain different workloads."
  ),
  "3.4/5": order(
    "Choose archive retention.",
    "Define recovery window",
    "Check restore requirements",
    "Set retention policy",
    "Both historical reach and restore speed constrain retention."
  ),
  "4.1/2": order(
    "Finish a live database move.",
    "Stop source writes",
    "Drain and validate changes",
    "Switch writer",
    "The final state must be consistent before cutover."
  ),
  "4.1/4": match(
    "Name the migration change.",
    "Same VM design",
    "Rehost",
    "Managed database platform",
    "Replatform",
    "Retire",
    "Operational platform changes can preserve application behavior."
  ),
  "4.2/0": match(
    "Match the recovery measure.",
    "Time to restore",
    "RTO",
    "Tolerable data loss",
    "RPO",
    "TTL",
    "Recovery duration and recovered data age measure different things."
  ),
  "4.2/3": order(
    "Transfer write ownership.",
    "Fence old writer",
    "Promote recovery writer",
    "Route application writes",
    "A single valid writer prevents conflicting updates."
  ),
  "4.3/4": order(
    "Run a bounded fault test.",
    "Define steady state",
    "Inject bounded fault",
    "Compare observed outcome",
    "Measure against the predeclared hypothesis."
  ),
  "4.3/3": match(
    "Match the retention object.",
    "S3 object version",
    "Object Lock",
    "Backup recovery point",
    "Vault Lock",
    "Security group",
    "Apply immutability at the object being retained."
  ),
  "5.1/0": order(
    "Review infrastructure changes.",
    "Synthesize template",
    "Inspect change set",
    "Apply approved changes",
    "Review the proposed resource changes before applying them."
  ),
  "5.1/1": match(
    "Match the timing.",
    "Before resource creation",
    "Deployment check",
    "After manual changes",
    "Drift detection",
    "Cost allocation",
    "Prevention and later detection address different moments."
  ),
  "5.2/0": order(
    "Release the tested bytes.",
    "Build artifact",
    "Test artifact",
    "Promote artifact",
    "Promotion preserves the tested artifact identity."
  ),
  "5.2/1": match(
    "Match the software check.",
    "Identify publisher",
    "Verify signature",
    "Find vulnerable packages",
    "Scan dependencies",
    "Check image size",
    "Provenance and known exposure need separate checks."
  ),
  "5.3/0": match(
    "Match the observation.",
    "One request path",
    "Distributed trace",
    "Weekly error rate",
    "Metric series",
    "IAM policy",
    "Traces follow a request; metrics summarize many requests."
  ),
  "5.3/6": order(
    "Assess reliability risk.",
    "Define success indicator",
    "Set objective",
    "Measure budget burn",
    "The objective gives observed failures a budget."
  ),
  "5.4/4": order(
    "Run an incident repair.",
    "Confirm preconditions",
    "Apply scoped repair",
    "Verify customer recovery",
    "Verification closes the loop after the repair."
  ),
  "5.4/2": match(
    "Match the scaling signal.",
    "Worker queue pressure",
    "Backlog per worker",
    "Database write pressure",
    "Write throttling",
    "User registrations",
    "Use a signal tied to the constrained resource."
  ),
}
