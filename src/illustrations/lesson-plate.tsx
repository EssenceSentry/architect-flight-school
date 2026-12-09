import { Expand, Image as ImageIcon, X } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import type { Flight } from "../course/types"
import { plateSource } from "./library"
import "./plates.css"

const exhibitCaptions: Record<string, string> = {
  "1.1/0":
    "The SQS feeder sends a single ticket to one worker tray. The SNS press produces a copy for each subscriber tray.",
  "3.2/1":
    "The brass washer represents a NAT processing charge. Sending the same S3 traffic through the gateway endpoint bypasses the toll press.",
  "example/3.2/1":
    "The upper track carries S3 traffic through the NAT gateway. The lower track reaches S3 through its gateway endpoint, bypassing NAT processing.",
}

export function LessonPlate({
  flight,
  reveal,
  onHint,
}: {
  flight: Flight
  reveal: boolean
  onHint?: () => void
}) {
  const [opened, setOpened] = useState(false)
  const [source, setSource] = useState("")
  const [error, setError] = useState(false)
  const [attempt, retry] = useState(0)
  const dialog = useRef<HTMLDialogElement>(null)
  const visible = reveal || opened
  useEffect(() => {
    if (!visible) return
    let alive = true,
      objectUrl = ""
    setSource("")
    setError(false)
    plateSource(flight.id, attempt)
      .then((url) => {
        objectUrl = url.startsWith("blob:") ? url : ""
        if (alive) setSource(url)
        else if (objectUrl) URL.revokeObjectURL(objectUrl)
      })
      .catch(() => {
        if (alive) setError(true)
      })
    return () => {
      alive = false
      if (objectUrl) URL.revokeObjectURL(objectUrl)
    }
  }, [flight.id, visible, attempt])
  const description = exhibitCaptions[flight.id] ?? flight.checks[0].why
  if (!visible)
    return (
      <button
        className="plate-hint quiet"
        type="button"
        onClick={() => {
          onHint?.()
          setOpened(true)
        }}
      >
        <ImageIcon size={17} />
        Show illustrated hint
      </button>
    )
  return (
    <figure className="lesson-plate" aria-label={"Illustrated lesson: " + flight.title}>
      <div className="plate-frame">
        {error ? (
          <div className="plate-retry">
            <span>The illustration could not load.</span>
            <button className="quiet" type="button" onClick={() => retry((v) => v + 1)}>
              Retry illustration
            </button>
          </div>
        ) : (
          source && <img src={source} alt={description} onError={() => setError(true)} />
        )}
        {source && !error && (
          <button
            type="button"
            className="plate-enlarge"
            aria-label="Enlarge illustration"
            onClick={() => dialog.current?.showModal()}
          >
            <Expand size={18} />
          </button>
        )}
      </div>
      <figcaption>{description}</figcaption>
      <dialog
        ref={dialog}
        className="plate-dialog"
        aria-label={flight.title + " · enlarged illustration"}
      >
        <header>
          <strong>{flight.title}</strong>
          <button
            type="button"
            className="quiet"
            aria-label="Close illustration"
            onClick={() => dialog.current?.close()}
          >
            <X size={20} />
          </button>
        </header>
        {source && <img src={source} alt={description} />}
        <p>{description}</p>
      </dialog>
    </figure>
  )
}
