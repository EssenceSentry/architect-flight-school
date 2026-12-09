import { ArrowUpRight, ExternalLink, Headphones, Radio, Send, X } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { askCoach, type Brief, evidence } from "@/lib/coach"

type Line = {
  id: string
  role: "user" | "assistant"
  content: string
  refs?: { title: string; source: string }[]
}
const general: Brief = {
  role: "instructor",
  title: "Flight instructor",
  context: "The learner is studying the AWS SAP-C03 exam.",
  starter: "Help me distinguish a pilot light from warm standby.",
}
const roleNames = {
  instructor: "Flight instructor",
  customer: "Customer interview",
  examiner: "Design review",
}
const topic = (b: Brief) => `${b.role}|${b.title}|${b.context}`
const liveURL = "http://127.0.0.1:8743/"
function rich(text: string) {
  let offset = 0
  return text.split(/(\*\*[^*]+\*\*|`[^`]+`)/g).map((chunk) => {
    offset += chunk.length
    return chunk.startsWith("**") ? (
      <strong key={offset}>{chunk.slice(2, -2)}</strong>
    ) : chunk.startsWith("`") ? (
      <code key={offset}>{chunk.slice(1, -1)}</code>
    ) : (
      chunk
    )
  })
}
export function Coach({ locked }: { locked: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null),
    last = useRef<HTMLDivElement>(null),
    controller = useRef<AbortController | null>(null)
  const [brief, setBrief] = useState<Brief>(general),
    [messages, setMessages] = useState<Line[]>([]),
    [input, setInput] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState(""),
    [model, setModel] = useState("GPT-5.4 mini"),
    [opened, setOpened] = useState(false)
  const log = useRef(new Map<string, Line[]>()),
    token = document.querySelector<HTMLMetaElement>('meta[name="flight-session"]')?.content
  useEffect(() => {
    const show = (e: Event) => {
      const b = (e as CustomEvent<Brief>).detail
      controller.current?.abort()
      controller.current = null
      setBrief(b)
      setMessages(log.current.get(topic(b)) ?? [])
      setInput("")
      setError("")
      setBusy(false)
      setOpened(true)
      dialog.current?.showModal()
    }
    window.addEventListener("flight-school-coach", show)
    return () => window.removeEventListener("flight-school-coach", show)
  }, [])
  useEffect(() => {
    if (locked) {
      controller.current?.abort()
      dialog.current?.close()
    }
  }, [locked])
  useEffect(() => () => controller.current?.abort(), [])
  useEffect(() => {
    if (opened && (messages.length || busy)) last.current?.scrollIntoView({ block: "nearest" })
  }, [messages, busy, opened])
  function close() {
    dialog.current?.close()
  }
  async function send(question: string) {
    const text = question.trim()
    if (!text || busy || locked || !token) return
    const refs = brief.role === "customer" ? [] : evidence(text, brief),
      line: Line = { id: crypto.randomUUID(), role: "user", content: text },
      conversation = [...messages, line]
    const ctx = [
      brief.context,
      brief.source ? "Mission reference: " + brief.source : "",
      ...refs.map((l, i) => `[${i + 1}] ${l.title}\n${l.body}\nAWS: ${l.source}`),
    ]
      .join("\n\n")
      .slice(0, 13200)
    const id = topic(brief)
    setMessages(conversation)
    setInput("")
    setBusy(true)
    setError("")
    const abort = new AbortController()
    controller.current = abort
    try {
      const response = await fetch("/api/tutor", {
        method: "POST",
        headers: { "Content-Type": "application/json", "X-Flight-Session": token },
        signal: abort.signal,
        body: JSON.stringify({
          role: brief.role,
          context: ctx,
          messages: conversation
            .slice(-9)
            .map((x) => ({ role: x.role, content: x.content.slice(0, 3000) })),
        }),
      })
      const v = await response.json()
      if (!response.ok) throw Error(v.error ?? "OpenAI is unavailable.")
      const next: Line[] = [
        ...conversation,
        { id: crypto.randomUUID(), role: "assistant", content: v.message, refs },
      ]
      log.current.set(id, next)
      setMessages(next)
      setModel(v.model)
    } catch (e) {
      if (!abort.signal.aborted) {
        setError(e instanceof Error ? e.message : "Connection failed.")
        setInput(text)
        setMessages(messages)
      }
    } finally {
      if (controller.current === abort) {
        setBusy(false)
        controller.current = null
      }
    }
  }
  return (
    <>
      {!locked && (
        <button type="button" className="coach-launch" onClick={() => askCoach(general)}>
          <Headphones size={18} /> Ask instructor
        </button>
      )}
      <dialog
        ref={dialog}
        className="coach-dialog"
        onClose={() => {
          setOpened(false)
        }}
        aria-labelledby="coach-heading"
      >
        {opened &&
          (locked ? (
            <div className="coach-thread">
              <h2 id="coach-heading">Mock exam in progress</h2>
              <p>Your instructor returns after you submit the exam.</p>
              <button type="button" className="quiet" onClick={close}>
                Close conversation
              </button>
            </div>
          ) : (
            <>
              <div className="coach-top">
                <span className="tower-icon">
                  <Radio size={23} />
                </span>
                <div>
                  <p className="kicker">OpenAI · {roleNames[brief.role]}</p>
                  <h2 id="coach-heading">{brief.title}</h2>
                </div>
                <button
                  type="button"
                  className="quiet"
                  aria-label="Close conversation"
                  onClick={close}
                >
                  <X size={18} />
                </button>
              </div>
              <div className="coach-thread">
                <p className="coach-about">
                  {brief.role === "customer"
                    ? "Interview the service owner about requirements and constraints."
                    : brief.role === "examiner"
                      ? "The examiner sees your design settings, prediction, and measured outcomes."
                      : "Ask a follow-up, rehearse an explanation, or request a hint. Relevant briefings accompany your question."}
                </p>
                {!token ? (
                  <div className="feedback">
                    <h3>Open the connected classroom</h3>
                    <p>
                      The OpenAI instructor runs through your private local server. Start the
                      classroom launcher on your Mac, then open it here.
                    </p>
                    <a href={liveURL} target="_blank" rel="noreferrer">
                      Open local classroom <ArrowUpRight size={15} />
                    </a>
                  </div>
                ) : (
                  messages.length === 0 && (
                    <div className="actions">
                      {[
                        brief.starter ?? "What is the deciding constraint here?",
                        brief.role === "customer"
                          ? "What would make this design unacceptable?"
                          : brief.role === "examiner"
                            ? "Which one change should I test next?"
                            : "Give me a counterexample.",
                      ].map((s) => (
                        <button
                          type="button"
                          key={s}
                          className="quiet"
                          onClick={() => void send(s)}
                        >
                          {s}
                        </button>
                      ))}
                    </div>
                  )
                )}
                {messages.map((m) => (
                  <article key={m.id} className={`chat-line ${m.role}`}>
                    <p className="kicker">{m.role === "user" ? "You" : roleNames[brief.role]}</p>
                    <div>{rich(m.content)}</div>
                    {!!m.refs?.length && (
                      <details>
                        <summary>Reference material</summary>
                        {m.refs.map((ref, j) => (
                          <a
                            href={ref.source}
                            key={ref.source + ref.title}
                            target="_blank"
                            rel="noreferrer"
                          >
                            [{j + 1}] {ref.title} <ExternalLink size={12} />
                          </a>
                        ))}
                      </details>
                    )}
                  </article>
                ))}
                <div aria-live="polite" role="status" ref={last}>
                  {busy ? "OpenAI is preparing a reply…" : error || ""}
                </div>
              </div>
              {!!token && (
                <form
                  className="coach-form"
                  onSubmit={(e) => {
                    e.preventDefault()
                    void send(input)
                  }}
                >
                  <label htmlFor="coach-message">Your message</label>
                  <textarea
                    id="coach-message"
                    maxLength={2200}
                    rows={2}
                    value={input}
                    onChange={(e) => setInput(e.target.value)}
                    placeholder={
                      brief.role === "customer"
                        ? "Ask the customer about a constraint…"
                        : "Ask about this design…"
                    }
                    required
                  />
                  <div className="split">
                    <small>{model} · Sent to OpenAI</small>
                    <button className="primary" type="submit" disabled={busy || !input.trim()}>
                      <Send size={15} /> Send
                    </button>
                  </div>
                </form>
              )}
            </>
          ))}
      </dialog>
    </>
  )
}
