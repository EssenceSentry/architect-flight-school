import { useCallback, useEffect, useRef, useState } from "react"
import { AppIcon } from "./app-icon"
import { Installation } from "./course/installation"
import { previousLines, Radio } from "./course/instruments"
import { TutorSettings } from "./course/tutor-settings"
import { useHandoff } from "./journey/use-handoff"
import { empty, type Profile, storeKey, validProfile } from "./lib/school"
import { blankMinutes, type Minutes, nextBite, type RadioLine, resumeLegacy } from "./minute/model"
import { MinutePath, MinutePlayer, RevisitPlayer } from "./minute/school"
import { reviewDestination } from "./minute/trail"
import { activityChange, recordActivity } from "./tower/activity"
import { dayCode } from "./tower/dates"

function resumeProfile(p: Profile): Profile {
  return p.minutes ? { ...p, minutes: resumeLegacy(p.minutes) } : p
}
function loadProfile() {
  try {
    const raw = localStorage.getItem(storeKey)
    if (raw) {
      const v = JSON.parse(raw)
      if (validProfile(v)) {
        const r = v.minutes?.run
        if (r && !r.lines) {
          const old = previousLines(r.key)
          if (old.length) r.lines = old.map((l, i) => ({ ...l, at: r.began + i }))
        }
        return { p: resumeProfile(v), error: "" }
      }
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
    [note, setNote] = useState(""),
    [pathChat, setPathChat] = useState<RadioLine[]>([])
  const handoff = useHandoff(p, writeProfile)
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
        if (validProfile(v)) writeProfile(resumeProfile(v))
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
      writeProfile(resumeProfile(v))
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
        if (after === prior) return prev
        const now = Date.now()
        return {
          ...prev,
          minutes: {
            ...after,
            goalAt: after.dailyGoal !== prior.dailyGoal ? now : after.goalAt,
            run:
              after.run && after.run !== prior.run
                ? { ...after.run, modified: Math.max(now, (prior.run?.modified ?? 0) + 1) }
                : after.run,
          },
        }
      }),
    [setP]
  )
  const s = p.minutes ?? blankMinutes(),
    player = hash === "#minute/play" && !!s.run,
    revisit = reviewDestination(hash, s),
    path = hash === "#path" || hash.startsWith("#path?")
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
    if (!player && !revisit && !path && hash === location.hash) {
      history.replaceState(null, "", "#path")
      setHash("#path")
    }
  }, [player, revisit, path, hash])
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
      <TutorSettings />
      <main id="content" tabIndex={-1}>
        {warning && (
          <p className="alert" role="alert">
            {warning}
          </p>
        )}
        {s.run && (
          <div hidden={!player} inert={!player}>
            <MinutePlayer key={s.run.key} s={s} update={update} />
          </div>
        )}
        {revisit ? (
          <RevisitPlayer
            key={hash}
            id={revisit.id}
            service={revisit.service}
            saved={s}
            save={update}
          />
        ) : (
          !player && (
            <>
              <MinutePath
                s={s}
                update={update}
                target={new URLSearchParams(hash.split("?")[1]).get("lesson") ?? undefined}
              />
              <Radio
                session="course-map"
                onPath
                flight={nextBite(s, Date.now())}
                lines={pathChat}
                remember={setPathChat}
                markHelp={() => {}}
                memory=""
                reading=""
                decision="The learner is looking at the lesson path. Help with the current topic or the study sequence."
              />
              <Installation />
              <p className="handoff-status" role="status">
                {handoff}
              </p>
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
          )
        )}
      </main>
    </>
  )
}
