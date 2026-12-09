import { useCallback, useEffect, useRef, useState } from "react"
import { AppIcon } from "./app-icon"
import { empty, type Profile, storeKey, validProfile } from "./lib/school"
import { blankMinutes, expire, isUnlocked, type Minutes } from "./minute/model"
import { MinutePath, MinutePlayer } from "./minute/school"
import { activityChange, recordActivity } from "./tower/activity"
import { dayCode } from "./tower/dates"

function loadProfile() {
  try {
    const raw = localStorage.getItem(storeKey)
    if (raw) {
      const v = JSON.parse(raw)
      if (validProfile(v)) return { p: v, error: "" }
      return {
        p: empty(),
        error:
          "This browser has an incompatible flight log. Export a compatible backup from your other browser to restore progress.",
      }
    }
  } catch {
    return {
      p: empty(),
      error: "Browser storage is unavailable. Export your log before closing this tab.",
    }
  }
  return { p: empty(), error: "" }
}
export default function App() {
  const [saved] = useState(loadProfile),
    [p, writeProfile] = useState<Profile>(saved.p),
    [warning, setWarning] = useState(saved.error),
    [hash, setHash] = useState(location.hash),
    [note, setNote] = useState("")
  const file = useRef<HTMLInputElement>(null)
  const setP = useCallback((change: (p: Profile) => Profile) => {
    const date = dayCode(new Date())
    writeProfile((before) => {
      const after = change(before)
      const entries = activityChange(before, after)
      if (!Object.keys(entries).length) return after
      return { ...after, studyDays: recordActivity(after.studyDays ?? {}, date, entries) }
    })
  }, [])
  useEffect(() => {
    try {
      if (p !== saved.p || !saved.error) localStorage.setItem(storeKey, JSON.stringify(p))
    } catch {
      setWarning("Browser storage is unavailable. Export your log before closing this tab.")
    }
  }, [p, saved])
  useEffect(() => {
    const sync = (e: StorageEvent) => {
      if (e.key !== storeKey || !e.newValue) return
      try {
        const v = JSON.parse(e.newValue)
        if (validProfile(v)) writeProfile(v)
      } catch {
        /* Keep the open log. */
      }
    }
    window.addEventListener("storage", sync)
    return () => window.removeEventListener("storage", sync)
  }, [])
  function download() {
    const url = URL.createObjectURL(new Blob([JSON.stringify(p)], { type: "application/json" }))
    const a = document.createElement("a")
    a.href = url
    a.download = "architect-flight-log.json"
    a.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  async function upload(f?: File) {
    if (!f) return
    try {
      const v = JSON.parse(await f.text())
      if (!validProfile(v)) throw Error()
      if (!window.confirm("Replace this browser’s flight log with the imported backup?")) return
      writeProfile(v)
      setWarning("")
      location.hash = "path"
      setNote("Flight log restored.")
    } catch {
      setNote("This file is not a compatible flight log. Your current progress is still available.")
    } finally {
      if (file.current) file.current.value = ""
    }
  }
  const update = useCallback(
    (fn: (s: Minutes) => Minutes) =>
      setP((prev) => {
        const prior = prev.minutes ?? blankMinutes(),
          after = fn(prior)
        return after === prior ? prev : { ...prev, minutes: after }
      }),
    [setP]
  )
  const s = p.minutes ?? blankMinutes(),
    player = hash === "#minute/play" && !!s.run && isUnlocked(s, s.run.lesson)
  useEffect(() => {
    const listen = () => {
      setHash(location.hash)
      window.scrollTo(0, 0)
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>("main")?.focus({ preventScroll: true })
      )
    }
    window.addEventListener("hashchange", listen)
    return () => window.removeEventListener("hashchange", listen)
  }, [])
  useEffect(() => {
    if (!player && hash !== "#path" && hash === location.hash) {
      history.replaceState(null, "", "#path")
      setHash("#path")
    }
  }, [player, hash])
  const began = s.run?.began,
    end = s.run?.end
  useEffect(() => {
    if (began === undefined || end) return
    const tick = () => update((v) => expire(v, Date.now()))
    const h = setTimeout(tick, Math.max(0, began + 60000 - Date.now()))
    window.addEventListener("focus", tick)
    return () => {
      clearTimeout(h)
      window.removeEventListener("focus", tick)
    }
  }, [began, end, update])
  return (
    <>
      <button
        type="button"
        className="skip"
        onClick={() => document.querySelector<HTMLElement>("main")?.focus()}
      >
        Skip to content
      </button>
      <header className="mast">
        <div className="mast-inner">
          <a href="#path" className="brand">
            <AppIcon />
            <span>
              Architect <b>Flight School</b>
            </span>
          </a>
          <span className="course-code">SAP-C03</span>
        </div>
      </header>
      <main id="content" tabIndex={-1}>
        {warning && (
          <p className="alert" role="alert">
            {warning}
          </p>
        )}
        {player ? (
          <MinutePlayer key={s.run?.key} s={s} update={update} />
        ) : (
          <>
            <MinutePath s={s} update={update} />
            <details className="paper course-backup">
              <summary>Back up or restore progress</summary>
              <p>Move your flight log between browsers or the offline edition.</p>
              <div className="actions">
                <button type="button" className="quiet" onClick={download}>
                  Export log
                </button>
                <button type="button" className="quiet" onClick={() => file.current?.click()}>
                  Import log
                </button>
                <input
                  type="file"
                  aria-label="Flight log backup"
                  accept=".json,application/json"
                  ref={file}
                  hidden
                  onChange={(e) => void upload(e.target.files?.[0])}
                />
              </div>
              <p role="status">{note}</p>
            </details>
          </>
        )}
      </main>
    </>
  )
}
