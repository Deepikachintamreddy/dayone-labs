import { expect, test } from "@playwright/test";

test.describe("Phase 7 Growth System, Kudos, Badges & Verified Skill Record", () => {
  test("Passing a ticket posts kudos to #kudos and updates /profile Verified Skill Record", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    await page.getByRole("button", { name: "Try Example 1" }).first().click();
    await expect(page).toHaveURL(/\/channels\/welcome/, { timeout: 15_000 });

    // Pass SQL ticket DL-108
    await page.goto("/board");
    await page.getByLabel("Search tickets").fill("DL-108");
    await page.getByRole("button", { name: "Open Ticket" }).first().click();
    await page.getByRole("button", { name: "Use Plain Text Editor" }).click();
    await page
      .getByLabel("Plain code editor")
      .fill(
        "SELECT city, COUNT(*) AS user_count FROM users WHERE plan = 'pro' AND is_active = 1 GROUP BY city ORDER BY user_count DESC, city ASC;"
      );
    await page.getByRole("button", { name: "Run Tests" }).click();
    await expect(page.getByText("All Passed")).toBeVisible({ timeout: 15_000 });
    await page.getByRole("button", { name: "Submit for Review" }).click();
    await expect(page.getByText("Approved", { exact: true })).toBeVisible({
      timeout: 10_000,
    });
    await page.getByLabel("Close ticket drawer").click();

    // Check #kudos
    await page.goto("/channels/kudos");
    await expect(page.getByText("Ananya Verma").first()).toBeVisible();
    await page.screenshot({
      path: "docs/screenshots/phase7-kudos.png",
      fullPage: false,
    });

    // Check #my-team
    await page.goto("/channels/my-team");
    await expect(page.getByText(/DL-108/)).toBeVisible();

    // Check /profile & Verified Skill Record
    await page.goto("/profile");
    await expect(
      page.getByText("Practice record from DayOne Labs, a learning simulation")
    ).toBeVisible();
    await expect(
      page.getByText(/not an employment certificate/)
    ).toBeVisible();
    await expect(page.getByText("First PR")).toBeVisible();
    await expect(page.getByText(/SQL • Level 1/)).toBeVisible();
    await page.screenshot({
      path: "docs/screenshots/phase7-profile-record.png",
      fullPage: false,
    });

    // Mobile 390px check
    await page.setViewportSize({ width: 390, height: 844 });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(hasOverflow).toBe(false);

    expect(errors).toEqual([]);
  });
});
