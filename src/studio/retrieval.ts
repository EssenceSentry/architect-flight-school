import { check, contract, control, type Frame, frame, type Mission } from "./model"

type Memo = {
  id: string
  carrier: string
  topic: string
  rev: number
  lang: string
  tokens: string[]
}
const topics = ["refund", "gate", "baggage", "boarding", "meal", "connection"]
function corpus(): Memo[] {
  return ["Atlas", "Beacon"].flatMap((carrier) =>
    topics.flatMap((topic) =>
      [1, 2].flatMap((rev) =>
        ["en", "es"].map((lang) => ({
          id: [carrier, topic, rev, lang].join("/"),
          carrier,
          topic,
          rev,
          lang,
          tokens: [topic, "policy", ...(rev === 1 ? ["handbook", "airport"] : [])],
        }))
      )
    )
  )
}
export const retrieval: Mission = {
  id: "briefing",
  domain: 1,
  title: "Cleared for answers",
  concept: "Tenant-aware retrieval",
  icon: "book",
  task: "1.2",
  lesson: 3,
  time: "query",
  stationNames: ["Staff question", "Metadata filter", "Ranked chunks", "Answer evidence"],
  links: [
    [0, 1],
    [1, 2],
    [2, 3],
  ],
  measures: ["Correct evidence", "Foreign chunks", "Missed queries"],
  units: ["queries", "chunks", "queries"],
  controls: [
    control("Access filter", "Shared corpus", "Tenant before search", "Tenant after top-k"),
    control(
      "Document eligibility",
      "All revisions",
      "Current revision",
      "Current + requested language"
    ),
    control("Reference budget", "1 chunk", "3 chunks", "8 chunks"),
  ],
  contracts: [
    contract(
      "Carrier handbooks",
      "Return current, correctly localized evidence for at least 11 of 12 staff questions. Expose zero foreign-carrier chunks to the generation step and send at most 36 chunks total.",
      "I publish two-language handbooks for Atlas and Beacon. The same policy names refer to different carrier decisions. Each query supplies its authenticated carrier and requested language. A wrong translation is unusable.",
      "Alternating carrier sessions"
    ),
    contract(
      "One citation per answer",
      "A handheld reader can display only one reference per query. Supply the correct carrier, current revision, and requested language for all twelve queries with at most twelve context chunks total.",
      "I run the mobile reader. We enforce strict tenant isolation. Each question can send exactly one useful reference. Our older handbooks repeat the same keywords and sometimes rank above the current one.",
      "Tight context window"
    ),
  ],
  assumptions:
    "This is a transparent lexical retrieval model over 48 synthetic policy chunks. Rank counts shared words; ties use stable document order. The old revision contains an extra matching term. Metadata is authoritative in this exercise. The engine measures retrieved evidence, independent of model-generated prose.",
  source: "https://docs.aws.amazon.com/bedrock/latest/userguide/kb-test-config.html",
  simulate([scope, version, depth], v) {
    const docs = corpus(),
      k = [1, 3, 8][depth],
      frames: Frame[] = []
    let correct = 0,
      foreign = 0,
      total = 0
    for (let t = 0; t < 12; t++) {
      const carrier = t % 2 ? "Beacon" : "Atlas",
        topic = topics[t % 6],
        lang = t % 3 ? "es" : "en",
        words = [topic, "policy", "handbook"]
      const pool = docs.filter(
        (d) =>
          (scope !== 1 || d.carrier === carrier) &&
          (version === 0 || d.rev === 2) &&
          (version !== 2 || d.lang === lang)
      )
      const ranked = pool
        .map((d) => ({
          d,
          score: d.topic === topic ? d.tokens.filter((word) => words.includes(word)).length : 0,
        }))
        .filter((x) => x.score > 0)
        .sort((a, b) => b.score - a.score)
        .slice(0, k)
      const context = ranked.map((r) => r.d).filter((d) => scope !== 2 || d.carrier === carrier)
      const fit = context.some((d) => d.carrier === carrier && d.lang === lang && d.rev === 2)
      correct += Number(fit)
      foreign += context.filter((d) => d.carrier !== carrier).length
      total += context.length
      frames.push(
        frame(
          [correct, foreign, t + 1 - correct],
          [
            carrier + " · " + lang,
            pool.length + " eligible",
            ranked.length + " retrieved",
            context.length + " in prompt",
          ],
          [1, pool.length / docs.length, context.length / k],
          `${carrier} asks for ${topic} in ${lang}. ${fit ? "Current evidence found." : "Current evidence missing."}`
        )
      )
    }
    return {
      frames,
      checks: [
        check(
          "Evidence recall",
          correct >= (v ? 12 : 11),
          `${correct}/12 requests include the required reference.`
        ),
        check(
          "Tenant isolation",
          foreign === 0,
          `${foreign} foreign-carrier chunks reached the generation context.`
        ),
        check(
          "Context budget",
          total <= (v ? 12 : 36),
          `${total} chunks sent. Budget ${v ? 12 : 36}.`
        ),
      ],
    }
  },
}
