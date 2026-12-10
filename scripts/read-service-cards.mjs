// Follow the same ungraded service introductions a learner sees before an activity.
export async function readServiceCards(page) {
  await page.locator(".minute-player").waitFor()
  const next = page
    .locator(".foundation-card")
    .getByRole("button", { name: "Continue", exact: true })
  const names = []
  while (await next.isVisible()) {
    names.push(await page.locator(".foundation-card h1").innerText())
    await next.click()
  }
  return names
}
