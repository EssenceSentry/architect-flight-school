import "./course-loader.mjs"

const { course, examples } = await import("../src/course/catalog.ts")
const first =
  "Horizontal 3:2 art-directed engineering infographic, designed as a plate from a contemporary industrial design museum catalog. Visually gorgeous tactile macro studio photograph of TWO physical mechanical exhibits side by side on a single warm ivory seamless plinth, softly raking afternoon light, precise geometry, muted ultramarine anodized aluminum, tiny coral-red accents. Clear single visual distinction about AWS message delivery. LEFT: a slim cobalt feeder holds a stack of matching punched railway tickets. One coral ticket emerges into ONE of two diverging polished-metal worker trays, other tray visibly empty. RIGHT: a sculptural blue duplicating press stamps the same coral punched ticket into BOTH separate output trays. The single ticket versus identical pair must be unmistakable even as a tiny thumbnail. Sophisticated editorial layout, generous air around both machines, softly grounded shadows. Deliberate orthographic cutaway view, very little surface detail, exceptional physical material rendering. Typesetting: only two small clean bold sans serif exhibit labels, “SQS” under the left device and “SNS” under the right. NO title, words elsewhere, explanatory captions, arrows, keylines, borders, gradients or diagram boxes. Do not invent numbers. Include the actual TWO distinct mechanisms; don't draw duplicate machines. The web app supplies the headline and accessible text."
const style =
  "Create a meticulously art-directed, landscape 3:2 educational infographic as a photograph of a bespoke physical teaching exhibit from an industrial design museum. This belongs to the same collection as a precision cobalt ticket feeder and duplication press on an ivory plinth. Design a NEW physical exhibit specifically for the lesson below. Translate the actual AWS mechanism into one readable working object, small apparatus, set of components or contrasting pair. Shape, movement, object count, boundaries, arrangement or material changes must explain the concept visually. Think custom miniature industrial design, exact tolerances, satin ultramarine enamel, brushed aluminum, small signal-red moving pieces, warm off-white seamless studio backdrop, precise orthographic three-quarter camera, soft contact shadows and believable macro materials. Show the apparatus fully, with breathing room and a single strong focal point. Vary compositions with this content: exploded model, physical routing board, indexed drawers, evidence instruments, mechanical sequence, tactile transaction rows. No generic cloud icons, screens full of text, arrow soup or repeated decorative machinery. Set at most 2–4 short clean sans serif technical labels under or beside the objects using exact AWS terminology from the brief. No heading, footer, explanatory paragraph, invented metrics, logo or fake UI. The app prints the exact technical caption separately. For multi-part material illustrate the main specific contrast or causal relationship. Do not visualize incorrect alternatives as true. Architectural teaching model only; stay grounded in the supplied facts."
for (const f of [...course, ...examples.values()]) {
  const evidence = [
    f.title,
    f.rule,
    ...f.checks.map((c) => c.prompt + " — " + c.answer + ". " + c.why),
  ]
  if (f.lab)
    for (const i of [0, 1])
      evidence.push("When " + f.lab.options[i] + ": " + f.lab.observe(i).reading)
  let prompt = f.id === "1.1/0" ? first : style + "\nLesson material:\n" + evidence.join("\n")
  if (f.id === "example/3.2/1")
    prompt +=
      " Show a physical routing comparison. On one side red tokens from a private worker pass through a NAT processing wheel on the way to S3. On the other side a red path bypasses the NAT wheel and connects through the S3 gateway endpoint to S3. Use exactly three small engraved labels: NAT gateway, S3 gateway endpoint, Amazon S3. Absolutely no numbers, price tags, readout screens, gauges or counters anywhere. Use only the two visible paths and idle wheel to demonstrate the architectural correction."
  if (f.id === "3.2/1")
    prompt +=
      " Show the fee mechanism in close-up: an S3-bound workload's red parcel passes through a blue NAT gateway toll press, which drops a brass washer into a small fee tray. Beside it a separate, open S3 gateway endpoint chute lets an identical parcel pass to the S3 bin without a toll press. Use only three engraved labels: NAT gateway, S3 gateway endpoint, Amazon S3. No numerals, counters, invented charges or priced cross-zone hops. Distinguish NAT processing cost from all other AWS costs."
  console.log(JSON.stringify({ id: f.id, file: f.id.replaceAll("/", "--") + ".webp", prompt }))
}
