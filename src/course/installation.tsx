import { useEffect, useState } from "react"

type Prompt = Event & { prompt: () => Promise<void>; userChoice: Promise<{ outcome: string }> }
const web = ["https:", "http:"].includes(location.protocol)
let invitation: Prompt | null = null
window.addEventListener("beforeinstallprompt", (e) => {
  e.preventDefault()
  invitation = e as Prompt
  window.dispatchEvent(new Event("flight-install"))
})
if (web) {
  for (const [rel, href] of [
    ["manifest", "app.webmanifest"],
    ["apple-touch-icon", "icons/flight-180.png"],
  ]) {
    const link = document.createElement("link")
    link.rel = rel
    link.href = new URL(href, location.href).href
    document.head.append(link)
  }
}
export function Installation() {
  const [canPrompt, enable] = useState(Boolean(invitation)),
    [installed, setInstalled] = useState(
      () =>
        matchMedia("(display-mode: standalone)").matches ||
        !!(navigator as Navigator & { standalone?: boolean }).standalone
    ),
    [status, setStatus] = useState("")
  useEffect(() => {
    const update = () => enable(Boolean(invitation)),
      done = () => {
        invitation = null
        enable(false)
        setInstalled(true)
      }
    window.addEventListener("flight-install", update)
    window.addEventListener("appinstalled", done)
    let alive = true
    function offlineUnavailable() {
      if (alive) setStatus("Offline installation is unavailable in this browser.")
    }
    // An activated worker has finished caching its entire release. Ask it to
    // match the chapter names so an older installation cannot announce readiness.
    function checkEdition() {
      const manifest = document.getElementById("plate-index")
      const files: string[] = manifest ? JSON.parse(manifest.textContent ?? "{}").files : []
      navigator.serviceWorker.controller?.postMessage({ type: "check-offline-edition", files })
    }
    function receiveEdition(event: MessageEvent) {
      if (
        alive &&
        event.source === navigator.serviceWorker.controller &&
        event.data?.type === "offline-edition-ready"
      )
        setStatus("Lessons, illustrations and simulators are available offline.")
    }
    const serviceWorkers =
      web && isSecureContext && import.meta.env.PROD ? navigator.serviceWorker : undefined
    if (serviceWorkers) {
      setStatus("Saving the course for offline study…")
      serviceWorkers.addEventListener("controllerchange", checkEdition)
      serviceWorkers.addEventListener("message", receiveEdition)
      serviceWorkers
        .register("./sw.js", { updateViaCache: "none" })
        .then(() => serviceWorkers.ready)
        .then(checkEdition)
        .catch(offlineUnavailable)
    }
    return () => {
      alive = false
      serviceWorkers?.removeEventListener("controllerchange", checkEdition)
      serviceWorkers?.removeEventListener("message", receiveEdition)
      window.removeEventListener("flight-install", update)
      window.removeEventListener("appinstalled", done)
    }
  }, [])
  return (
    <details className="paper course-backup">
      <summary>{installed ? "Installed app" : "Install on a phone or computer"}</summary>
      {web ? (
        <>
          <p>
            {installed
              ? "Open Flight School from your home screen or app launcher."
              : "On iPhone, open Safari, tap Share, then Add to Home Screen and select Open as Web App if offered. On Android, open the Chrome menu and choose Install app or Add to Home screen."}
          </p>
          {canPrompt && !installed && (
            <button
              type="button"
              className="primary"
              onClick={async () => {
                const p = invitation
                if (!p) return
                invitation = null
                enable(false)
                try {
                  await p.prompt()
                  await p.userChoice
                } catch {
                  setStatus("Use your browser’s install menu.")
                }
              }}
            >
              Install Flight School
            </button>
          )}
          {location.hostname === "127.0.0.1" && (
            <p>
              <a href="/mobile-setup">Pair a phone with this Mac</a>
            </p>
          )}
          <p role="status">{status}</p>
        </>
      ) : (
        <p>
          Open the classroom on this Mac to install the app. For a phone, use the mobile classroom
          launcher. <a href="http://127.0.0.1:8743/">Open Mac classroom</a>
        </p>
      )}
    </details>
  )
}
