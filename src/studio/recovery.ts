import { check, contract, control, type Frame, format, frame, type Mission } from "./model"
export const recovery: Mission = {
  id: "storm",
  domain: 4,
  title: "Storm over the hub",
  concept: "Regional recovery",
  icon: "radar",
  task: "4.2",
  lesson: 3,
  time: "min",
  stationNames: ["Booking clients", "Primary Region", "Replica Region", "Recovered writes"],
  links: [
    [0, 1],
    [1, 2],
    [0, 2],
    [2, 3],
  ],
  measures: ["Failed writes", "Seconds of data loss", "Standby traffic"],
  units: ["requests", "s", "%"],
  controls: [
    control(
      "Recovery stack",
      "Pilot light · 12 min",
      "Warm standby · 4 min",
      "Hot standby · 1 min"
    ),
    control("Replication lag", "6 minutes", "2 minutes", "30 seconds"),
    control(
      "Routing decision",
      "Cut over immediately",
      "Cut over after validation",
      "Manual at minute 26"
    ),
  ],
  contracts: [
    contract(
      "Regional outage",
      "The writer fails at minute 10. Restore all customer traffic within 9 minutes, lose at most 120 seconds of prior writes, and keep standby capacity within 5 cost units.",
      "I own the booking SLO. At minute ten the primary stops. Clients retry every minute. DNS caches converge over four minutes after cutover. Our rehearsal showed cold, warm, and hot standby take 12, 4, and 1 minutes to promote and validate. Our standby budget is five units.",
      "Primary Region unavailable"
    ),
    contract(
      "VIP reroute",
      "The VIP lane allows just 5 minutes to recover and at most 30 seconds of data loss. Keep standby spend within 9 cost units.",
      "The primary fails at minute ten. DNS caches can take four minutes to converge. We also forbid sending any writes to a recovery database before it is validated. We can afford nine units for this contract.",
      "Tight recovery window"
    ),
  ],
  assumptions:
    "Four equal client cohorts move over four one-minute steps following the route change. One hundred writes arrive per minute. The unavailable primary is fenced at minute 10. Recovery capacity costs 1, 5, or 9 illustrative units. RPO is the lag at the instant of failure. This model measures RTO when all cohorts can write again.",
  source:
    "https://docs.aws.amazon.com/whitepapers/latest/disaster-recovery-workloads-on-aws/disaster-recovery-options-in-the-cloud.html",
  simulate([stack, replication, route], v) {
    const ready = 10 + [12, 4, 1][stack],
      loss = [360, 120, 30][replication],
      switchAt = route === 0 ? 10 : route === 1 ? ready : 26
    let failed = 0,
      early = 0,
      restored = -1
    const frames: Frame[] = []
    for (let t = 0; t <= 35; t++) {
      const out = t >= 10,
        away = out ? Math.min(100, Math.max(0, (t - switchAt + 1) * 25)) : 0,
        ok = out ? (t >= ready ? away : 0) : 100
      if (out) {
        failed += 100 - ok
        if (t < ready) early += away
        if (restored < 0 && ok === 100) restored = t
      }
      const events = [
        t === 10 ? "Primary fenced; failure freezes the replicated position." : "",
        t === ready ? "Recovery writer promoted and validated." : "",
        t === switchAt ? "New DNS target published." : "",
        t === restored ? "All four client cohorts can write." : "",
      ].filter(Boolean)
      frames.push(
        frame(
          [failed, out ? loss : 0, away],
          [
            ok + "/100 served",
            out ? "Fenced" : "Writing",
            t < 10 ? "Replicating" : t < ready ? "Recovering" : "Writable",
            away + "% routed",
          ],
          [(100 - away) / 100, out ? 0 : 0.8, away / 100, t >= ready ? away / 100 : 0],
          events.join(" ")
        )
      )
    }
    const rto = restored - 10
    return {
      frames,
      checks: [
        check(
          "Recovery time",
          restored >= 0 && rto <= (v ? 5 : 9),
          `Every cohort recovered after ${rto} minutes. Target ${v ? 5 : 9}.`
        ),
        check(
          "Data loss",
          loss <= (v ? 30 : 120),
          `Replica lag was ${loss}s when the writer failed.`
        ),
        check(
          "Write routing",
          early === 0,
          `${early} write attempts reached recovery before validation.`
        ),
        check(
          "Standby budget",
          [1, 5, 9][stack] <= (v ? 9 : 5),
          `Standby cost ${[1, 5, 9][stack]} units; budget ${v ? 9 : 5}.`
        ),
      ],
    }
  },
}
export const migrate: Mission = {
  id: "cutover",
  domain: 4,
  title: "The last write",
  concept: "Database migration & CDC",
  icon: "database",
  task: "4.1",
  lesson: 2,
  time: "min",
  stationNames: ["Source writes", "Full load", "Change buffer", "Target database"],
  links: [
    [0, 2],
    [1, 3],
    [2, 3],
  ],
  measures: ["Rows copied", "CDC backlog", "Missing rows"],
  units: ["rows", "changes", "rows"],
  controls: [
    control("Copy bandwidth", "500 rows/min", "1,000 rows/min", "2,000 rows/min"),
    control("Change capture", "Snapshot only", "CDC · 450/min", "CDC · 1,350/min"),
    control("Cutover gate", "Open after copy", "Quiesce and drain", "Open at minute 15"),
  ],
  contracts: [
    contract(
      "Morning cutover",
      "Copy 12,000 rows, preserve every write, and reopen the target by minute 20. Source writers may pause for at most four minutes.",
      "The snapshot contains 12,000 rows. Writers add 400 rows/min until quiesced. Target apply starts the minute after the snapshot finishes. The application must have one authoritative writer. We have a four-minute maintenance window.",
      "Full-load completion"
    ),
    contract(
      "Market-day burst",
      "The source now adds 1,000 rows/min. Preserve every write and reopen by minute 14 with at most five minutes of write downtime.",
      "We have a larger replication instance available. Writes arrive while the initial snapshot copies. I care about the target containing the complete ordered prefix at cutover, not just a matching initial row count.",
      "Write surge"
    ),
  ],
  assumptions:
    "One tick is one minute of work. A full load and log capture can run together. Change apply starts on the following tick. Quiescing stops new writes after the copy, then lets CDC drain. An unprotected cutover accepts missing source writes as modeled loss. The exercise omits schema conversion, deletes, and network failures.",
  source: "https://docs.aws.amazon.com/dms/latest/userguide/CHAP_Task.CDC.html",
  simulate([band, capture, gate], v) {
    const rate = [500, 1000, 2000][band],
      arrival = v ? 1000 : 400,
      apply = [0, 450, 1350][capture]
    let copied = 0,
      writes = 0,
      applied = 0,
      opened = -1,
      paused = 0,
      missing = 0
    const frames: Frame[] = []
    for (let t = 1; t <= 45; t++) {
      let event = "",
        flowIn = 0,
        flowCopy = 0,
        flowApply = 0
      if (opened < 0) {
        const loaded = copied === 12000,
          quiet = loaded && gate === 1
        if (quiet) paused++
        else {
          writes += arrival
          flowIn = 1
        }
        if (!loaded) {
          flowCopy = Math.min(rate, 12000 - copied)
          copied += flowCopy
          if (copied === 12000) event = "Snapshot copy complete."
        }
        if (loaded && apply) {
          flowApply = Math.min(apply, writes - applied)
          applied += flowApply
        }
        const canOpen =
          gate === 0
            ? copied === 12000
            : gate === 1
              ? copied === 12000 && writes === applied
              : t === 15
        if (canOpen) {
          opened = t
          missing = 12000 - copied + writes - applied
          event += " Target opened for writes."
        }
        if (quiet && paused === 1) event += " Source writes quiesced."
      }
      frames.push(
        frame(
          [copied, capture ? writes - applied : 0, missing],
          [
            opened >= 0 ? "Fenced" : paused ? "Quiesced" : arrival + "/min",
            format(copied) + " copied",
            capture ? format(writes - applied) + " pending" : "Disabled",
            opened >= 0 ? "Open" : "Loading",
          ],
          [capture ? flowIn : 0, flowCopy / rate, apply ? flowApply / apply : 0],
          event.trim()
        )
      )
    }
    return {
      frames,
      checks: [
        check(
          "Complete data",
          opened >= 0 && missing === 0,
          opened < 0
            ? "Target never reached the cutover gate."
            : format(missing) + " source rows were absent at cutover."
        ),
        check(
          "Cutover deadline",
          opened >= 0 && opened <= (v ? 14 : 20),
          opened < 0
            ? "No cutover within 45 minutes."
            : `Opened at minute ${opened}; deadline ${v ? 14 : 20}.`
        ),
        check(
          "Write downtime",
          opened >= 0 && paused <= (v ? 5 : 4),
          `Source was quiesced for ${paused} minutes. Allowance ${v ? 5 : 4}.`
        ),
      ],
    }
  },
}
