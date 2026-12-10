import assert from "node:assert/strict"
import { createHash } from "node:crypto"
import { readFile, writeFile } from "node:fs/promises"
import "./course-loader.mjs"

const { units, course } = await import("../src/course/catalog.ts")
const { manuscript, serviceFlights } = await import("../src/course/field.ts")
const services = JSON.parse(await readFile("src/course/blueprint-services.json", "utf8"))
const { foundationByName, lessonServices } = await import("../src/course/service-foundations.ts")
const { examples } = await import("../src/course/catalog.ts")
const allLessons = [...course, ...examples.values()]
const used = new Set(allLessons.flatMap((f) => lessonServices(f, true).map((term) => term.name)))
for (const name of services) assert(used.has(name), name + " needs an introduction before use")
assert.deepEqual(used, new Set(foundationByName.keys()))
for (const term of foundationByName.values()) {
  assert(term.input && term.output && term.input !== term.output, term.name)
  assert(term.body.split(/\s+/).length >= 25 && term.body.split(/\s+/).length <= 80, term.name)
  assert(!term.body.includes("\n"), term.name)
}
assert.deepEqual(
  lessonServices(course[0], true).map((s) => s.name),
  ["Amazon SQS", "Amazon SNS"]
)
assert(
  lessonServices(
    course.find((f) => f.id === "backstage/policy"),
    true
  ).some((s) => s.name === "IAM")
)
assert(
  lessonServices(
    course.find((f) => f.id === "backstage/deploy"),
    true
  ).some((s) => s.name === "Amazon ECS")
)
console.log(
  "Verified service introductions across " +
    allLessons.length +
    " lesson and review variants, including all " +
    services.length +
    " blueprint entries."
)
const taskSkills = [
  [13, 4, 5, 5, 7],
  [5, 4, 6, 6, 3],
  [4, 5, 5, 5],
  [6, 6, 5],
  [4, 5, 7, 5],
]
const expected = taskSkills.flatMap((tasks, d) =>
  tasks.flatMap((n, t) => Array.from({ length: n }, (_, i) => [d + 1, t + 1, i + 1].join(".")))
)
const skills = new Map(),
  references = new Map(),
  number = new Map(course.map((f, i) => [f.id, i + 1]))
for (const unit of units)
  for (const [i, l] of unit.lessons.entries()) {
    const id = unit.id + "/" + i,
      lessons = course.filter((f) => f.anchor === id && f.category === "Field lesson"),
      body = l.body.trim().split(/\s+/).join(" ")
    assert.equal(lessons.map((f) => f.rule).join(" "), body, id + " lost teaching text")
    assert.equal(
      createHash("sha256").update(body).digest("hex"),
      manuscript[id].digest,
      id + " source changed; review its questions"
    )
    for (const k of l.skills) skills.set(k, [...(skills.get(k) ?? []), ...lessons])
  }
assert.deepEqual(new Set(skills.keys()), new Set(expected))
for (const f of serviceFlights)
  for (const c of f.checks) {
    const label = services.find((s) => s === c.answer || s.split(" (previously")[0] === c.answer)
    if (!label) continue
    assert(c.why.trim().split(/\s+/).length >= 5)
    references.set(label, f)
  }
assert.equal(services.length, 105)
assert.equal(new Set(services).size, 105)
assert.deepEqual(new Set(services), new Set(references.keys()))
const guide =
  "https://docs.aws.amazon.com/aws-certification/latest/solutions-architect-professional-03/"
const lines = [
  "# SAP-C03 coverage",
  "",
  `The ${course.length}-lesson path was compared with the December 9, 2026 AWS guide. The skill table identifies required lessons that teach the source material. The service table identifies a required design decision where each named service or feature is a correct answer with an explanation. The guide describes its service list as non-exhaustive. These mappings track the published scope and do not predict a score.`,
  "",
  "## Numbered skills",
  "",
  "| Skill | Required field lessons |",
  "| --- | --- |",
]
for (const [i, tasks] of taskSkills.entries()) {
  const d = i + 1
  lines.push(`| [Domain ${d}](${guide}solutions-architect-professional-03-domain${d}.html) | |`)
  for (const k of expected.filter((k) => k.startsWith(d + ".")))
    lines.push(
      "| " +
        k +
        " | " +
        skills
          .get(k)
          .map((f) => number.get(f.id) + ". " + f.title)
          .join(" · ") +
        " |"
    )
}
lines.push(
  "",
  "## In-scope services and features",
  "",
  "The 105 entries follow the [AWS service list](" + guide + "sap-03-in-scope-services.html).",
  "",
  "| Service or feature | Required decision |",
  "| --- | --- |"
)
for (const service of services) {
  const f = references.get(service)
  lines.push("| " + service + " | " + number.get(f.id) + ". " + f.title + " |")
}
const text = lines.join("\n") + "\n",
  file = "docs/exam-coverage.md"
if (process.argv.includes("--write")) await writeFile(file, text)
else
  assert.equal(
    await readFile(file, "utf8"),
    text,
    "Refresh the coverage map after changing the path."
  )
console.log(
  "Verified " +
    expected.length +
    " numbered skills, " +
    services.length +
    " assessed service entries and every source briefing in the mandatory path."
)
