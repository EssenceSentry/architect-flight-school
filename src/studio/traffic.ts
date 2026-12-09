import { check, contract, control, type Frame, format, frame, type Mission, seeded } from "./model"
export const dispatch: Mission = {
  id: "dispatch",
  domain: 1,
  title: "Midnight dispatch",
  concept: "Backpressure & scaling",
  icon: "radio",
  task: "1.1",
  lesson: 8,
  time: "s",
  stationNames: ["Gate scanners", "SQS backlog", "ECS workers", "Booking store"],
  links: [
    [0, 1],
    [1, 2],
    [2, 3],
  ],
  measures: ["Backlog", "Active workers", "Oldest message"],
  units: ["messages", "workers", "s"],
  controls: [
    control("Initial fleet", "2 workers", "5 workers", "9 workers"),
    control("Scaling signal", "Fixed fleet", "Backlog per worker", "Scheduled pre-warm"),
    control("Downstream write capacity", "120 / second", "230 / second", "390 / second"),
  ],
  contracts: [
    contract(
      "Boarding wave",
      "Drain the backlog by second 90. Keep the oldest message at or below 12 seconds and consume at most 740 worker-seconds.",
      "I run boarding operations. Our regular burst starts at second 20 and lasts 25 seconds. Normal input is 70 messages/s; the peak is 280/s. We pay for workers while they warm and run. At most twelve seconds of queue age is acceptable.",
      "Scheduled gate opening"
    ),
    contract(
      "Early diversion",
      "An unscheduled diversion moves the 25-second burst to second 5. Keep oldest age at or below 8 seconds, empty the queue by second 90, and use at most 890 worker-seconds.",
      "I manage diverted aircraft. The same 280/s burst arrives early. Predictable pre-warming alone has failed our eight-second freshness promise before. Workers require six seconds to become productive.",
      "Diversion at second 5"
    ),
  ],
  assumptions:
    "One-second FIFO age buckets. Each active worker handles 36 messages/s. The queue scaler adds two workers after backlog per active worker exceeds 65, with a six-second startup and cooldown. Scheduled scaling requests six workers at second 14. Extra workers retire after second 55 once the queue empties. Database rates and traffic are exercise inputs.",
  source: "https://docs.aws.amazon.com/autoscaling/ec2/userguide/as-using-sqs-queue.html",
  simulate([initial, scale, db], v) {
    const start = v ? 5 : 20,
      base = [2, 5, 9][initial],
      limit = [120, 230, 390][db]
    let workers = base,
      pending = 0,
      ready = 0,
      total = 0,
      peakAge = 0,
      backlog = 0
    const queue: { t: number; n: number }[] = [],
      frames: Frame[] = []
    for (let t = 0; t <= 90; t++) {
      let event =
        t === start ? "Arrival rate jumps to 280/s." : t === start + 25 ? "The burst ends." : ""
      const incoming = t >= start && t < start + 25 ? 280 : 70
      if (pending && t === ready) {
        workers += pending
        pending = 0
        event += " New workers become ready."
      }
      queue.push({ t, n: incoming })
      backlog += incoming
      let capacity = Math.min(workers * 36, limit, backlog)
      const served = capacity
      while (capacity > 0 && queue.length) {
        const q = queue[0],
          n = Math.min(q.n, capacity)
        q.n -= n
        capacity -= n
        backlog -= n
        if (!q.n) queue.shift()
      }
      const age = queue.length ? t - queue[0].t : 0
      peakAge = Math.max(age, peakAge)
      if (
        !pending &&
        ((scale === 1 && backlog / workers > 65 && workers < 13) || (scale === 2 && t === 14))
      ) {
        pending = scale === 2 ? 6 : 2
        ready = t + 6
        event += " Additional workers begin warming."
      }
      if (t > 55 && !backlog && workers > base) {
        workers = base
        event += " Extra workers retire."
      }
      total += workers + pending
      frames.push(
        frame(
          [backlog, workers, age],
          [incoming + "/s", format(backlog) + " queued", workers + " active", served + " writes/s"],
          [incoming / 280, served / 390, served / 390],
          event.trim()
        )
      )
    }
    return {
      frames,
      checks: [
        check("Queue drained", backlog === 0, `${backlog} messages remain at second 90.`),
        check(
          "Freshness target",
          peakAge <= (v ? 8 : 12),
          `Oldest observed message was ${peakAge}s. Limit ${v ? 8 : 12}s.`
        ),
        check(
          "Fleet budget",
          total <= (v ? 890 : 740),
          `${total} worker-seconds consumed. Allowance ${v ? 890 : 740}.`
        ),
      ],
    }
  },
}
export const cache: Mission = {
  id: "edge",
  domain: 3,
  title: "The concourse cache",
  concept: "Cache keys & origin cost",
  icon: "globe",
  task: "3.2",
  lesson: 0,
  time: "batch",
  stationNames: ["Travelers", "CloudFront", "Origin", "Responses"],
  links: [
    [0, 1],
    [1, 2],
    [1, 3],
    [2, 3],
  ],
  measures: ["Origin fetches", "Wrong responses", "Origin cost"],
  units: ["requests", "responses", "USD"],
  controls: [
    control("Cache key", "Path only", "Path + language", "Path + language + request ID"),
    control("TTL", "1 batch", "8 batches", "60 batches"),
    control(
      "Content updates",
      "Wait for expiry",
      "Invalidate changed path",
      "Flush the entire cache"
    ),
  ],
  contracts: [
    contract(
      "Bilingual departure board",
      "Serve the right language and board revision to every traveler. Spend at most $3.50 on origin traffic.",
      "We serve English and Spanish variants of 12 board pages. Each batch contains 50 reads. Board 0 changes at batches 12 and 23. Correctness includes language and revision. Origin reads cost a modeled $0.012 each.",
      "Board revision"
    ),
    contract(
      "Frequent schedule changes",
      "Now four boards get a staggered update every three batches. Keep all responses correct and origin cost at or below $3.50.",
      "Same two languages and 12 boards. A changed board takes priority over the rest of the site. We pay per origin fetch. The revision feed identifies the changed path precisely.",
      "Frequent revisions"
    ),
  ],
  assumptions:
    "One simulated edge location, an unlimited cache, and 50 requests per batch. Cache expiry occurs before a read at the expiry batch. Each origin fetch costs an illustrative $0.012. Edge and invalidation charges are omitted. Repeat runs use the same request stream.",
  source:
    "https://docs.aws.amazon.com/AmazonCloudFront/latest/DeveloperGuide/understanding-the-cache-key.html",
  simulate([key, ttl, change], v) {
    const rng = seeded(502),
      cache = new Map<string, { lang: number; rev: number; expiry: number; page: number }>(),
      revs = Array(12).fill(0),
      frames: Frame[] = []
    let fetches = 0,
      wrong = 0
    for (let t = 0; t < 36; t++) {
      const updated = v ? (t > 0 && t % 3 === 0 ? (t / 3) % 4 : -1) : [12, 23].includes(t) ? 0 : -1
      let event = ""
      if (updated >= 0) {
        revs[updated]++
        event = "Board " + updated + " changes revision."
        if (change === 2) cache.clear()
        if (change === 1)
          for (const [id, item] of cache) if (item.page === updated) cache.delete(id)
      }
      let hits = 0
      for (let r = 0; r < 50; r++) {
        const page = Math.floor(rng() * 12),
          lang = Math.floor(rng() * 2),
          id = key === 0 ? String(page) : key === 1 ? `${page}/${lang}` : `${t}/${r}`
        let obj = cache.get(id)
        if (!obj || obj.expiry <= t) {
          obj = { page, lang, rev: revs[page], expiry: t + [1, 8, 60][ttl] }
          cache.set(id, obj)
          fetches++
        } else hits++
        if (obj.lang !== lang || obj.rev !== revs[page]) wrong++
      }
      frames.push(
        frame(
          [fetches, wrong, Number((fetches * 0.012).toFixed(3))],
          ["50 reads", hits + " hits", 50 - hits + " fetches", wrong + " wrong total"],
          [1, (50 - hits) / 50, hits / 50, (50 - hits) / 50],
          event
        )
      )
    }
    return {
      frames,
      checks: [
        check(
          "Correct content",
          wrong === 0,
          `${wrong} of 1,800 responses had a wrong language or revision.`
        ),
        check(
          "Origin budget",
          fetches * 0.012 <= 3.5,
          `${fetches} origin reads × $0.012 = $${(fetches * 0.012).toFixed(2)}. Budget $3.50.`
        ),
      ],
    }
  },
}
