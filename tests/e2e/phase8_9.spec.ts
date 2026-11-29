import { expect, test } from "@playwright/test";

test.describe("Phases 8 & 9 Projects, Interview, Ask Riya, JD Check & Exports", () => {
  test("Assigned projects review, Interview evaluation, Ask Riya, and JD Check work cleanly", async ({
    page,
  }) => {
    const errors: string[] = [];
    page.on("console", (msg) => {
      if (msg.type() === "error") errors.push(msg.text());
    });
    page.on("pageerror", (err) => errors.push(err.message));

    await page.setViewportSize({ width: 1280, height: 900 });
    await page.goto("/");
    await page.getByRole("button", { name: "Try Example 2" }).first().click();
    await expect(page).toHaveURL(/\/channels\/welcome/, { timeout: 15_000 });

    // 1. Projects page + Submit & Approve
    await page.goto("/projects");
    await expect(
      page.getByText("Confidence Builder", { exact: true })
    ).toBeVisible({
      timeout: 10_000,
    });
    await page.getByRole("button", { name: "Submit Repo" }).first().click();
    await page
      .getByLabel("Public GitHub repository URL")
      .fill("https://github.com/dayone-demo/campus-booking");
    await page
      .getByLabel("Project build description")
      .fill(
        "Built an accessible room booking React app with overlap checks and persistent state."
      );
    await page.getByRole("button", { name: "Submit for Arjun Review" }).click();
    await expect(page.getByText("Approved (+100 XP)")).toBeVisible({
      timeout: 15_000,
    });
    await expect(page.getByText("Riya's Grounded Resume Bullets")).toBeVisible();
    await page.screenshot({
      path: "docs/screenshots/phase8-projects.png",
      fullPage: false,
    });

    // 2. Interview Practice Room + India Prep Guide
    await page.goto("/interview");
    await expect(page.getByText(/India Prep Guide/)).toBeVisible();
    await page
      .getByLabel("Your interview answer")
      .fill(
        "Promises and async/await run via the microtask queue after the call stack clears, which keeps UI event handlers responsive while waiting on network requests."
      );
    await page.getByRole("button", { name: "Evaluate Answer" }).click();
    await expect(page.getByText(/\/10/).first()).toBeVisible({ timeout: 10_000 });
    await page.screenshot({
      path: "docs/screenshots/phase8-interview.png",
      fullPage: false,
    });

    // 3. Ask Riya
    await page.goto("/riya");
    await page
      .getByRole("button", { name: "Am I ready for internships?" })
      .click();
    await expect(
      page.getByText("How the AI decided", { exact: false }).first()
    ).toBeVisible({
      timeout: 10_000,
    });

    // 4. JD Check
    await page.goto("/jd-check");
    await page.getByRole("button", { name: "Analyze JD Match" }).click();
    await expect(page.getByText(/Closest DayOne Role:/)).toBeVisible({
      timeout: 10_000,
    });
    await expect(
      page.getByText(/Additional JD terms outside core catalog:.*GraphQL/)
    ).toBeVisible();
    await page.screenshot({
      path: "docs/screenshots/phase9-jd-check.png",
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
