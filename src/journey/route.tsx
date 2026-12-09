import type { CSSProperties } from "react"
import type { Experiment } from "./campaign"

type Node = [string, number, number]
type Edge = [number, number, boolean]
export function RouteTrace({
  kind,
  revised,
  changed,
}: {
  kind: Experiment
  revised: boolean
  changed: boolean
}) {
  let nodes: Node[], links: Edge[]
  if (kind === "queues") {
    nodes = [
      ["Orders", 34, 51],
      [revised ? "SNS" : "Queue", 110, 51],
      ["Issuance", 231, 26],
      ["Billing", 231, 77],
    ]
    links = [
      [0, 1, true],
      [1, 2, true],
      [1, 3, revised],
    ]
  } else if (kind === "routes") {
    nodes = [
      ["Venue", 30, 51],
      [revised ? "Endpoint" : "Peer", 134, 51],
      ["Booking API", 238, 51],
    ]
    links = [
      [0, 1, true],
      [1, 2, revised],
    ]
  } else {
    nodes = [
      ["Primary", 34, 51],
      [revised ? "Replica" : "Backup", 131, 51],
      ["Reopen", 235, 51],
    ]
    links = [
      [0, 1, true],
      [1, 2, true],
    ]
  }
  if (kind === "queues" && !changed) {
    nodes = nodes.slice(0, 3)
    links = links.slice(0, 2)
  }
  if (kind === "routes" && !changed)
    links = [
      [0, 1, true],
      [1, 2, true],
    ]
  const title = !changed
    ? kind === "queues"
      ? "Issuance receives every order"
      : kind === "routes"
        ? "The client reaches the private booking service"
        : "The recovered service meets the original objectives"
    : kind === "queues"
      ? revised
        ? "Each subscriber receives its own queued copy"
        : "The shared queue drains before billing returns"
      : kind === "routes"
        ? revised
          ? "The endpoint reaches the booking service"
          : "Overlapping networks block the peer"
        : revised
          ? "The secondary reopens within the target"
          : "Backup restoration exceeds the target"
  return (
    <figure className="route-figure">
      <svg viewBox="0 0 278 108" role="img" aria-label={title}>
        {links.map(([a, b, pass], i) => {
          const [, x, y] = nodes[a],
            [, tx, ty] = nodes[b]
          return (
            <g key={nodes[a][0] + nodes[b][0]}>
              <line x1={x} y1={y} x2={tx} y2={ty} className={pass ? "route-path" : "route-block"} />
              {pass ? (
                <g transform={`translate(${x} ${y})`}>
                  <circle
                    className="route-packet"
                    r={3}
                    style={
                      {
                        "--packet-x": tx - x + "px",
                        "--packet-y": ty - y + "px",
                        animationDelay: (i ? 0.7 : 0) + "s",
                      } as CSSProperties
                    }
                  />
                </g>
              ) : (
                <text
                  className="route-stop"
                  x={(x + tx) / 2}
                  y={(y + ty) / 2 - 3}
                  textAnchor="middle"
                >
                  ×
                </text>
              )}
            </g>
          )
        })}
        {nodes.map(([label, x, y]) => (
          <g key={label}>
            <circle className="route-node" cx={x} cy={y} r={5} />
            <text x={x} y={y + 18} textAnchor="middle">
              {label}
            </text>
          </g>
        ))}
      </svg>
      <figcaption>{title}</figcaption>
    </figure>
  )
}
