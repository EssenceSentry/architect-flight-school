export type Control = { label: string; options: string[] }
export type Contract = { title: string; brief: string; client: string; event: string }
export type Check = { title: string; pass: boolean; evidence: string }
export type Frame = { values: number[]; labels: string[]; flow: number[]; event: string }
export type Trace = { frames: Frame[]; checks: Check[] }
export type Mission = {
  id: string
  domain: number
  title: string
  task: string
  lesson: number
  icon: string
  concept: string
  stationNames: string[]
  links: [number, number][]
  units: string[]
  measures: string[]
  time: string
  controls: Control[]
  contracts: Contract[]
  assumptions: string
  source: string
  simulate: (config: number[], variant: number) => Trace
}
export const control = (label: string, ...options: string[]): Control => ({ label, options })
export const contract = (
  title: string,
  brief: string,
  client: string,
  event: string
): Contract => ({ title, brief, client, event })
export const check = (title: string, pass: boolean, evidence: string): Check => ({
  title,
  pass,
  evidence,
})
export const frame = (values: number[], labels: string[], flow: number[], event = ""): Frame => ({
  values,
  labels,
  flow,
  event,
})
export function seeded(seed: number) {
  let x = seed >>> 0
  return () => {
    x = (Math.imul(x, 1664525) + 1013904223) >>> 0
    return x / 4294967296
  }
}
export function format(n: number) {
  return n.toLocaleString("en-US", { maximumFractionDigits: 2 })
}
