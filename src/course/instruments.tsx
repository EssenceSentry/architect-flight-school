import { Activity, MessageCircle, Play, Send, Settings2, X } from "lucide-react"
import { useEffect, useId, useRef, useState } from "react"
import "./tutor-chat.css"
import type { RadioLine } from "../minute/model"
import { units } from "./catalog"
import {
  askPersonalTutor,
  hasClassroomBackend,
  hasPersonalKey,
  usePersonalKey,
} from "./personal-tutor"
import { teachingParagraph } from "./teaching"
import { openTutorSettings } from "./tutor-settings"
import type { Circuit, Flight, Lab, Observation } from "./types"

export function WiringDiagram({
  circuit: c,
  choice,
  worked = false,
}: {
  circuit: Circuit
  choice: string
  worked?: boolean
}) {
  const at = (id: string) => c.nodes.find((n) => n.id === id)!
  return (
    <figure className="wiring-diagram">
      <svg
        viewBox="0 0 460 166"
        role="img"
        aria-label={
          "Network diagram. Adjustable link: " +
          c.links[c.adjustable].map((id) => at(id).label).join(" to ")
        }
      >
        <defs>
          <marker
            id="arrow-tip"
            viewBox="0 0 10 10"
            refX="8"
            refY="5"
            markerWidth="5"
            markerHeight="5"
            orient="auto"
          >
            <path d="M 0 0 L 10 5 L 0 10" fill="currentColor" />
          </marker>
        </defs>
        {c.links.map(([a, b], i) => {
          const adjustable = i === c.adjustable
          if (!adjustable && !c.active.includes(i)) return null
          const src = at(a),
            dst = at(b),
            x1 = src.x * 3.7 + 45,
            y1 = src.y * 1.35 + 8,
            x2 = dst.x * 3.7 + 45,
            y2 = dst.y * 1.35 + 8,
            dx = x2 - x1,
            dy = y2 - y1,
            len = Math.hypot(dx, dy) || 1
          return (
            <line
              key={a + "-" + b}
              x1={x1}
              y1={y1}
              x2={x2 - (10 * dx) / len}
              y2={y2 - (10 * dy) / len}
              markerEnd="url(#arrow-tip)"
              className={adjustable ? "wire-adjust" : "wire-fixed"}
              strokeDasharray={
                adjustable && (choice === "" || Number(choice) !== c.enabledChoice)
                  ? "5 4"
                  : undefined
              }
            />
          )
        })}
        {c.nodes.map((n) => (
          <g key={n.id} transform={`translate(${n.x * 3.7 + 45},${n.y * 1.35 + 8})`}>
            <circle r="5" />
            <text textAnchor="middle" y="18">
              {n.label}
            </text>
          </g>
        ))}
      </svg>
      <figcaption>
        {worked
          ? "Arrows show traffic direction. The highlighted link shows the setting in the second test."
          : "Arrows show traffic direction. The highlighted link is yours to change."}
      </figcaption>
    </figure>
  )
}
export function Instrument({
  lab,
  order,
  submit,
}: {
  lab: Lab
  order: number[]
  submit: (choice: number, guess: number) => void
}) {
  const [choice, setChoice] = useState(""),
    [guess, setGuess] = useState("")
  return (
    <form
      className="flight-controls"
      onSubmit={(e) => {
        e.preventDefault()
        if (choice !== "" && guess !== "") submit(Number(choice), Number(guess))
      }}
    >
      {lab.circuit && <WiringDiagram circuit={lab.circuit} choice={choice} />}
      <label htmlFor="experiment-setting">{lab.control}</label>
      <select
        id="experiment-setting"
        required
        value={choice}
        onChange={(e) => {
          setChoice(e.target.value)
          setGuess("")
        }}
      >
        <option value="" disabled>
          Choose a setting
        </option>
        {order.map((i) => (
          <option key={i} value={i}>
            {lab.options[i]}
          </option>
        ))}
      </select>
      {choice !== "" && (
        <label>
          Predict the observation
          <select required value={guess} onChange={(e) => setGuess(e.target.value)}>
            <option disabled value="">
              Choose the expected result
            </option>
            {order.map((i) => (
              <option key={i} value={i}>
                {lab.observe(i).reading}
              </option>
            ))}
          </select>
        </label>
      )}
      <button type="submit" className="primary" disabled={choice === "" || guess === ""}>
        <Play size={16} />
        {lab.verb}
      </button>
    </form>
  )
}
export function Readout({ result }: { result: Observation }) {
  const { trace, comparison, nodes } = result
  const values = [...(trace ?? []), ...(comparison ?? [])],
    hi = Math.max(...values),
    lo = Math.min(...values)
  const points = (v: number[]) =>
    v
      .map(
        (n, i) =>
          `${3 + (214 * i) / Math.max(1, v.length - 1)},${47 - (42 * (n - lo)) / (hi - lo || 1)}`
      )
      .join(" ")
  return (
    <figure className="flight-result">
      <figcaption>
        <Activity size={16} /> Observed result
      </figcaption>
      <p>{result.reading}</p>
      {trace && (
        <>
          <svg
            className="trace-plot"
            viewBox="0 0 220 52"
            role="img"
            aria-label={(nodes?.[0] ?? "Workload over time") + ". Solid line is your run."}
          >
            {comparison && <polyline points={points(comparison)} className="base-trace" />}
            <polyline points={points(trace)} className="live-trace" />
          </svg>
          <small>
            {nodes?.[0] ?? "Backlog over time"} · {lo.toLocaleString()}–{hi.toLocaleString()} ·
            Solid: your run
            {comparison ? " · Dashed: baseline" : ""}
          </small>
        </>
      )}
      {!trace && nodes && (
        <div className="flight-route" aria-hidden="true">
          {nodes.map((n) => (
            <span key={n}>{n}</span>
          ))}
        </div>
      )}
    </figure>
  )
}
type Line = RadioLine
export function previousLines(session: string): Line[] {
  try {
    const log = JSON.parse(localStorage.getItem("flight-radio") ?? "null")
    return log?.session === session && Array.isArray(log.lines)
      ? log.lines
          .filter(
            (l: Line) =>
              l && ["assistant", "user"].includes(l.role) && typeof l.content === "string"
          )
          .slice(-16)
      : []
  } catch {
    return []
  }
}
export async function requestTutor(
  token: string,
  payload: { role: string; context: string; messages: { role: string; content: string }[] },
  signal: AbortSignal
): Promise<string> {
  if (hasPersonalKey()) return askPersonalTutor(payload, signal)
  if (!token) throw Error("Add your OpenAI key in Tutor settings.")
  const response = await fetch("./api/tutor", {
    method: "POST",
    headers: { "Content-Type": "application/json", "X-Flight-Session": token },
    signal,
    body: JSON.stringify(payload),
  })
  const data = await response.json()
  if (!response.ok || typeof data.message !== "string")
    throw Error(data.error || "The tutor is unavailable.")
  return data.message.slice(0, 3000)
}
export function Radio({
  session,
  foundation,
  onPath,
  flight,
  reading,
  decision,
  lines,
  remember,
  markHelp,
  memory,
}: {
  session: string
  onPath?: boolean
  foundation?: { name: string; body: string; source?: string }
  flight: Flight
  reading: string
  decision: string
  lines?: Line[]
  remember: (lines: Line[]) => void
  markHelp: () => void
  memory: string
}) {
  const personal = usePersonalKey()
  const [online, setOnline] = useState(navigator.onLine)
  useEffect(() => {
    const sync = () => setOnline(navigator.onLine)
    window.addEventListener("online", sync)
    window.addEventListener("offline", sync)
    return () => {
      window.removeEventListener("online", sync)
      window.removeEventListener("offline", sync)
    }
  }, [])
  const [token, setToken] = useState(() =>
    navigator.onLine
      ? document.querySelector<HTMLMetaElement>('meta[name="flight-session"]')?.content
      : ""
  )
  useEffect(() => {
    if (!hasClassroomBackend()) return
    let alive = true
    let retry: ReturnType<typeof setTimeout> | undefined
    let attempts = 0
    const offline = () => setToken("")
    const connect = async () => {
      try {
        if (!navigator.onLine) return offline()
        const r = await fetch("./api/session", { cache: "no-store" })
        if (!r.ok || !r.headers.get("content-type")?.includes("application/json")) {
          if (alive) offline()
          return
        }
        const v = await r.json()
        if (alive && typeof v.session === "string") setToken(v.session)
      } catch {
        if (alive && navigator.onLine && attempts++ < 3) retry = setTimeout(connect, 500 * attempts)
      }
    }
    if (!token) void connect()
    window.addEventListener("flight-tutor-reconnect", connect)
    window.addEventListener("focus", connect)
    window.addEventListener("online", connect)
    window.addEventListener("offline", offline)
    return () => {
      alive = false
      clearTimeout(retry)
      window.removeEventListener("flight-tutor-reconnect", connect)
      window.removeEventListener("focus", connect)
      window.removeEventListener("online", connect)
      window.removeEventListener("offline", offline)
    }
  }, [token])
  const [ask, setAsk] = useState(""),
    [reply, setReply] = useState(""),
    [busy, setBusy] = useState(false)
  const live = online && (personal || Boolean(token))
  const conversation = lines ?? previousLines(session)
  const controller = useRef<AbortController | null>(null)
  useEffect(() => () => controller.current?.abort(), [])
  const dialog = useRef<HTMLDialogElement>(null),
    historyPanel = useRef<HTMLDivElement>(null)
  const dialogId = useId()
  const [open, setOpen] = useState(false)
  const [pendingQuestion, setPendingQuestion] = useState("")
  useEffect(() => {
    const close = () => dialog.current?.close()
    window.addEventListener("hashchange", close)
    return () => window.removeEventListener("hashchange", close)
  }, [])
  useEffect(() => {
    const panel = historyPanel.current
    if (open && panel && (conversation.length || pendingQuestion))
      panel.scrollTop = panel.scrollHeight
  }, [open, conversation.length, pendingQuestion])
  const role = onPath || foundation ? "instructor" : (flight.role ?? "instructor")
  async function send() {
    if (busy || !live || !ask.trim()) return
    const ctrl = new AbortController()
    controller.current = ctrl
    markHelp()
    setBusy(true)
    setReply("")
    const question = ask.trim()
    setPendingQuestion(question)
    try {
      const message = await requestTutor(
        token ?? "",
        {
          role,
          context: [
            foundation?.name ?? flight.title,
            foundation?.body ?? teachingParagraph(flight),
            decision,
            reading,
            foundation || role === "customer"
              ? ""
              : units.find((t) => t.id === flight.anchor.split("/")[0])?.lessons[
                  Number(flight.anchor.split("/")[1])
                ]?.body,
            foundation ? foundation.source : flight.source,
            memory,
            "The learner has unlimited time. For a hint, be concise and preserve the decision. Explain in depth and work through examples when asked.",
          ]
            .filter(Boolean)
            .join("\n"),
          messages: [
            ...conversation.slice(-8).map(({ role, content }) => ({ role, content })),
            { role: "user", content: question },
          ],
        },
        ctrl.signal
      )
      const lines: Line[] = [
        ...conversation.slice(-14),
        { id: crypto.randomUUID(), at: Date.now(), role: "user", content: question },
        {
          id: crypto.randomUUID(),
          at: Date.now() + 1,
          role: "assistant",
          content: message,
        },
      ]
      remember(lines)
      setAsk("")
    } catch (e) {
      if (!ctrl.signal.aborted)
        setReply(e instanceof Error ? e.message : "The tutor is unavailable.")
    } finally {
      if (!ctrl.signal.aborted) {
        setBusy(false)
        setPendingQuestion("")
      }
    }
  }
  return (
    <>
      <button
        type="button"
        className="tutor-launcher"
        aria-label="Open tutor chat"
        title="Open tutor chat"
        aria-haspopup="dialog"
        aria-controls={dialogId}
        onClick={() => {
          dialog.current?.showModal()
          setOpen(true)
          if (!live) window.dispatchEvent(new Event("flight-tutor-reconnect"))
        }}
      >
        <MessageCircle size={26} aria-hidden="true" />
      </button>
      <dialog
        ref={dialog}
        id={dialogId}
        className="tutor-chat"
        data-setup={!live && !conversation.length}
        aria-label="Tutor chat"
        onClose={() => setOpen(false)}
      >
        <header className="chat-head">
          <span className="chat-emblem">
            <MessageCircle size={22} />
          </span>
          <div>
            <h2>Tutor chat</h2>
            <small>{onPath ? "Your lesson path" : (foundation?.name ?? flight.title)}</small>
          </div>
          <button type="button" aria-label="Open tutor settings" onClick={openTutorSettings}>
            <Settings2 size={19} />
          </button>
          <button
            type="button"
            aria-label="Close tutor chat"
            onClick={() => dialog.current?.close()}
          >
            <X size={20} />
          </button>
        </header>
        <div
          className="chat-log"
          ref={historyPanel}
          role="log"
          aria-label="Conversation"
          aria-live="polite"
        >
          {live && !conversation.length && !pendingQuestion && (
            <p className="chat-empty">
              {onPath
                ? "Ask about your next lesson or a service you’ve studied."
                : "What would you like to understand about this lesson?"}
            </p>
          )}
          {conversation.map((line) => (
            <div
              key={line.id}
              className={"chat-message " + (line.role === "user" ? "from-you" : "from-tutor")}
            >
              <small>{line.role === "user" ? "You" : "OpenAI " + role}</small>
              <p>{line.content}</p>
            </div>
          ))}
          {pendingQuestion && (
            <div className="chat-message from-you">
              <small>You</small>
              <p>{pendingQuestion}</p>
            </div>
          )}
        </div>
        {live ? (
          <form
            className="chat-compose"
            onSubmit={(e) => {
              e.preventDefault()
              void send()
            }}
          >
            <input
              aria-label="Message the tutor"
              value={ask}
              maxLength={1500}
              readOnly={busy}
              onChange={(e) => setAsk(e.target.value)}
              placeholder="Message the tutor…"
            />
            <button type="submit" aria-label="Send message" disabled={busy || !ask.trim()}>
              <Send size={19} />
            </button>
          </form>
        ) : (
          <div className="chat-setup">
            {online ? (
              <>
                <p>Enter your OpenAI API key to chat about this lesson.</p>
                <button type="button" className="primary" onClick={openTutorSettings}>
                  Set up the OpenAI tutor
                </button>
              </>
            ) : (
              <p>You’re offline. Reconnect to send a message.</p>
            )}
          </div>
        )}
        <p className="chat-status" role="status">
          {busy ? "Tutor is replying…" : reply}
        </p>
      </dialog>
    </>
  )
}
