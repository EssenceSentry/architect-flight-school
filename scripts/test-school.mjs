import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"

const files = await Promise.all(
  [1, 2, 3, 4, 5].map((i) => readFile(`src/content/domain${i}.json`, "utf8").then(JSON.parse))
)
const tasks = files.flat(),
  bank = new Map(),
  skills = new Set(),
  prompts = new Set()
const skillCounts = [
  [13, 4, 5, 5, 7],
  [5, 4, 6, 6, 3],
  [4, 5, 5, 5],
  [6, 6, 5],
  [4, 5, 7, 5],
]
const official = (url) =>
  ["docs.aws.amazon.com", "aws.amazon.com", "anywhere.eks.amazonaws.com"].includes(
    new URL(url).hostname
  )
for (const t of tasks) {
  for (const l of t.lessons) {
    assert(l.recall?.endsWith("?") || l.recall?.length > 20)
    assert(l.body.length > 60)
    assert(official(l.source), l.source)
    for (const id of l.skills) skills.add(id)
  }
  for (const q of t.questions) {
    assert(!bank.has(q.id))
    assert(!prompts.has(q.prompt))
    bank.set(q.id, q)
    prompts.add(q.prompt)
    assert(t.lessons[q.lesson])
    assert(official(q.source), q.source)
    assert.equal(q.reasons.length, q.options.length)
    assert.equal(new Set(q.correct).size, q.correct.length)
    assert(q.correct.length > 0 && q.correct.every((i) => Number.isInteger(i) && q.options[i]))
    assert(q.correct.length === 1 ? q.options.length === 4 : q.options.length >= 5)
  }
}
const expected = skillCounts.flatMap((d, i) =>
  d.flatMap((count, j) => Array.from({ length: count }, (_, k) => `${i + 1}.${j + 1}.${k + 1}`))
)
assert.deepEqual(skills, new Set(expected))
console.log("All 115 blueprint skills and original cases validated.")
