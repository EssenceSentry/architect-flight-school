import { type Dispatch, type SetStateAction, useEffect, useRef, useState } from "react"
import { hasClassroomBackend } from "../course/personal-tutor"
import type { Profile } from "../lib/school"
import { blankMinutes, validMinutes } from "../minute/model"
import { hasStudy, mergeMinutes } from "./handoff"

export function useHandoff(p: Profile, write: Dispatch<SetStateAction<Profile>>) {
  const current = useRef(p),
    kick = useRef<(immediate: boolean) => void>(() => {}),
    lastPhase = useRef(""),
    [status, setStatus] = useState("Progress saved on this device.")
  current.current = p
  useEffect(() => {
    if (!hasClassroomBackend()) return
    let closed = false,
      busy = false,
      again = false,
      token = "",
      revision = -1,
      confirmed = "",
      timer: ReturnType<typeof setTimeout> | undefined
    const controller = new AbortController()
    const post = async (payload: unknown) => {
      const body = JSON.stringify(payload)
      const r = await fetch("./api/handoff", {
        method: "POST",
        cache: "no-store",
        headers: { "Content-Type": "application/json", "X-Flight-Session": token },
        body,
        keepalive: new Blob([body]).size <= 60000,
        signal: controller.signal,
      })
      if (r.status === 403) token = ""
      if (!r.ok && r.status !== 409) throw Error("Offline")
      const data = await r.json()
      if (
        !Number.isSafeInteger(data.revision) ||
        (data.minutes !== null && !validMinutes(data.minutes))
      )
        throw Error("Invalid handoff")
      return data
    }
    async function sync() {
      if (closed || !navigator.onLine) return
      if (busy) {
        again = true
        return
      }
      busy = true
      try {
        if (!token) {
          const r = await fetch("./api/session", { cache: "no-store", signal: controller.signal })
          if (!r.ok || !r.headers.get("content-type")?.includes("application/json")) return
          token = (await r.json()).session
          if (!token) return
        }
        const local = current.current.minutes ?? blankMinutes()
        const dirty = hasStudy(local) && JSON.stringify(local) !== confirmed
        const payload = dirty && revision >= 0 ? { revision, minutes: local } : { since: revision }
        const data = await post(payload)
        if (closed) return
        if (data.unchanged) {
          setStatus("Handoff connected · paired devices resume here.")
          return
        }
        revision = data.revision
        if (data.minutes) {
          const remote = data.minutes
          confirmed = JSON.stringify(remote)
          const prior = current.current.minutes
          const merged = !prior || !hasStudy(prior) ? remote : mergeMinutes(prior, remote)
          if (JSON.stringify(merged) !== JSON.stringify(prior)) {
            write((prev) => ({
              ...prev,
              minutes:
                !prev.minutes || !hasStudy(prev.minutes)
                  ? remote
                  : mergeMinutes(prev.minutes, remote),
            }))
            if (
              !prior?.run &&
              merged.run &&
              !merged.run.end &&
              (!location.hash || location.hash === "#path")
            )
              location.hash = "minute/play"
          }
          if (JSON.stringify(merged) !== confirmed) again = true
        } else {
          confirmed = ""
          if (hasStudy(current.current.minutes ?? blankMinutes())) again = true
        }
        setStatus("Handoff connected · paired devices resume here.")
      } catch {
        if (!closed) setStatus("Saved on this device · handoff resumes when the Mac is reachable.")
      } finally {
        busy = false
        if (again && !closed) {
          again = false
          schedule()
        }
      }
    }
    function schedule() {
      clearTimeout(timer)
      timer = setTimeout(sync, 180)
    }
    const focus = () => {
      if (document.visibilityState !== "hidden") void sync()
    }
    const offline = () => setStatus("Saved offline · changes will sync when the Mac is reachable.")
    const flush = () => {
      clearTimeout(timer)
      void sync()
    }
    kick.current = (immediate) => {
      if (immediate) flush()
      else schedule()
    }
    void sync()
    const poll = setInterval(focus, 4500)
    window.addEventListener("focus", focus)
    window.addEventListener("online", focus)
    window.addEventListener("offline", offline)
    document.addEventListener("visibilitychange", flush)
    window.addEventListener("pagehide", flush)
    return () => {
      closed = true
      controller.abort()
      kick.current = () => {}
      clearTimeout(timer)
      clearInterval(poll)
      window.removeEventListener("focus", focus)
      window.removeEventListener("online", focus)
      window.removeEventListener("offline", offline)
      document.removeEventListener("visibilitychange", flush)
      window.removeEventListener("pagehide", flush)
    }
  }, [write])
  useEffect(() => {
    if (!p.minutes) return
    const r = p.minutes.run
    const phase = [
      r?.key,
      r?.answers.length,
      r?.second,
      r?.lines?.at(-1)?.id,
      p.minutes.forgotten,
      p.minutes.goalAt,
    ].join("|")
    const immediate = phase !== lastPhase.current
    lastPhase.current = phase
    kick.current(immediate)
  }, [p.minutes])
  return status
}
