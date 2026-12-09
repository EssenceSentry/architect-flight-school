import { missions } from "../studio/catalog"
import { dispatches } from "../tower/cases"
import { evaluateNetwork, networks } from "../tower/networks"
import { check, type Flight, guided, type Lab } from "./types"

const profiles: Record<string, number[][]> = {
  dispatch: [
    [0, 1, 1],
    [0, 1, 2],
  ],
  briefing: [
    [1, 1, 1],
    [1, 2, 0],
  ],
  manifest: [
    [1, 1, 0],
    [1, 2, 1],
  ],
  edge: [
    [1, 1, 1],
    [1, 1, 1],
  ],
  storm: [
    [1, 1, 1],
    [2, 2, 1],
  ],
  cutover: [
    [1, 2, 1],
    [2, 2, 1],
  ],
  canary: [
    [1, 1, 0],
    [1, 1, 1],
  ],
}
const tips: Record<string, string[]> = {
  dispatch: [
    "Fleet size trades time for worker cost.",
    "Scale on work waiting per worker.",
    "A saturated writer caps the entire pipeline.",
  ],
  briefing: [
    "Filter by tenant before selecting passages.",
    "Exclude ineligible revisions before ranking.",
    "Context size trades recall against cost.",
  ],
  manifest: [
    "Scope object access to the authorized carrier.",
    "Trust only the principals needed for this handoff.",
    "Encrypted reads need permission to decrypt.",
  ],
  edge: [
    "Use a cache key that distinguishes real response variants.",
    "TTL changes reuse and staleness.",
    "Targeted invalidation removes changed objects.",
  ],
  storm: [
    "Standby readiness consumes budget but shortens recovery.",
    "Replication lag determines the recovery point.",
    "Changing DNS before validation can send writes too early.",
  ],
  cutover: [
    "Copy bandwidth controls how quickly the baseline arrives.",
    "CDC must apply changes as fast as they accumulate.",
    "Stop new writes and drain pending changes before switching.",
  ],
  canary: [
    "Initial traffic share limits exposure.",
    "A candidate-specific metric can reveal a diluted regression.",
    "Alarm windows trade detection speed for transient tolerance.",
  ],
}
const targets: Record<string, (v: number) => string[]> = {
  dispatch: (v) => [
    "Empty by second 90",
    "Oldest age ≤ " + (v ? 8 : 12) + " s",
    "Budget ≤ " + (v ? 890 : 740) + " worker-seconds",
  ],
  briefing: (v) => [
    "Correct evidence for " + (v ? "12/12" : "11/12") + " requests",
    "Zero foreign chunks",
    "At most " + (v ? 12 : 36) + " chunks",
  ],
  manifest: () => ["Deny every unauthorized read", "Serve every authorized read"],
  edge: () => ["Zero incorrect responses", "Origin cost ≤ $3.50"],
  storm: (v) => [
    "Recover within " + (v ? 5 : 9) + " minutes",
    "Lose at most " + (v ? 30 : 120) + " seconds of writes",
    "Avoid unsafe writes",
    "Standby cost ≤ " + (v ? 9 : 5) + " units",
  ],
  cutover: (v) => [
    "Preserve every source write",
    "Reopen by minute " + (v ? 14 : 20),
    "Pause writes at most " + (v ? 5 : 4) + " minutes",
  ],
  canary: (v) => [
    v ? "Promote by minute 10" : "Roll back by minute 4",
    "At most " + (v ? 15 : 50) + " failed requests",
  ],
}
export function simulationFlights(): Flight[] {
  const out: Flight[] = []
  for (const m of missions)
    for (let v = 0; v < 2; v++) {
      const cfg = profiles[m.id][v],
        good = m.simulate(cfg, v)
      if (!good.checks.every((c) => c.pass))
        throw Error("Invalid teaching configuration: " + m.id + "/" + v)
      for (const [i, c] of m.controls.entries()) {
        const target = cfg[i],
          changed = c.options.map((_, j) => {
            const a = [...cfg]
            a[i] = j
            return m.simulate(a, v)
          })
        const foil = changed.findIndex((r, j) => j !== target && r.checks.some((k) => !k.pass))
        if (foil < 0) continue
        const before = changed[foil],
          criterion = before.checks.findIndex((k) => !k.pass),
          goal = targets[m.id](v)[criterion]
        const metricByCriterion: Record<string, number[]> = {
          dispatch: [0, 2, 1],
          briefing: [0, 1, 0],
          manifest: [2, 0],
          edge: [1, 2],
          storm: [2, 1, 0, 2],
          cutover: [2, 0, 1],
          canary: [0, 1],
        }
        const control: Lab = {
          kind: "simulation",
          control: c.label,
          verb: "Run simulation",
          options: [c.options[target], c.options[foil]],
          observe(choice) {
            const after = choice === 0 ? good : before,
              verdict = after.checks[criterion],
              axis = metricByCriterion[m.id][criterion]
            return {
              reading: verdict.evidence,
              question: "Target: " + goal + ". Was it met?",
              answer: verdict.pass ? "Requirement met" : "Requirement missed",
              foil: verdict.pass ? "Requirement missed" : "Requirement met",
              why: tips[m.id][i],
              trace: after.frames.map((f) => f.values[axis]),
              comparison: before.frames.map((f) => f.values[axis]),
              nodes: [m.measures[axis] + " (" + m.units[axis] + ")"],
            }
          },
        }
        out.push(
          guided(
            "sim/" + m.id + "/" + v + "/" + i,
            m.task + "/" + m.lesson,
            m.contracts[v].title + " · " + c.label,
            goal +
              ". Baseline: " +
              before.checks[criterion].evidence +
              " Pick a setting, run, and compare.",
            m.source,
            "Simulator",
            control,
            tips[m.id][i]
          )
        )
      }
    }
  return out
}
const solutions: Record<string, number[]> = {
  fanout: [0, 1, 2, 3, 4],
  hybrid: [0, 1, 2, 3, 4, 5],
  images: [0, 1, 2, 3],
  inspection: [0, 2, 4, 6],
}
const wireAnchor: Record<string, string> = {
  fanout: "1.1/0",
  hybrid: "1.3/0",
  images: "1.4/0",
  inspection: "1.4/2",
}
export function wiringFlights(): Flight[] {
  const out: Flight[] = []
  for (const n of networks) {
    const good = solutions[n.id],
      name = (id: string) => n.nodes.find((s) => s.id === id)!.label
    for (const [j, test] of n.tests.entries()) {
      const variants = n.links.map((_, i) =>
        good.includes(i) ? good.filter((x) => x !== i) : [...good, i]
      )
      const choices = variants
        .map((v, i) => ({ i, bad: evaluateNetwork(n, v)[j].checks }))
        .filter((x) => x.bad.some((c) => !c.pass))
      const pick = choices[j % choices.length],
        i = pick.i,
        k = pick.bad.findIndex((c) => !c.pass),
        d = test.deliveries[k]
      const link = n.links[i].map(name).join(" → "),
        action = good.includes(i) ? "Enable" : "Disable",
        alt = action === "Enable" ? "Disable" : "Enable"
      const control: Lab = {
        circuit: {
          nodes: n.nodes,
          links: n.links,
          active: good,
          adjustable: i,
          enabledChoice: good.includes(i) ? 0 : 1,
        },
        kind: "wiring",
        control: link,
        verb: "Test route",
        options: [action + " link", alt + " link"],
        observe(choice) {
          const result = evaluateNetwork(n, choice === 0 ? good : variants[i])[j].checks[k]
          return {
            reading:
              result.reason +
              ". " +
              (result.route
                ? result.route.map(name).join(" → ")
                : "No route from " + name(d.from) + " to " + name(d.to) + "."),
            question: "What did the route test establish?",
            answer: result.pass ? "Policy requirement met" : "Policy requirement missed",
            foil: result.pass ? "Policy requirement missed" : "Policy requirement met",
            why: d.denied
              ? "An isolation test succeeds when the prohibited route is absent."
              : d.via
                ? "Every delivery path must traverse the required checkpoint."
                : "The required destination must remain reachable.",
            nodes: result.route?.map(name) ?? [name(d.from), "No route", name(d.to)],
          }
        },
      }
      const objective = d.denied
        ? "Keep " + name(d.from) + " isolated from " + name(d.to)
        : "Deliver from " +
          name(d.from) +
          " to " +
          name(d.to) +
          (d.via ? " through " + name(d.via) : "")
      out.push(
        guided(
          "wire/" + n.id + "/" + j,
          wireAnchor[n.id],
          test.label,
          "Condition: " +
            test.event +
            ". " +
            objective +
            ". Switch the displayed link and test the route.",
          n.source,
          "Wiring",
          control,
          "Other links stayed fixed."
        )
      )
    }
  }
  return out
}
const deskAnchors: Record<string, string> = {
  baggage: "1.1/8",
  departures: "3.2/0",
  manifest: "2.2/0",
  migration: "4.1/2",
  canary: "5.2/4",
}
const deskBrief: Record<string, string> = {
  baggage: "Bag scans are piling up despite steady arrivals.",
  departures: "Origin requests tripled for the public departures feed.",
  manifest: "A partner lost access to encrypted manifests.",
  migration: "The booking database migration is falling behind.",
  canary: "An alarm paused the new boarding API rollout.",
}
export function investigationFlights(): Flight[] {
  const out: Flight[] = []
  for (const c of dispatches)
    for (let f = 0; f < 3; f++) {
      const p = c.probes.find((x) => x.readings.filter((v) => v === x.readings[f]).length === 1)!
      const generic = c.probes.find((x) => new Set(x.readings).size === 1)!
      const fault = c.faults[f],
        other = c.faults[(f + 1) % 3],
        anchor = deskAnchors[c.id],
        id = "desk/" + c.id + "/" + f
      const control: Lab = {
        kind: "incident",
        control: "Evidence request",
        verb: "Open observation",
        options: [p.name, generic.name],
        observe(i) {
          return {
            reading: (i === 0 ? p : generic).readings[f],
            question: "What does it support?",
            answer: i === 0 ? fault.cause : "Cause still ambiguous",
            foil: i === 0 ? other.cause : fault.cause,
            why:
              i === 0
                ? "Only this fault produces that reading."
                : "All three faults share this observation.",
          }
        },
      }
      out.push(
        guided(
          id + "/signal",
          anchor,
          c.title + " · signal " + (f + 1),
          deskBrief[c.id] + " Choose a diagnostic probe and open its observation.",
          c.aws,
          "Investigation",
          control,
          "Distinguish causes with a targeted reading.",
          "customer"
        )
      )
      out.push({
        id: id + "/repair",
        anchor,
        title: c.title + " · repair " + (f + 1),
        category: "Investigation",
        source: c.aws,
        role: "examiner",
        rule: p.readings[f],
        checks: [
          check(
            "Identify the fault.",
            fault.cause,
            other.cause,
            "The observation points to the affected component."
          ),
          check(
            "Which intervention addresses it?",
            fault.repair,
            other.repair,
            "Repair the diagnosed component, then verify recovery."
          ),
        ],
      })
    }
  return out
}
