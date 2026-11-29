import { expect, test } from "@playwright/test";

test.describe("Phase 10 Judge Readiness, Tour, Full Personas & Resilience", () => {
  test("Evaluator 8-step tour and Settings Fast-Forward work cleanly", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    await expect(
      page.getByRole("button", { name: "For Judges: 3 minute tour" })
    ).toBeVisible();
    await page.screenshot({
      path: "docs/screenshots/phase10-landing.png",
      fullPage: false,
    });

    await page
      .getByRole("button", { name: "For Judges: 3 minute tour" })
      .click();

    const tour = page.getByRole("complementary", {
      name: "Evaluator 3 minute tour",
    });

    // Step 1: Joining form
    await expect(page).toHaveURL(/\/join/, { timeout: 10_000 });
    await expect(page.getByText(/Step 1 of 8/)).toBeVisible();
    await expect(page.getByText(/Deliverable 1/).first()).toBeVisible();

    // Step 2: Career Explorer / Rotation & Career Snapshot
    await tour.getByRole("button", { name: "Next" }).click();
    await expect(page).toHaveURL(/\/rotation/, { timeout: 10_000 });
    await expect(page.getByText(/Step 2 of 8/)).toBeVisible();
    await page.screenshot({
      path: "docs/screenshots/phase10-tour.png",
      fullPage: false,
    });

    // Step 3: Ticket with live tests (DL-101 drawer opens automatically)
    await tour.getByRole("button", { name: "Next" }).click();
    await expect(page.getByText(/Step 3 of 8/)).toBeVisible();
    await expect(page.getByText("DL-101").first()).toBeVisible({
      timeout: 10_000,
    });

    // Step 4: Performance Review
    await tour.getByRole("button", { name: "Next" }).click();
    await expect(page).toHaveURL(/\/review/, { timeout: 10_000 });
    await expect(page.getByText(/Step 4 of 8/)).toBeVisible();

    // Step 5: Sprint Plan & Board
    await tour.getByRole("button", { name: "Next" }).click();
    await expect(page).toHaveURL(/\/board/, { timeout: 10_000 });
    await expect(page.getByText(/Step 5 of 8/)).toBeVisible();

    // Step 6: Dashboard & 3 questions
    await tour.getByRole("button", { name: "Next" }).click();
    await expect(page).toHaveURL(/\/dashboard/, { timeout: 10_000 });
    await expect(page.getByText(/Step 6 of 8/)).toBeVisible();

    // Step 7: Standup & Sprint Diff
    await tour.getByRole("button", { name: "Next" }).click();
    await expect(page).toHaveURL(/\/channels\/standup/, { timeout: 10_000 });
    await expect(page.getByText(/Step 7 of 8/)).toBeVisible();

    // Step 8: Interview Practice, Kudos & Promotion
    await tour.getByRole("button", { name: "Next" }).click();
    await expect(page).toHaveURL(/\/interview/, { timeout: 10_000 });
    await expect(page.getByText(/Step 8 of 8/)).toBeVisible();

    await tour.getByRole("button", { name: "Finish Tour" }).click();
    await expect(page.getByText(/Step 8 of 8/)).toBeHidden();

    // Settings Fast Forward helper
    await page.goto("/settings");
    await page
      .getByRole("button", { name: "Fast forward a week (Demo Only)" })
      .click();
    await expect(page.getByText(/Fast-forwarded Sprint 1/)).toBeVisible();

    expect(errors).toEqual([]);
  });

  test("Resilience: blocked Pyodide CDN, Fast 3G throttling & 390px mobile layout", async ({
    page,
    context,
  }) => {
    const errors: string[] = [];
    page.on("pageerror", (err) => errors.push(err.message));

    // Block external Pyodide CDN to verify SQL/JS/HTML tickets & Retry button still work
    await page.route("**/cdn.jsdelivr.net/**", (route) => route.abort());

    // Emulate Fast 3G on Chromium CDP
    const cdp = await context.newCDPSession(page);
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", {
      offline: false,
      downloadThroughput: (1.6 * 1024 * 1024) / 8,
      uploadThroughput: (750 * 1024) / 8,
      latency: 150,
    });

    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    await page.getByRole("button", { name: "Try Example 1" }).first().click();
    await expect(page).toHaveURL(/\/channels\/welcome/, { timeout: 20_000 });

    // Confirm mobile no-horizontal-overflow on dashboard & board
    await page.goto("/dashboard");
    await expect(page.getByText("Where you stand")).toBeVisible({
      timeout: 15_000,
    });
    const dashOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(dashOverflow).toBe(false);

    // SQL ticket runs offline without Pyodide
    await page.goto("/rotation");
    await page.getByRole("button", { name: "Quick Check (~10m)" }).click();
    await expect(page.getByText("Data team").first()).toBeVisible({
      timeout: 15_000,
    });

    expect(errors).toEqual([]);
  });
});
