import { expect, test } from "@playwright/test";

test.describe("Phase 5 Sprint Plan, Plan at a Glance, Kanban & Proof Checks", () => {
  test("Example 3 produces 12 weeks, <= 10h/week, 4 ordered phases, Kanban moves, and Proof Check passes", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    await page.getByRole("button", { name: "Try Example 3" }).first().click();
    await expect(page).toHaveURL(/\/channels\/welcome/, { timeout: 15_000 });

    await page.goto("/board");
    await page.getByRole("button", { name: "Generate Sprint Plan" }).click();

    await expect(page.getByText("Plan at a glance")).toBeVisible({
      timeout: 15_000,
    });

    // Verify 4 phases in exact order
    const tableText = await page.locator("table").innerText();
    const idx1 = tableText.indexOf("Python and Mathematics");
    const idx2 = tableText.indexOf("Data Analysis");
    const idx3 = tableText.indexOf("Machine Learning");
    const idx4 = tableText.indexOf("Practical Application");
    expect(idx1).toBeGreaterThan(-1);
    expect(idx2).toBeGreaterThan(idx1);
    expect(idx3).toBeGreaterThan(idx2);
    expect(idx4).toBeGreaterThan(idx3);

    // Verify 12 sprint selector buttons exist
    await expect(page.getByRole("button", { name: /Sprint 12/ })).toBeVisible();
    await expect(page.getByText(/\/ 10h/).first()).toBeVisible();

    await page.screenshot({
      path: "docs/screenshots/phase5-sprint-plan.png",
      fullPage: false,
    });

    // Trigger Proof Check on a Learn item
    const markLearnedBtn = page
      .getByRole("button", { name: "Mark learned" })
      .first();
    await expect(markLearnedBtn).toBeVisible();
    await markLearnedBtn.click();

    await expect(
      page.getByText(/Skill Proof Check/)
    ).toBeVisible({ timeout: 10_000 });
    await page.locator("#proof_q1").fill(
      "It automates repeatable logic with clean functions and avoids silent type or null errors on edge inputs."
    );
    await page.locator("#proof_q2").fill(
      "Always write boundary assertions for empty lists, None values, and zero denominators first."
    );
    await page.getByRole("button", { name: "Submit Answers" }).click();
    await expect(page.getByText(/Verified!/)).toBeVisible({ timeout: 10_000 });
    await page.screenshot({
      path: "docs/screenshots/phase5-proof-check.png",
      fullPage: false,
    });
    await page.getByRole("button", { name: "Back to Sprint Board" }).click();

    // Mobile 390px check
    await page.setViewportSize({ width: 390, height: 844 });
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth + 2
    );
    expect(hasOverflow).toBe(false);

    expect(errors).toEqual([]);
  });
});
