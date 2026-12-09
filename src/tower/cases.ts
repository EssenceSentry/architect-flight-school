export type Fault = { cause: string; repair: string; reason: string }
export type Probe = { name: string; minutes: number; readings: [string, string, string] }
export type Dispatch = {
  id: string
  title: string
  system: string
  page: string
  task: string
  aws: string
  faults: [Fault, Fault, Fault]
  probes: Probe[]
}
const fault = (cause: string, repair: string, reason: string): Fault => ({ cause, repair, reason })
const probe = (name: string, minutes: number, ...readings: [string, string, string]): Probe => ({
  name,
  minutes,
  readings,
})
export const dispatches: Dispatch[] = [
  {
    id: "baggage",
    title: "Baggage events are falling behind",
    system: "SQS → Lambda → baggage ledger",
    page: "The oldest unread scan is nine minutes old. Arrivals are steady. Gate crews want the queue moving again without losing a bag event.",
    task: "1.1",
    aws: "https://docs.aws.amazon.com/lambda/latest/dg/services-sqs-errorhandling.html",
    faults: [
      fault(
        "The consumer hits its reserved concurrency ceiling",
        "Raise the reserved concurrency within downstream capacity",
        "Healthy invocations finish promptly, but the cap leaves too few workers for the arrival rate. Check downstream headroom before increasing concurrency."
      ),
      fault(
        "One invalid record makes whole batches retry",
        "Quarantine the bad record through redrive and enable partial batch responses",
        "The same successful records return alongside a repeat offender. Handle each record, report individual failures and keep a dead-letter path for investigation."
      ),
      fault(
        "The downstream ledger is slow",
        "Restore ledger capacity and limit consumer pressure during recovery",
        "Adding pollers increases pressure on the constrained dependency. Downstream timings account for nearly the entire invocation."
      ),
    ],
    probes: [
      probe(
        "Inspect concurrency and throttles",
        2,
        "Reserved 12; concurrent 12/12; throttles 240/min. Ledger has headroom.",
        "Concurrent 8/80; throttles 0/min.",
        "Concurrent 8/80; throttles 0/min."
      ),
      probe(
        "Trace record identifiers across retries",
        2,
        "Distinct scan IDs dominate. No repeat offender.",
        "Every failed batch includes scan ZX-42; nine successful siblings return each time.",
        "Distinct scan IDs dominate. No repeat offender."
      ),
      probe(
        "Break down invocation latency",
        3,
        "Ledger p95 32 ms; Lambda p95 85 ms.",
        "Ledger p95 32 ms; Lambda p95 85 ms.",
        "Ledger p95 4.8 s; Lambda p95 4.9 s. Write capacity is saturated."
      ),
      probe(
        "Count arrivals at the scanner",
        1,
        "900 scans/min, unchanged.",
        "900 scans/min, unchanged.",
        "900 scans/min, unchanged."
      ),
    ],
  },
  {
    id: "departures",
    title: "The departure board is expensive",
    system: "Passenger app → CloudFront → origin",
    page: "Origin requests for a public departures feed tripled after a rollout. The feed has a 60-second freshness objective. Find the reason before changing the cache.",
    task: "3.2",
    aws: "https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/controlling-the-cache-key.html",
    faults: [
      fault(
        "A unique request tag fragments the cache key",
        "Exclude the inert request tag from the cache key",
        "The tag changes on every request and never changes the public response. The feed version and locale still distinguish real representations."
      ),
      fault(
        "The deployed cache policy disables caching",
        "Restore the approved 60-second cache policy",
        "All TTL limits are zero. An otherwise reusable response is fetched for every viewer."
      ),
      fault(
        "The release pipeline invalidates the feed every few seconds",
        "Replace repeated broad invalidations with targeted publication",
        "Requests reuse the same key and the TTL permits caching, but invalidation removes objects before they can absorb traffic."
      ),
    ],
    probes: [
      probe(
        "Compare keys for identical feed requests",
        2,
        "1,000 requests produced 997 keys. Only the trace tag varies.",
        "1,000 requests produced 2 locale keys.",
        "1,000 requests produced 2 locale keys."
      ),
      probe(
        "Read effective TTL bounds",
        2,
        "Effective TTL 60 s for the feed.",
        "Minimum, default and maximum TTL are zero.",
        "Effective TTL 60 s for the feed."
      ),
      probe(
        "Audit distribution invalidations",
        3,
        "No invalidations in the last hour.",
        "No invalidations in the last hour.",
        "The release bot invalidated /boards/* every 5 seconds."
      ),
      probe(
        "Check passenger volume",
        1,
        "Viewer traffic flat at 45,000/min.",
        "Viewer traffic flat at 45,000/min.",
        "Viewer traffic flat at 45,000/min."
      ),
    ],
  },
  {
    id: "manifest",
    title: "The partner cannot read manifests",
    system: "Partner role → S3 object → KMS key",
    page: "A partner that previously read encrypted handoff documents now gets AccessDenied. Restore the approved read path for this one role and prefix.",
    task: "2.2",
    aws: "https://docs.aws.amazon.com/kms/latest/developerguide/key-policy-modifying-external-accounts.html",
    faults: [
      fault(
        "The bucket policy lost the partner grant",
        "Restore the prefix-scoped bucket grant for the partner role",
        "Cross-account object access needs permission from the resource account as well as the caller. The KMS grants alone cannot authorize GetObject."
      ),
      fault(
        "The customer-managed key no longer trusts the partner",
        "Restore the scoped Decrypt grant in the key policy",
        "The caller has the required identity permissions and S3 grants access. The missing authorization is on the encryption key in the owner account."
      ),
      fault(
        "The caller's identity policy no longer allows Decrypt",
        "Restore the partner role's Decrypt permission for this key",
        "The key owner still authorizes the partner. Cross-account KMS access also needs permission in the caller's account."
      ),
    ],
    probes: [
      probe(
        "Diff the bucket access policy",
        2,
        "The approved partner statement for handoff/* disappeared at 08:10.",
        "The partner's prefix-scoped GetObject grant is intact.",
        "The partner's prefix-scoped GetObject grant is intact."
      ),
      probe(
        "Review the key owner's authorizations",
        2,
        "The scoped partner authorization is present.",
        "The partner principal is absent from the key policy. No KMS grant covers it.",
        "The scoped partner authorization is present."
      ),
      probe(
        "Review effective caller permissions",
        3,
        "The role allows GetObject and kms:Decrypt for the approved resources.",
        "The role allows GetObject and kms:Decrypt for the approved resources.",
        "GetObject is allowed; the identity policy no longer includes kms:Decrypt."
      ),
      probe(
        "Verify object ownership",
        1,
        "Bucket owner owns the object; ACLs disabled.",
        "Bucket owner owns the object; ACLs disabled.",
        "Bucket owner owns the object; ACLs disabled."
      ),
    ],
  },
  {
    id: "migration",
    title: "The cutover clock is slipping",
    system: "Source database → AWS DMS → target",
    page: "CDC is running but the migrated booking database is minutes behind. A cutover now would violate the agreed data-loss objective. Locate the bottleneck.",
    task: "4.1",
    aws: "https://docs.aws.amazon.com/dms/latest/userguide/CHAP_Monitoring.html",
    faults: [
      fault(
        "Source log capture is falling behind",
        "Remove the source log-read bottleneck before cutover",
        "Source and target latency rise together, and target apply keeps up with what it receives. Inspect source I/O and log access first."
      ),
      fault(
        "The target is constrained on writes",
        "Restore target write capacity and let the apply backlog drain",
        "Changes are captured promptly, but target storage throttling prevents apply from catching up. Wait for validation before switching."
      ),
      fault(
        "A long target transaction blocks the apply worker",
        "Resolve the blocking target transaction with its owner",
        "The capture path is current and storage has headroom. The apply worker is waiting for a lock on the destination table."
      ),
    ],
    probes: [
      probe(
        "Compare capture and apply latency",
        2,
        "CDCLatencySource 240 s; CDCLatencyTarget 242 s. Target apply idle between batches.",
        "CDCLatencySource 1 s; CDCLatencyTarget 242 s. Changes queue for apply.",
        "CDCLatencySource 1 s; CDCLatencyTarget 242 s. Changes queue for apply."
      ),
      probe(
        "Inspect target storage pressure",
        2,
        "Target write latency 2 ms, no throttling.",
        "Target write latency 450 ms; write throughput pinned at its provisioned limit.",
        "Target write latency 2 ms, no throttling."
      ),
      probe(
        "Inspect target lock waits",
        3,
        "No blocking transaction on the destination.",
        "No blocking transaction on the destination.",
        "Apply has waited 235 s on an open maintenance transaction."
      ),
      probe(
        "Check the replication task state",
        1,
        "Task running; full load complete.",
        "Task running; full load complete.",
        "Task running; full load complete."
      ),
    ],
  },
  {
    id: "canary",
    title: "The boarding API rollout stalls",
    system: "CodeDeploy → Lambda alias → two versions",
    page: "Operations paused a weighted rollout after a dashboard alert. We need to decide whether to roll back the new code or repair an unrelated operational problem.",
    task: "5.2",
    aws: "https://docs.aws.amazon.com/lambda/latest/dg/configuring-alias-routing.html",
    faults: [
      fault(
        "The new version mishandles valid booking requests",
        "Roll back the alias and repair the new handler",
        "Only requests executed on the new version fail on the same fixtures. Keeping the affected version in rotation continues the regression."
      ),
      fault(
        "Both versions are affected by a shared dependency",
        "Restore the shared booking dependency before resuming rollout",
        "Per-version failures move together and the dependency is unhealthy. Changing the alias cannot restore that shared service."
      ),
      fault(
        "The alarm divides by the wrong request count",
        "Correct the alarm denominator and validate it with per-version results",
        "The underlying requests succeed on both versions. The reported fraction uses requests from a small tenant as its denominator."
      ),
    ],
    probes: [
      probe(
        "Replay a fixture against both versions",
        2,
        "Old 100/100 success; new 62/100. Same input, same downstream health.",
        "Old 61/100 success; new 63/100. Both show dependency timeouts.",
        "Old 100/100 success; new 100/100. End-to-end samples are healthy."
      ),
      probe(
        "Call the shared dependency health path",
        2,
        "Shared dependency healthy across all zones.",
        "Shared booking dependency times out from both versions.",
        "Shared dependency healthy across all zones."
      ),
      probe(
        "Review alarm metric math",
        3,
        "The denominator covers all invocations of the monitored alias.",
        "The denominator covers all invocations of the monitored alias.",
        "Numerator is alias-wide; denominator is requests from tenant X only."
      ),
      probe(
        "Read the rollout percentage",
        1,
        "Canary weight 10%.",
        "Canary weight 10%.",
        "Canary weight 10%."
      ),
    ],
  },
]
export const dispatchById = new Map(dispatches.map((c) => [c.id, c]))
