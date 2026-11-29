import { expect, test } from "@playwright/test";

test.describe("Phase 2 Code Runners & Ticket Drawer", () => {
  test("SQL, JavaScript, HTML/CSS, and Python tickets execute and pass in the browser with Arjun hint and PR review", async ({
    page,
  }) => {
    test.setTimeout(90_000);
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1280, height: 850 });
    await page.goto("/");
    await page.getByRole("button", { name: "Try Example 1" }).first().click();
    await expect(page).toHaveURL(/\/channels\/welcome/);

    await page.goto("/board");
    await expect(
      page.getByText("Practice Tickets Workbench (All 49 Tickets)")
    ).toBeVisible();

    // 1. SQL Ticket (DL-108)
    await page.getByLabel("Search tickets").fill("DL-108");
    await page.getByRole("button", { name: "Open Ticket" }).first().click();
    await expect(page.getByText("Active Pro Users by City").first()).toBeVisible();

    // Switch to plain editor for deterministic typing, run starter (should fail), ask Arjun, then pass
    await page.getByRole("button", { name: "Use Plain Text Editor" }).click();
    await page.getByRole("button", { name: "Run Tests" }).click();
    await expect(page.getByText("Needs Fix")).toBeVisible({ timeout: 15_000 });

    await page.getByRole("button", { name: /Ask Arjun/ }).click();
    await expect(page.getByText("Arjun's Hint")).toBeVisible({ timeout: 10_000 });

    await page
      .getByLabel("Plain code editor")
      .fill(
        "SELECT city, COUNT(*) AS user_count FROM users WHERE plan = 'pro' AND is_active = 1 GROUP BY city ORDER BY user_count DESC, city ASC;"
      );
    await page.getByRole("button", { name: "Run Tests" }).click();
    await expect(page.getByText("All Passed")).toBeVisible({ timeout: 15_000 });
    await page.getByRole("button", { name: "Submit for Review" }).click();
    await expect(page.getByText("PR Code Review")).toBeVisible({ timeout: 10_000 });
    await expect(page.getByText("Approved", { exact: true })).toBeVisible();
    await page.screenshot({
      path: "docs/screenshots/phase2-sql-review.png",
      fullPage: false,
    });
    await page.getByLabel("Close ticket drawer").click();

    // 2. JavaScript Ticket (DL-117)
    await page.getByLabel("Search tickets").fill("DL-117");
    await page.getByRole("button", { name: "Open Ticket" }).first().click();
    await page.getByRole("button", { name: "Use Plain Text Editor" }).click();
    await page
      .getByLabel("Plain code editor")
      .fill(
        "function countByStatus(tickets) { const counts = {}; for (const t of tickets) { counts[t.status] = (counts[t.status] || 0) + 1; } return counts; }"
      );
    await page.getByRole("button", { name: "Run Tests" }).click();
    await expect(page.getByText("All Passed")).toBeVisible({ timeout: 10_000 });
    await page.getByLabel("Close ticket drawer").click();

    // 3. HTML/CSS Ticket (DL-113)
    await page.getByLabel("Search tickets").fill("DL-113");
    await page.getByRole("button", { name: "Open Ticket" }).first().click();
    await expect(page.getByText("Sandboxed Live Preview")).toBeVisible();
    await page.getByRole("button", { name: "Use Plain Text Editor" }).click();
    await page
      .getByLabel("Plain code editor")
      .fill(
        '<main class="profile-card"><h1>Aarav Sharma</h1><p class="role">Frontend Intern</p><a class="portfolio-link" href="https://dayone.dev">View Portfolio</a></main>'
      );
    await page.getByRole("button", { name: "Run Tests" }).click();
    await expect(page.getByText("All Passed")).toBeVisible({ timeout: 10_000 });
    await page.screenshot({
      path: "docs/screenshots/phase2-html-preview.png",
      fullPage: false,
    });
    await page.getByLabel("Close ticket drawer").click();

    // 4. Python Ticket (DL-101) via Pyodide Web Worker
    await page.getByLabel("Search tickets").fill("DL-101");
    await page.getByRole("button", { name: "Open Ticket" }).first().click();
    await page.getByRole("button", { name: "Use Plain Text Editor" }).click();
    await page
      .getByLabel("Plain code editor")
      .fill(
        "def clean_readings(values):\n    valid = [v for v in values if v is not None and -50 <= v <= 120]\n    if not valid:\n        return 0.0\n    return round(sum(valid) / len(valid), 2)\n"
      );
    // Give Pyodide extra time on first cold CDN download if not yet preloaded
    await page.getByRole("button", { name: "Run Tests" }).click();
    await expect(page.getByText("Test Results:")).toBeVisible({ timeout: 30_000 });
    // If Pyodide was still warming up within 5s timeout, retry once cleanly
    const needsRetry = await page.getByText("timed out").isVisible().catch(() => false);
    if (needsRetry) {
      await page.waitForTimeout(4000);
      await page.getByRole("button", { name: "Run Tests" }).click();
    }
    await expect(page.getByText("All Passed")).toBeVisible({ timeout: 30_000 });
    await page.screenshot({
      path: "docs/screenshots/phase2-python-passed.png",
      fullPage: false,
    });
    await page.getByLabel("Close ticket drawer").click();

    // Check 390px mobile layout on /board
    await page.setViewportSize({ width: 390, height: 844 });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(hasOverflow).toBe(false);

    expect(errors).toEqual([]);
  });
});
