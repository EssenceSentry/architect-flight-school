import * as Plot from "@observablehq/plot"
import { ArrowRight, Check, ChevronRight, Ticket } from "lucide-react"
import type { ReactNode } from "react"
import { labelWidth, PlotFigure } from "../blocks/plot-figure"
import { requestTutor } from "../course/instruments"
import { hasClassroomBackend, hasPersonalKey } from "../course/personal-tutor"
import { type Bench, exercise, type Minutes, type Run, respond, tileOrder } from "../minute/model"
import {
  artifacts,
  chargesAt,
  cutoverStage,
  interviewQuestions,
  ledgerDigest,
  moveCutover,
  priceSheet,
  quote,
  replay,
  reviewEvidence,
  routeNodes,
  testimony,
  traceRequest,
} from "./workshops"
import "./bench.css"

type Update = (fn: (s: Minutes) => Minutes) => void
function save(r: Run, update: Update, patch: Partial<Bench>) {
  update((s) =>
    s.run?.key === r.key ? { ...s, run: { ...s.run, bench: { ...s.run.bench, ...patch } } } : s
  )
}
async function callOwner(r: Run, update: Update, i: number) {
  if (!navigator.onLine) return
  try {
    const signal = AbortSignal.timeout(30000)
    let token = ""
    if (!hasPersonalKey()) {
      if (!hasClassroomBackend()) return
      const session = await fetch("./api/session", { cache: "no-store", signal })
      if (!session.ok || !session.headers.get("content-type")?.includes("application/json")) return
      token = (await session.json()).session
      if (typeof token !== "string" || !token) return
    }
    const voice = await requestTutor(
      token,
      {
        role: "customer",
        context:
          "Marquee's box-office owner is in a one-question design interview. Answer in one short sentence, using only this confirmed fact: " +
          testimony[i],
        messages: [{ role: "user", content: interviewQuestions[i] }],
      },
      signal
    )
    update((s) =>
      s.run?.key === r.key && s.run.answers[0]?.[0] === i
        ? { ...s, run: { ...s.run, bench: { ...s.run.bench, voice } } }
        : s
    )
  } catch {
    /* The signed-off interview notes also work offline and after the API budget expires. */
  }
}
const slugOf = (r: Run) => r.lesson.slice("backstage/".length)
const money = (n: number) => "$" + n.toLocaleString("en-US", { maximumFractionDigits: 2 })
export function evidenceFor(r: Run) {
  const slug = slugOf(r),
    a = r.answers[0],
    d = artifacts[slug]
  if (d)
    return (
      d.label +
      "\n" +
      d.lines.join("\n") +
      (a ? "\nSelected line: " + exercise(r, 0).tiles[a[0]] : "")
    )
  if (slug === "interview")
    return a
      ? interviewQuestions[a[0]] + " " + testimony[a[0]]
      : "Both offers reopen within an hour and are within budget. The owner has not yet answered."
  if (slug === "review")
    return a
      ? reviewEvidence[a[0]]
      : "Both egress proposals meet inspection and latency requirements. The cost dispute is unresolved."
  if (slug === "memory")
    return a ? traceRequest(a) : "Reconstruct the four-component payment path from memory."
  if (slug === "rewind") {
    const i = Math.min(r.bench?.cursor ?? 0, replay.length - 1)
    return replay[i].join(" · ") + " · Charges posted: " + chargesAt(i, r.answers[1]?.[0] === 0)
  }
  if (slug === "crossover") {
    const n = r.bench?.cursor ?? 0,
      v = quote(n)
    return (
      "Illustrative USD/day: metered $2 per thousand, fleet $30 plus $0.50 per thousand. At " +
      n +
      " thousand orders: " +
      money(v.metered) +
      " metered, " +
      money(v.fleet) +
      " fleet."
    )
  }
  if (r.cutover) {
    const v = a ? moveCutover(r.cutover, cutoverStage(r.lesson), a[0]) : r.cutover
    return (
      "Source TX " +
      v.source +
      " · Target TX " +
      v.target +
      " · Writer " +
      v.writer +
      " · Validation " +
      (v.verified ? "matched at cutover" : "pending")
    )
  }
  return ""
}
function CostCurves({ volume }: { volume: number }) {
  const curves = [0, 60].map((n) => ({ n, ...quote(n) })),
    chosen = { n: volume, ...quote(volume) }
  return (
    <PlotFigure
      height={150}
      build={(t) => ({
        ariaLabel:
          "Daily cost by thousands of orders. Solid line: metered workers. Dashed line: fleet.",
        marginLeft: labelWidth(t, ["$120"]) + 10,
        marginBottom: 32,
        marginRight: 15,
        marginTop: 12,
        x: { domain: [0, 60], ticks: 4, label: "Daily orders (thousands)" },
        y: {
          domain: [0, 120],
          ticks: 3,
          tickFormat: (n: number) => "$" + n,
          label: null,
          grid: true,
        },
        marks: [
          Plot.lineY(curves, { x: "n", y: "metered", stroke: t.series[0] }),
          Plot.lineY(curves, { x: "n", y: "fleet", stroke: t.series[1], strokeDasharray: "5 3" }),
          Plot.ruleX([volume], { stroke: t.border }),
          Plot.dot([chosen], { x: "n", y: "metered", fill: t.series[0], r: 4 }),
          Plot.dot([chosen], { x: "n", y: "fleet", stroke: t.series[1], r: 5 }),
        ],
      })}
    />
  )
}
function PathDiagram({ path }: { path: number[] }) {
  return (
    <ol className="bench-path" aria-label="Payment request path">
      {path.map((n, i) => (
        <li key={n}>
          <span>{routeNodes[n]}</span>
          {i < path.length - 1 && <ArrowRight size={16} aria-hidden />}
        </li>
      ))}
    </ol>
  )
}
function Slider({
  label,
  value,
  max,
  step = 1,
  description,
  onChange,
}: {
  label: string
  value: number
  max: number
  step?: number
  description: string
  onChange: (n: number) => void
}) {
  return (
    <label className="bench-slider">
      <span>
        {label} <b>{description}</b>
      </span>
      <input
        type="range"
        min={0}
        max={max}
        step={step}
        value={value}
        aria-valuetext={description}
        onChange={(e) => onChange(e.currentTarget.valueAsNumber)}
      />
    </label>
  )
}
function RowDocument({ r, submit }: { r: Run; submit: (a: number[]) => void }) {
  const d = artifacts[slugOf(r)],
    e = exercise(r, 0),
    selected = r.answers[0] && e.tiles[r.answers[0][0]]
  return (
    <>
      <strong>{d.label}</strong>
      <ol className="bench-document">
        {d.lines.map((line, i) => {
          const content = (
            <>
              <small>{i + 1}</small>
              <code>{line}</code>
            </>
          )
          return (
            <li
              key={line}
              data-result={
                selected &&
                (i === d.decisive ? "evidence" : line === selected ? "picked" : undefined)
              }
            >
              {selected ? (
                <div>
                  {content}
                  {i === d.decisive && <Check size={15} aria-label="Decisive evidence" />}
                </div>
              ) : (
                <button type="button" onClick={() => submit([e.tiles.indexOf(line)])}>
                  {content}
                </button>
              )}
            </li>
          )
        })}
      </ol>
      {selected && (
        <p>
          {d.effects[d.lines.indexOf(selected)]}
          {selected !== d.lines[d.decisive] && " " + d.effects[d.decisive]}
        </p>
      )}
    </>
  )
}
export function TicketBench({ r, update }: { r: Run; update: Update }) {
  const slug = slugOf(r),
    a = r.answers[0],
    bench = r.bench ?? {},
    step = Number(r.second),
    d = artifacts[slug]
  const patch = (v: Partial<Bench>) => save(r, update, v)
  function submit(value: number[]) {
    update((s) => respond(s, r.key, 0, value, Date.now()))
  }
  const choices = (select: (i: number) => void) => (
    <div className="bite-options">
      {tileOrder(r, 0).map((i) => (
        <button type="button" key={i} onClick={() => select(i)}>
          {exercise(r, 0).tiles[i]}
          <ChevronRight size={17} />
        </button>
      ))}
    </div>
  )
  let body: ReactNode
  if (d) body = <RowDocument r={r} submit={submit} />
  else if (slug === "interview")
    body = (
      <>
        <strong>Box office · recovery interview</strong>
        <p>Offer A keeps hourly copies. Offer B keeps five-minute copies.</p>
        {a ? (
          <>
            <blockquote>
              {testimony[a[0]]}
              <cite>Owner’s interview notes</cite>
            </blockquote>
            {bench.voice && (
              <blockquote>
                {bench.voice}
                <cite>OpenAI customer</cite>
              </blockquote>
            )}
            {r.end && (
              <details>
                <summary>What would the other questions uncover?</summary>
                {interviewQuestions.map((q, i) => (
                  <p key={q}>
                    <b>{q}</b>
                    <br />
                    {testimony[i]}
                  </p>
                ))}
              </details>
            )}
          </>
        ) : (
          choices((i) => {
            submit([i])
            void callOwner(r, update, i)
          })
        )}
      </>
    )
  else if (slug === "rewind") {
    const i = Math.min(bench.cursor ?? 0, replay.length - 1),
      row = replay[i],
      keyed = r.answers[1]?.[0] === 0
    body = (
      <>
        <strong>Payment trace · order B17</strong>
        <Slider
          label="Event"
          value={i}
          max={5}
          description={i + 1 + " of 6 · " + row[0]}
          onChange={(cursor) => patch({ cursor })}
        />
        <div className="bench-reading" aria-live="polite">
          <b>{row[1]}</b>
          <span>{row[2]}</span>
          <small>
            {chargesAt(i, keyed)} bank {chargesAt(i, keyed) === 1 ? "charge" : "charges"} posted
          </small>
        </div>
        {!a && (
          <button
            type="button"
            className="quiet"
            onClick={() => submit([exercise(r, 0).tiles.indexOf(row[1])])}
          >
            Mark this event
          </button>
        )}
        {r.end && (
          <p>
            After the retry · {chargesAt(5, keyed)}{" "}
            {keyed
              ? "charge. The provider reuses the result for B17."
              : "charges. A new key allows a second payment."}
          </p>
        )}
      </>
    )
  } else if (slug === "memory") {
    const tiles = bench.tiles ?? []
    body = (
      <>
        <strong>Billing · request path</strong>
        {a ? (
          <>
            <PathDiagram path={[0, 1, 2, 3]} />
            <p>Your route · {a.map((i) => routeNodes[i]).join(" → ")}</p>
            <p>{traceRequest(a)}</p>
          </>
        ) : bench.hidden ? (
          <>
            <ol className="bench-slots" aria-label="Your reconstruction">
              {routeNodes.map((node, i) => (
                <li key={node}>
                  <small>{i + 1}</small>
                  {tiles[i] === undefined ? "Empty" : routeNodes[tiles[i]]}
                </li>
              ))}
            </ol>
            <div className="tile-rack">
              {tileOrder(r, 0).map((i) => (
                <button
                  type="button"
                  key={i}
                  disabled={tiles.includes(i)}
                  onClick={() => patch({ tiles: [...tiles, i] })}
                >
                  {routeNodes[i]}
                </button>
              ))}
            </div>
            <div className="actions">
              <button
                type="button"
                className="primary"
                disabled={tiles.length !== 4}
                onClick={() => submit(tiles)}
              >
                Trace my request
              </button>
              <button
                type="button"
                className="quiet"
                disabled={!tiles.length}
                onClick={() => patch({ tiles: tiles.slice(0, -1) })}
              >
                Undo last tile
              </button>
            </div>
          </>
        ) : (
          <>
            <PathDiagram path={[0, 1, 2, 3]} />
            <button type="button" className="quiet" onClick={() => patch({ hidden: true })}>
              Hide and rebuild
            </button>
          </>
        )}
      </>
    )
  } else if (slug === "crossover") {
    const n = bench.cursor ?? 0,
      v = quote(n)
    body = (
      <>
        <strong>Worker rate card · sample USD per day</strong>
        <dl className="bench-ledger">
          <div>
            <dt>Metered</dt>
            <dd>{money(priceSheet.perThousand)} / 1k orders</dd>
          </div>
          <div>
            <dt>Fleet</dt>
            <dd>
              {money(priceSheet.dailyFixed)} + {money(priceSheet.fleetPerThousand)} / 1k
            </dd>
          </div>
        </dl>
        {a ? (
          <>
            <CostCurves volume={n} />
            <small>Solid · metered workers　 Dashed · reserved fleet</small>
            <Slider
              label="Daily orders"
              value={n}
              step={5}
              max={60}
              description={(n * 1000).toLocaleString("en-US")}
              onChange={(cursor) => patch({ cursor })}
            />
            <div className="bench-reading" aria-live="polite">
              <b>{v.winner}</b>
              <span>
                Metered {money(v.metered)} · Fleet {money(v.fleet)}
              </span>
            </div>
            {step && !r.end && n !== 40 && (
              <small>Set daily orders to 40,000 to test the second decision.</small>
            )}
          </>
        ) : (
          choices((i) => submit([i]))
        )}
      </>
    )
  } else if (slug === "review")
    body = (
      <>
        <strong>Network architecture review</strong>
        <blockquote>
          “Central inspection saves $50 a month in fixed costs.”
          <cite>Maya · network architect</cite>
        </blockquote>
        <blockquote>
          “Local inspection avoids $0.02 per GB crossing zones.”<cite>Leo · operations lead</cite>
        </blockquote>
        {a ? (
          <div className="bench-reading">
            <b>Measurement returned</b>
            <span>{reviewEvidence[a[0]]}</span>
          </div>
        ) : (
          choices((i) => submit([i]))
        )}
      </>
    )
  else if (r.cutover) {
    const s = a ? moveCutover(r.cutover, cutoverStage(r.lesson), a[0]) : r.cutover
    body = (
      <>
        <strong>Order ledger · cutover {cutoverStage(r.lesson) + 1} of 3</strong>
        <dl className="bench-ledger">
          <div>
            <dt>Source transaction</dt>
            <dd>{s.source}</dd>
          </div>
          <div>
            <dt>Target transaction</dt>
            <dd>{s.target}</dd>
          </div>
          {cutoverStage(r.lesson) > 0 && (
            <div>
              <dt>
                Ledger checksums
                <br />
                <small>Source / target</small>
              </dt>
              <dd>
                {ledgerDigest(s.source)} / {ledgerDigest(s.target)}
              </dd>
            </div>
          )}
          <div>
            <dt>Active writer</dt>
            <dd>{s.writer}</dd>
          </div>
          <div>
            <dt>Ledger comparison</dt>
            <dd>{s.verified ? "Matched before promotion" : "Pending"}</dd>
          </div>
        </dl>
        {!a && choices((i) => submit([i]))}
        {a && (
          <small>
            {r.end && r.answers.every((ans) => ans[0] === 0)
              ? "Checkpoint saved."
              : "Result of your operation."}
          </small>
        )}
      </>
    )
  }
  if (!body) return null
  return (
    <section className="ticket-bench" aria-label="Ticketing lab">
      <span className="kicker">
        <Ticket size={16} /> Marquee Tickets
      </span>
      {body}
    </section>
  )
}
