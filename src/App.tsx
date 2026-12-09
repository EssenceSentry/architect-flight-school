import { BookMarked, BookOpen, Compass, Gauge, LayoutDashboard, Plane, Timer } from "lucide-react"
import { useCallback, useEffect, useState } from "react"
import { AppIcon } from "@/app-icon"
import {
  empty,
  finish,
  grade,
  type Mode,
  newSession,
  type Profile,
  record,
  type Session,
  storeKey,
  tasks,
  validProfile,
} from "@/lib/school"
import { blankMinutes, type Minutes } from "@/minute/model"
import { MinutePath, MinutePlayer } from "@/minute/school"
import { Coach } from "@/screens/coach"
import { Curriculum, TaskReader } from "@/screens/curriculum"
import { Deck, Practice } from "@/screens/deck"
import { Incident } from "@/screens/incident"
import { Logbook } from "@/screens/logbook"
import { Debrief, Quiz } from "@/screens/quiz"
import { Recall } from "@/screens/recall"
import { Simulator } from "@/screens/simulator"
import { missionById, missions, rememberTrial, type Trial } from "@/studio/catalog"
import { Checkride } from "@/studio/checkride"
import { Atlas, Studio } from "@/studio/console"
import { activityChange, recordActivity } from "@/tower/activity"
import { dayCode } from "@/tower/dates"
import { Investigation, Tower } from "@/tower/dispatch"
import { Planner } from "@/tower/planner"
import { emptyTower, type TowerLog } from "@/tower/record"
import { Wiring } from "@/tower/wiring"

const nav = [
  { id: "deck", title: "Flight deck", icon: LayoutDashboard },
  { id: "manual", title: "Field manual", icon: BookOpen },
  { id: "practice", title: "Practice", icon: Compass },
  { id: "simulator", title: "Simulator", icon: Gauge },
  { id: "logbook", title: "Logbook", icon: BookMarked },
]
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
    [warning, setWarning] = useState(saved.error)
  const [hash, setHash] = useState(location.hash.slice(1) || "deck"),
    [now, setNow] = useState(Date.now)
  const [route, param, lesson] = hash.split("/"),
    [confirm, setConfirm] = useState<{ mode: Mode; task?: string } | null>(null)
  const setP = useCallback((change: (p: Profile) => Profile) => {
    const date = dayCode(new Date())
    writeProfile((before) => {
      const after = change(before)
      const entries = activityChange(before, after)
      if (!Object.keys(entries).length) return after
      return { ...after, studyDays: recordActivity(after.studyDays ?? {}, date, entries) }
    })
  }, [])
  const done = useCallback(() => {
    setP(finish)
    location.hash = "debrief/0"
  }, [setP])
  useEffect(() => {
    const fn = () => {
      setHash(location.hash.slice(1) || "deck")
      setConfirm(null)
      window.scrollTo(0, 0)
      requestAnimationFrame(() =>
        document.querySelector<HTMLElement>("main")?.focus({ preventScroll: true })
      )
    }
    window.addEventListener("hashchange", fn)
    return () => window.removeEventListener("hashchange", fn)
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
  const deadline = p.active?.deadline
  useEffect(() => {
    if (!deadline) return
    const tick = () => {
      const t = Date.now()
      setNow(t)
      if (t >= deadline) done()
    }
    tick()
    const timer = setInterval(tick, 1000)
    window.addEventListener("focus", tick)
    return () => {
      clearInterval(timer)
      window.removeEventListener("focus", tick)
    }
  }, [deadline, done])
  function launch(mode: Mode, task?: string) {
    const session = newSession(p, mode, task)
    if (!session.ids.length) return
    setP((prev) => ({ ...prev, active: session }))
    setConfirm(null)
    setNow(Date.now())
    location.hash = "flight"
  }
  function start(mode: Mode, task?: string) {
    if ((mode === "Mock exam" || p.active) && !(p.active?.mode === mode && mode !== "Task drill"))
      setConfirm({ mode, task })
    else if (p.active?.mode === mode && mode !== "Task drill") location.hash = "flight"
    else launch(mode, task)
  }
  function patch(v: Partial<Session>) {
    setP((prev) => (prev.active ? { ...prev, active: { ...prev.active, ...v } } : prev))
  }
  function saveTrial(key: string, r: Trial) {
    setP((prev) => ({
      ...prev,
      studio: { ...prev.studio, [key]: rememberTrial(key, prev.studio?.[key] ?? [], r) },
    }))
  }
  function updateTower(fn: (v: TowerLog) => TowerLog) {
    setP((prev) => ({ ...prev, tower: fn(prev.tower ?? emptyTower()) }))
  }
  const updateMinutes = useCallback(
    (fn: (s: Minutes) => Minutes) =>
      setP((prev) => ({ ...prev, minutes: fn(prev.minutes ?? blankMinutes()) })),
    [setP]
  )
  const minuteProps = { s: p.minutes ?? blankMinutes(), update: updateMinutes }
  const towerProps = { log: p.tower ?? emptyTower(), update: updateTower }
  const mission = missionById.get(param)
  const task = tasks.find((t) => t.id === param),
    session = p.history[Number(param ?? 0)],
    section =
      ["tower", "investigate", "report", "dispatch", "wiring"].includes(route) ||
      route === "checkride" ||
      route === "studio" ||
      route === "incident"
        ? "simulator"
        : route === "task"
          ? "manual"
          : route === "minute" || route === "plan" || route === "flight" || route === "recall"
            ? "practice"
            : route === "debrief"
              ? "logbook"
              : route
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
          <a href="#deck" className="brand">
            <AppIcon />
            <span>
              Architect <b>Flight School</b>
            </span>
          </a>
          <nav aria-label="Main navigation">
            {nav.map((n) => (
              <a key={n.id} href={`#${n.id}`} aria-current={section === n.id ? "page" : undefined}>
                <n.icon size={16} />
                {n.title}
              </a>
            ))}
          </nav>
        </div>
      </header>
      <main id="content" tabIndex={-1}>
        {warning && (
          <p role="alert" className="alert">
            {warning}
          </p>
        )}
        {confirm ? (
          <section className="paper launch">
            <p className="kicker">
              <Timer size={16} /> Session briefing
            </p>
            <h1>{confirm.mode}</h1>
            {confirm.mode === "Mock exam" && (
              <p>
                You have 180 minutes for 75 single- and multiple-response scenarios. You can return
                to flagged items before submitting. The timer continues if you close the app.
              </p>
            )}
            {p.active && (
              <p>
                Starting this session will replace your unfinished {p.active.mode.toLowerCase()}.
                Any practice decisions already checked remain in your log.
              </p>
            )}
            <div className="actions">
              <button
                type="button"
                className="primary"
                onClick={() => launch(confirm.mode, confirm.task)}
              >
                <Plane size={17} /> Begin {confirm.mode.toLowerCase()}
              </button>
              <button type="button" className="quiet" onClick={() => setConfirm(null)}>
                Go back
              </button>
            </div>
          </section>
        ) : route === "minute" ? (
          param === "play" ? (
            <MinutePlayer {...minuteProps} />
          ) : (
            <MinutePath
              key={hash}
              {...minuteProps}
              preferred={param && lesson ? param + "/" + lesson : undefined}
            />
          )
        ) : route === "plan" ? (
          <Planner p={p} start={start} save={(v) => setP((prev) => ({ ...prev, itinerary: v }))} />
        ) : route === "tower" || route === "dispatch" ? (
          <Tower {...towerProps} desk={route === "dispatch" ? param : undefined} />
        ) : route === "investigate" || route === "report" ? (
          <Investigation {...towerProps} reportId={route === "report" ? param : undefined} />
        ) : route === "wiring" ? (
          <Wiring key={param} {...towerProps} id={param} />
        ) : route === "manual" ? (
          <Curriculum p={p} domain={[1, 2, 3, 4, 5].includes(Number(param)) ? Number(param) : 0} />
        ) : route === "task" && task ? (
          <TaskReader
            key={hash}
            initialIndex={lesson === undefined ? undefined : Number(lesson)}
            t={task}
            p={p}
            mark={(id) =>
              setP((prev) => ({
                ...prev,
                read: prev.read.includes(id)
                  ? prev.read.filter((v) => v !== id)
                  : [...prev.read, id],
              }))
            }
            drill={() => start("Task drill", task.id)}
          />
        ) : route === "practice" ? (
          <Practice p={p} start={start} />
        ) : route === "recall" ? (
          <Recall
            p={p}
            rate={(key, ok) =>
              setP((prev) => ({
                ...prev,
                recalls: {
                  ...prev.recalls,
                  [key]: record(prev.recalls ?? {}, key, ok, Date.now()),
                },
              }))
            }
          />
        ) : route === "incident" ? (
          <Incident
            path={p.incident ?? []}
            save={(incident) => setP((prev) => ({ ...prev, incident }))}
          />
        ) : route === "checkride" ? (
          <Checkride
            key={hash}
            m={mission ?? missions[0]}
            record={p.studio ?? {}}
            save={saveTrial}
          />
        ) : route === "studio" ? (
          mission ? (
            <Studio
              key={hash}
              m={mission}
              v={lesson === "1" ? 1 : 0}
              record={p.studio ?? {}}
              save={saveTrial}
            />
          ) : (
            <Atlas record={p.studio ?? {}} />
          )
        ) : route === "simulator" ? (
          <Simulator />
        ) : route === "logbook" ? (
          <Logbook
            p={p}
            restore={(v) => {
              writeProfile(v)
              setWarning("")
            }}
          />
        ) : route === "flight" && p.active ? (
          <Quiz
            key={p.active.started}
            s={p.active}
            patch={patch}
            now={now}
            grade={() => setP(grade)}
            finish={done}
          />
        ) : route === "debrief" && session ? (
          <Debrief key={session.started} s={session} />
        ) : (
          <Deck p={p} start={start} />
        )}
      </main>
      {!(route === "minute" && param === "play" && p.minutes?.run && !p.minutes.run.end) && (
        <Coach locked={p.active?.mode === "Mock exam"} />
      )}
    </>
  )
}
