import { test, expect } from "@playwright/test";
// Optional: real model downloads and inference against Chromium's synthetic camera.
// This does NOT verify detection accuracy or physical hardware.
test("optional MediaPipe downloads and actual inference on synthetic video", async ({
  page,
  context,
}) => {
  test.skip(
    process.env.LIVE_MODELS !== "1",
    "Set LIVE_MODELS=1 to download external model assets.",
  );
  test.setTimeout(180000);
  await context.grantPermissions(["camera"]);
  for (const feature of ["vision", "expression", "gestures"]) {
    await page.goto(`/playground?experiment=${feature}`);
    await page
      .getByRole("button", { name: "Start camera", exact: true })
      .click();
    await Promise.race([
      page
        .getByText("Local model running · up to 7 frames/sec", { exact: true })
        .waitFor({ state: "visible", timeout: 90000 }),
      page
        .locator("p[role=alert]")
        .waitFor({ state: "visible", timeout: 90000 })
        .then(async () => {
          throw new Error(await page.locator("p[role=alert]").innerText());
        }),
    ]);
    await expect(page.locator("p[role=alert]")).toHaveCount(0);
    await page
      .getByRole("button", { name: "Stop & release camera", exact: true })
      .click();
    await expect(
      page.getByRole("button", { name: "Start camera", exact: true }),
    ).toBeEnabled();
  }
});
