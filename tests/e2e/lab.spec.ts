import { test, expect } from "@playwright/test";
import { features } from "../../features/registry";
test("command center interactions, persistence, agent and onboarding", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Intelligence, with a little wonder." }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Wave to NOVA", exact: true }).click();
  await expect(page.locator(".state-label")).toHaveText("greeting");
  await page
    .getByRole("button", { name: "Toggle hologram", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Toggle hologram", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page
    .getByRole("button", { name: "Toggle reactive orb", exact: true })
    .click();
  await expect(
    page.getByRole("img", { name: "Interactive orb scene" }),
  ).toBeVisible();
  await page
    .getByRole("button", { name: "What can I explore?", exact: true })
    .click();
  await expect(page.locator(".message.assistant")).toContainText(
    "digital twin",
  );
  await page.reload();
  await expect(page.locator(".message.assistant")).toContainText(
    "digital twin",
  );
  await page.getByRole("button", { name: "Preview plan", exact: true }).click();
  await page
    .getByRole("button", { name: "Run approved tools", exact: true })
    .click();
  await expect(page.locator(".agent-steps")).toContainText("Result:");
  await page.getByRole("button", { name: "Take a tour", exact: true }).click();
  await expect(page.getByRole("dialog")).toBeVisible();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await expect(page.getByRole("dialog")).toContainText("Think out loud");
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect(errors).toEqual([]);
});
test("all thirteen playground workspaces open and reset", async ({ page }) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => {
    if (m.type() === "error") errors.push(m.text());
  });
  await page.goto("/playground");
  for (const f of features.filter((f) => f.page === "/playground")) {
    await page.locator(`[data-feature="${f.id}"]`).click();
    await expect(page.locator(".workspace-header h2")).toHaveText(f.name);
    await expect(page.locator("#experiment-workspace")).not.toContainText(
      "Loading experiment…",
    );
    await page
      .getByRole("button", { name: "Reset experiment", exact: true })
      .click();
    await expect(page.locator(".workspace-header h2")).toHaveText(f.name);
    await page
      .getByRole("button", { name: "Close experiment", exact: true })
      .click();
  }
  expect(errors).toEqual([]);
});
test("forecast, what-if, scanning, image demo and report produce actual results", async ({
  page,
}) => {
  await page.goto("/playground?experiment=prediction");
  await page
    .getByRole("textbox", { name: "Forecast values", exact: true })
    .fill("2,4,6,8");
  await expect(page.locator("table")).toContainText("10.00");
  await page
    .getByRole("button", { name: "Save forecast run", exact: true })
    .click();
  await expect(
    page.getByRole("button", { name: "Run saved", exact: true }),
  ).toBeVisible();
  await page.goto("/playground?experiment=whatif");
  await page.getByRole("slider", { name: "Occupants", exact: true }).fill("20");
  await expect(page.locator(".metric-row")).toContainText("8.31");
  await page
    .getByRole("button", { name: "Save model run", exact: true })
    .click();
  await page.goto("/playground?experiment=scanner");
  await page
    .getByRole("textbox", { name: "Document text", exact: true })
    .fill(
      "Plants need water. Plants need sunlight. Sunlight provides energy. Healthy plants grow.",
    );
  await page
    .getByRole("button", { name: "Summarize locally", exact: true })
    .click();
  await expect(page.locator(".summary-result")).toContainText("Plants");
  await page.goto("/playground?experiment=image");
  await page
    .getByRole("button", { name: "Create procedural demo", exact: true })
    .click();
  await expect(page.locator(".image-result img")).toHaveAttribute(
    "src",
    /^data:image\/png/,
  );
  await expect(page.locator(".image-result")).toContainText("Procedural demo");
  await page.goto("/playground?experiment=report");
  const dl = page.waitForEvent("download");
  await page
    .getByRole("button", { name: "Download complete report", exact: true })
    .click();
  expect((await dl).suggestedFilename()).toBe("ai-wow-lab-report.html");
});
test("missing credentials and failed AI calls are recoverable", async ({
  page,
  request,
}) => {
  const response = await request.post("/api/ai", {
    data: { task: "translation", text: "Hello", target: "Malay" },
  });
  expect(response.status()).toBe(503);
  await page.goto("/playground?experiment=translation");
  await page.getByRole("button", { name: "Translate", exact: true }).click();
  await expect(page.locator("p[role=alert]")).toContainText("not configured");
  await expect(
    page.getByRole("button", { name: "Translate", exact: true }),
  ).toBeEnabled();
  await page.goto("/");
  await page.getByLabel("Assistant mode").selectOption("connected");
  await page
    .getByRole("textbox", { name: "Message NOVA", exact: true })
    .fill("Hello");
  await page.getByRole("button", { name: "Send message", exact: true }).click();
  await expect(page.locator("p[role=alert]")).toContainText("not configured");
  await page.getByLabel("Assistant mode").selectOption("demo");
  await page
    .getByRole("textbox", { name: "Message NOVA", exact: true })
    .fill("hello");
  await page.getByRole("button", { name: "Send message", exact: true }).click();
  await expect(page.locator(".message.assistant")).toContainText("Hello!");
});
test("camera denied, unsupported speech, invalid input and WebGL failure", async ({
  page,
}) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "mediaDevices", {
      configurable: true,
      value: {
        getUserMedia: () =>
          Promise.reject(new DOMException("Denied", "NotAllowedError")),
      },
    });
    Object.defineProperty(window, "webkitSpeechRecognition", {
      configurable: true,
      value: undefined,
    });
    Object.defineProperty(window, "SpeechRecognition", {
      configurable: true,
      value: undefined,
    });
    const original = HTMLCanvasElement.prototype.getContext;
    HTMLCanvasElement.prototype.getContext = function (
      this: HTMLCanvasElement,
      type,
      ...args
    ) {
      if (String(type).startsWith("webgl")) return null;
      return original.call(this, type, ...args);
    } as typeof original;
  });
  await page.goto("/playground?experiment=vision");
  await page.getByRole("button", { name: "Start camera", exact: true }).click();
  await expect(page.locator("p[role=alert]")).toContainText(
    "permission denied",
  );
  await expect(
    page.getByRole("button", { name: "Start camera", exact: true }),
  ).toBeEnabled();
  await page.goto("/");
  await expect(page.locator(".scene-fallback").first()).toContainText(
    "3D unavailable",
  );
  await page
    .getByRole("button", { name: "Start microphone", exact: true })
    .click();
  await expect(page.locator("p[role=alert]")).toContainText("unavailable");
  await page.goto("/playground?experiment=prediction");
  await page
    .getByRole("textbox", { name: "Forecast values", exact: true })
    .fill("broken, data");
  await expect(page.locator("p[role=alert]")).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Save forecast run", exact: true }),
  ).toBeDisabled();
});
test("digital twin evolves, manual gestures select, and mobile navigation works", async ({
  page,
}) => {
  await page.goto("/playground?experiment=twin");
  await page
    .getByRole("button", { name: "Run simulation", exact: true })
    .click();
  await expect(page.locator(".result-surface")).not.toContainText(
    "Simulated time: 0 seconds",
  );
  await page.getByRole("button", { name: "Pause", exact: true }).click();
  await page.getByRole("button", { name: "Save run", exact: true }).click();
  await page.goto("/playground?experiment=gestures");
  await page.getByRole("button", { name: "Compute", exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Compute", exact: true }),
  ).toHaveClass(/secondary/);
  await page
    .getByRole("slider", { name: "Manual rotation", exact: true })
    .fill("1");
  await page.setViewportSize({ width: 390, height: 844 });
  await page
    .getByRole("button", { name: "Toggle navigation", exact: true })
    .click();
  await page.getByRole("link", { name: "Command center 01" }).click();
  await expect(page).toHaveURL("/");
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
  await page.locator("#analytics").scrollIntoViewIfNeeded();
  await expect(page.locator("#analytics")).toHaveCSS("opacity", "1");
  await page.evaluate(() => window.scrollTo({top:0,behavior:"instant"}));
  await page.screenshot({ path: "test-results/mobile.png", fullPage: true });
});
test("desktop visual review", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 1080 });
  await page.goto("/");
  await expect(page.locator("canvas").first()).toBeVisible();
  await page.locator("#analytics").scrollIntoViewIfNeeded();
  await expect(page.locator("#analytics")).toHaveCSS("opacity", "1");
  await page.evaluate(() => window.scrollTo({top:0,behavior:"instant"}));
  await page.screenshot({ path: "test-results/desktop.png", fullPage: true });
  await page.goto("/playground");
  for (const card of await page.locator("[data-feature]").all()) {
    await card.scrollIntoViewIfNeeded();
    await expect(card).toHaveCSS("opacity", "1");
  }
  await page.evaluate(() => window.scrollTo({top:0,behavior:"instant"}));
  await page.screenshot({
    path: "test-results/playground.png",
    fullPage: true,
  });
});
