import { Navigation } from "lucide-react"
export function AppIcon({ className = "" }: { className?: string }) {
  return (
    <span className={`brand-mark ${className}`}>
      <Navigation aria-hidden size={23} fill="currentColor" />
    </span>
  )
}
