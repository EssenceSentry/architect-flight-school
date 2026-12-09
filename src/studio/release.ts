import { check, contract, control, type Frame, frame, type Mission } from "./model"
export const release: Mission = {
  id: "canary",
  domain: 5,
  title: "One bad release",
  concept: "Canary rollout & alarms",
  icon: "tower",
  task: "5.2",
  lesson: 4,
  time: "min",
  stationNames: ["Requests", "Stable version", "Candidate", "Alarm evaluator"],
  links: [
    [0, 1],
    [0, 2],
    [2, 3],
    [1, 3],
  ],
  measures: ["Candidate traffic", "Failed requests", "Alarm signal"],
  units: ["%", "requests", "%"],
  controls: [
    control("Traffic shift", "All at once", "10% for eight minutes", "50% for four minutes"),
    control("Alarm signal", "Aggregate error rate", "Candidate error rate", "Host CPU"),
    control("Evaluation window", "1 breach", "2 consecutive breaches", "5 consecutive breaches"),
  ],
  contracts: [
    contract(
      "Silent regression",
      "Prevent promotion of a faulty candidate, bound cumulative failed requests to 50, and roll back by minute 4.",
      "We process 1,000 requests/min. A new version causes 20% of its requests to fail while instance CPU stays normal. Our failure budget is fifty. At least one request must exercise the new release.",
      "Faulty release enters traffic"
    ),
    contract(
      "Cold start or regression?",
      "Promote a healthy candidate by minute 10. Avoid a rollback on its single cold-start spike. Lose at most 15 requests.",
      "The new version has an 8% error spike during its first minute and then behaves normally. We must distinguish a transient from a sustained regression and complete the deployment.",
      "One cold-start spike"
    ),
  ],
  assumptions:
    "One-minute windows, 1,000 requests per window, a 5% error threshold, and a simulated CPU probe that remains normal. The alarm evaluator counts consecutive breaches and rolls back before the next window. Traffic percentages, timing, and error rates are illustrative.",
  source: "https://docs.aws.amazon.com/codedeploy/latest/userguide/monitoring-create-alarms.html",
  simulate([shift, signal, window], v) {
    let rollback = -1,
      breaches = 0,
      errors = 0,
      promoted = -1
    const frames: Frame[] = []
    for (let t = 0; t < 14; t++) {
      const share =
        rollback >= 0
          ? 0
          : shift === 0
            ? 100
            : shift === 1 && t < 8
              ? 10
              : shift === 2 && t < 4
                ? 50
                : 100
      const rate = v ? (t === 0 ? 8 : 0) : 20,
        failed = Math.round((((1000 * share) / 100) * rate) / 100)
      errors += failed
      const observed = signal === 0 ? failed / 10 : signal === 1 && share ? rate : 0
      breaches = observed >= 5 ? breaches + 1 : 0
      let event = t === 0 ? "New version receives production traffic." : ""
      if (share === 100 && promoted < 0) {
        promoted = t
        event += " Candidate receives 100%."
      }
      if (breaches >= [1, 2, 5][window] && rollback < 0) {
        rollback = t + 1
        event += " Alarm trips; next window routes to stable."
      }
      if (t === rollback) event += " Rollback effective."
      frames.push(
        frame(
          [share, errors, observed],
          ["1,000/min", 100 - share + "% traffic", share + "% traffic", observed + "% signal"],
          [(100 - share) / 100, share / 100, share / 100, (100 - share) / 100],
          event.trim()
        )
      )
    }
    return {
      frames,
      checks: [
        check(
          v ? "Healthy version promoted" : "Faulty version contained",
          v
            ? promoted >= 0 && promoted <= 10 && rollback < 0
            : promoted < 0 && rollback > 0 && rollback <= 4,
          v
            ? `Full promotion ${promoted < 0 ? "never" : "at minute " + promoted}; rollback ${rollback < 0 ? "never" : "at minute " + rollback}.`
            : `Rollback ${rollback < 0 ? "never" : "at minute " + rollback}. Full exposure ${promoted < 0 ? "avoided" : "occurred"}.`
        ),
        check(
          "Customer error budget",
          errors <= (v ? 15 : 50),
          `${errors} requests failed. Budget ${v ? 15 : 50}.`
        ),
      ],
    }
  },
}
