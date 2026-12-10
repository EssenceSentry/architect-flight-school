import { Settings2, X } from "lucide-react"
import { useEffect, useRef, useState } from "react"
import { setPersonalKey, usePersonalKey } from "./personal-tutor"
import "./tutor-settings.css"

export function openTutorSettings() {
  window.dispatchEvent(new Event("open-tutor-settings"))
}
export function TutorSettings() {
  const dialog = useRef<HTMLDialogElement>(null),
    input = useRef<HTMLInputElement>(null)
  const ready = usePersonalKey()
  const [status, setStatus] = useState("")
  useEffect(() => {
    function open() {
      setStatus("")
      dialog.current?.showModal()
    }
    window.addEventListener("open-tutor-settings", open)
    return () => window.removeEventListener("open-tutor-settings", open)
  }, [])
  return (
    <>
      <button
        type="button"
        aria-label="Tutor settings"
        title="Tutor settings"
        className="quiet tutor-setting-button"
        onClick={openTutorSettings}
      >
        <Settings2 size={16} />
        <span>Tutor settings</span>
      </button>
      <dialog
        ref={dialog}
        className="personal-tutor-dialog"
        aria-labelledby="tutor-setting-title"
        onClose={() => {
          if (input.current) input.current.value = ""
        }}
      >
        <header>
          <h2 id="tutor-setting-title">Tutor settings</h2>
          <button
            type="button"
            aria-label="Close tutor settings"
            className="quiet"
            onClick={() => dialog.current?.close()}
          >
            <X size={20} />
          </button>
        </header>
        <p>
          Your questions and relevant lesson material go directly to OpenAI. Usage is billed to your
          OpenAI account.
        </p>
        <form
          onSubmit={(e) => {
            e.preventDefault()
            const value = input.current?.value.trim()
            if (!value || !input.current) return
            setPersonalKey(value)
            input.current.value = ""
            setStatus("Personal key set. You can ask the tutor in any lesson.")
          }}
        >
          <label htmlFor="personal-openai-key">
            {ready ? "Replace OpenAI API key" : "OpenAI API key"}
          </label>
          <input
            id="personal-openai-key"
            type="password"
            ref={input}
            required
            pattern="\S+"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            aria-describedby="key-lifetime"
          />
          <small id="key-lifetime">
            The key stays in this tab’s memory until you reload, close the tab, or remove it.
          </small>
          <div className="actions">
            <button type="submit" className="primary">
              {ready ? "Replace key" : "Use this key"}
            </button>
            {ready && (
              <button
                type="button"
                className="quiet"
                onClick={() => {
                  setPersonalKey("")
                  if (input.current) input.current.value = ""
                  setStatus("Personal key removed.")
                }}
              >
                Remove key
              </button>
            )}
          </div>
        </form>
        <p role="status">{status || (ready ? "Personal key set for this tab." : "")}</p>
        <a href="https://platform.openai.com/api-keys" target="_blank" rel="noreferrer">
          Manage keys on OpenAI
        </a>
      </dialog>
    </>
  )
}
