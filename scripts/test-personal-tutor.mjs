import assert from "node:assert/strict"
import { readFile } from "node:fs/promises"
import { chromium, devices, webkit } from "playwright"

const origin = "https://course.example"
const prefix = "/architect-flight-school/"
const shell = await readFile("dist/pages.html", "utf8")
const testKey = "example-learner-key"
for (const [browserType, device] of [
  [chromium, "Pixel 7"],
  [webkit, "iPhone 13"],
]) {
  const browser = await browserType.launch()
  try {
    const page = await browser.newPage({ ...devices[device], serviceWorkers: "block" })
    const sent = [],
      unexpected = []
    let replyStatus = 401
    await page.route("**/*", async (route) => {
      const request = route.request(),
        url = new URL(request.url())
      if (url.protocol === "blob:") return route.continue()
      if (url.href === "https://api.openai.com/v1/responses") {
        sent.push({ authorization: request.headers().authorization, body: request.postDataJSON() })
        return route.fulfill({
          status: replyStatus,
          contentType: "application/json",
          body: JSON.stringify(
            replyStatus === 200
              ? {
                  output: [
                    {
                      content: [
                        { type: "output_text", text: "Each subscriber has its own SQS queue." },
                      ],
                    },
                  ],
                }
              : { error: { message: "Fixture error" } }
          ),
        })
      }
      assert(
        !JSON.stringify([request.url(), request.headers(), request.postData()]).includes(testKey),
        "A personal key left the OpenAI request"
      )
      if (url.origin !== origin || !url.pathname.startsWith(prefix)) {
        unexpected.push(url.href)
        return route.abort()
      }
      const file = url.pathname.slice(prefix.length)
      if (!file || file === "index.html")
        return route.fulfill({ contentType: "text/html", body: shell })
      if (file.startsWith("api/")) {
        unexpected.push(file)
        return route.abort()
      }
      if (/^(?:plates\/[\w-]+\.bin|icons\/[\w-]+\.png|app\.webmanifest)$/.test(file))
        return route.fulfill({ path: "dist/" + file })
      return route.fulfill({ status: 404, body: "" })
    })
    await page.goto(origin + prefix)
    const settings = page.getByRole("button", { name: "Open tutor settings", exact: true })
    const dialog = page.getByRole("dialog", { name: "Tutor settings", exact: true })
    const close = () => page.getByRole("button", { name: "Close tutor settings" }).click()
    await page.getByRole("button", { name: "Open tutor chat" }).click()
    await settings.click()
    await dialog.getByLabel("OpenAI API key", { exact: true }).fill(testKey + "-old")
    await dialog.getByRole("button", { name: "Use this key" }).click()
    await close()
    await page.getByRole("button", { name: "Close tutor chat" }).click()
    await page.getByRole("button", { name: "Start minute lesson", exact: true }).click()
    await page.getByRole("button", { name: "Open tutor chat" }).click()
    await page.getByLabel("Message the tutor").fill("Why does fanout help?")
    const send = page.getByRole("button", { name: "Send message" })
    await send.click()
    await page.getByText(/OpenAI rejected this key/).waitFor()
    await page.getByRole("button", { name: "Open tutor settings" }).click()
    await dialog.getByLabel("Replace OpenAI API key").fill(testKey)
    await dialog.getByRole("button", { name: "Replace key" }).click()
    await close()
    replyStatus = 200
    await send.click()
    await page.getByText("Each subscriber has its own SQS queue.", { exact: true }).waitFor()
    assert.equal(sent.length, 2)
    assert.equal(sent[0].authorization, "Bearer " + testKey + "-old")
    assert.equal(sent[1].authorization, "Bearer " + testKey)
    assert.equal(sent[1].body.store, false)
    assert.match(sent[1].body.input[0].content, /Simple Queue Service/)
    assert.equal(sent[1].body.input.at(-1).content, "Why does fanout help?")
    assert(!JSON.stringify(sent[1].body).includes(testKey))
    assert(
      !(await page.evaluate(
        (key) => JSON.stringify([localStorage, sessionStorage]).includes(key),
        testKey
      ))
    )
    await page.getByRole("button", { name: "Close tutor chat" }).click()
    await page.getByRole("button", { name: "Open tutor chat" }).click()
    await page.getByRole("log").getByText("Each subscriber has its own SQS queue.").waitFor()
    await page.getByRole("button", { name: "Open tutor settings" }).click()
    await dialog.getByRole("button", { name: "Remove key" }).click()
    await dialog.getByText("Personal key removed.").waitFor()
    await close()
    await page.getByRole("button", { name: "Set up the OpenAI tutor" }).click()
    await dialog.getByLabel("OpenAI API key", { exact: true }).fill(testKey)
    await dialog.getByRole("button", { name: "Use this key" }).click()
    await page.reload()
    await page.getByRole("button", { name: "Open tutor chat" }).click()
    await settings.click()
    assert.equal(await dialog.getByLabel("OpenAI API key", { exact: true }).inputValue(), "")
    assert.equal(await dialog.getByRole("button", { name: "Remove key" }).count(), 0)
    assert.deepEqual(unexpected, [])
    console.log(
      device +
        " passed public-site tutor setup, direct requests, rejected key, replacement, removal and reload."
    )
  } finally {
    await browser.close()
  }
}
