import { useSyncExternalStore } from "react"
import protocol from "../../server/tutor-protocol.json"

let personalKey = ""
let keyLifetime = new AbortController()
const listeners = new Set<() => void>()
export const hasPersonalKey = () => Boolean(personalKey)
export function setPersonalKey(value: string) {
  keyLifetime.abort()
  keyLifetime = new AbortController()
  personalKey = value.trim()
  for (const listener of listeners) listener()
}
function subscribe(listener: () => void) {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}
export function usePersonalKey() {
  return useSyncExternalStore(subscribe, hasPersonalKey)
}
export const hasClassroomBackend = () =>
  ["http:", "https:"].includes(location.protocol) &&
  !document.querySelector('meta[name="flight-static"]')
type Payload = { role: string; context: string; messages: { role: string; content: string }[] }

export async function askPersonalTutor(payload: Payload, signal: AbortSignal) {
  if (!personalKey) throw Error("Add your OpenAI key in Tutor settings.")
  const role = payload.role as keyof typeof protocol.instructions
  if (!Object.hasOwn(protocol.instructions, role)) throw Error("Unknown tutor role.")
  const response = await fetch("https://api.openai.com/v1/responses", {
    method: "POST",
    mode: "cors",
    credentials: "omit",
    redirect: "error",
    referrerPolicy: "no-referrer",
    cache: "no-store",
    signal: AbortSignal.any([signal, keyLifetime.signal, AbortSignal.timeout(80000)]),
    headers: { "Content-Type": "application/json", Authorization: "Bearer " + personalKey },
    body: JSON.stringify({
      model: protocol.model,
      instructions: protocol.instructions[role],
      input: [
        { role: "user", content: "Study material and simulation evidence:\n" + payload.context },
        ...payload.messages,
      ],
      max_output_tokens: protocol.maxOutputTokens,
      reasoning: { effort: "low" },
      store: false,
    }),
  })
  if (!response.ok) {
    if (response.status === 401 || response.status === 403)
      throw Error(
        "OpenAI rejected this key or its permissions. Replace it in Tutor settings and allow Responses API access."
      )
    if (response.status === 429)
      throw Error(
        "OpenAI reported a usage or rate limit. Check your OpenAI project billing and limits, then retry."
      )
    throw Error("OpenAI could not complete the request (HTTP " + response.status + ").")
  }
  const result: { output?: { content?: { text?: string; refusal?: string }[] }[] } =
    await response.json()
  const message = result.output
    ?.flatMap((item) => item.content ?? [])
    .map((item) => item.text ?? item.refusal ?? "")
    .join("\n")
    .trim()
  if (!message) throw Error("OpenAI returned no visible reply. Try a shorter question.")
  return message.slice(0, 3000)
}
