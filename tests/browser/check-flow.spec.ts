import { test, expect, type Page } from "@playwright/test";

async function enterSample(page: Page, sample = "Steroid cream") {
  await page.goto("/check");
  await page.getByRole("button", { name: sample, exact: true }).click();
  await page.getByRole("checkbox", { name: "I understand this is a synthetic example" }).check();
  await page.getByRole("checkbox", { name: "I agree to send" }).check();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Was it prescribed for you?" })).toBeVisible();
}

test("server matching, PDF, explicit save, Back and full deletion", async ({ page }, testInfo) => {
  const requests: Record<string, unknown>[] = [];
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => {
    if (request.url().endsWith("/api/check")) requests.push(request.postDataJSON());
  });
  await enterSample(page);
  await expect(page.getByRole("button", { name: "Review matches" })).toBeDisabled();
  await page.getByRole("radio", { name: "No Not prescribed for me", exact: true }).check();
  await page.getByRole("button", { name: "Back to label" }).click();
  await expect(page.getByRole("textbox", { name: "Ingredient-panel text" })).toHaveValue(/Clobetasol/);
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await expect(page.getByRole("radio", { name: "No Not prescribed for me", exact: true })).toBeChecked();
  await page.getByRole("button", { name: "Review matches" }).click();
  await expect(page.getByRole("article", { name: "Finding: Clobetasol propionate" })).toBeVisible();
  expect(requests.length).toBeGreaterThan(0);
  expect(Object.keys(requests.at(-1)!).sort()).toEqual(["confirmed_text", "has_panel", "prescribed"]);
  expect(await page.evaluate(() => localStorage.getItem("ss_checks_v1"))).toBeNull();
  const report = page.waitForResponse((response) => response.url().endsWith("/api/report"));
  const download = page.waitForEvent("download");
  await page.getByRole("button", { name: "Download PDF", exact: true }).click();
  const response = await report;
  expect(response.headers()["content-type"]).toContain("application/pdf");
  expect((await response.body()).subarray(0, 8).toString()).toBe("%PDF-1.4");
  await (await download).saveAs(testInfo.outputPath("review.pdf"));
  await page.getByRole("button", { name: "Save to this device", exact: true }).click();
  await expect(page.getByRole("link", { name: "Saved on this device" })).toBeVisible();
  await page.getByRole("link", { name: "Saved on this device" }).click();
  await expect(page.getByText("Selected record", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Back to list", exact: true }).click();
  await expect(page.getByText("Selected record", { exact: true })).toHaveCount(0);
  await page.evaluate(() => {
    localStorage.setItem("ss_profile_v1", JSON.stringify({ feel: ["Sensitive"], goals: [], flags: [] }));
    localStorage.setItem("ss_draft_v1", JSON.stringify({ text: "legacy draft" }));
    localStorage.setItem("ss_history_opt_in_v1", "true");
  });
  page.once("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Delete all local data" }).click();
  await expect(page.getByRole("heading", { name: "No saved checks yet." })).toBeVisible();
  const storage = await page.evaluate(() => ({
    legacy: localStorage.getItem("ss_draft_v1"),
    optIn: localStorage.getItem("ss_history_opt_in_v1"),
    profile: JSON.parse(localStorage.getItem("ss_profile_v1") ?? "{}"),
    draft: JSON.parse(sessionStorage.getItem("ss_check_flow_v2") ?? "{}"),
  }));
  expect(storage.legacy).toBeNull();
  expect(storage.optIn).toBeNull();
  expect(storage.profile.feel).toEqual([]);
  expect(storage.draft.text).toBe("");
  expect(errors).toEqual([]);
});

test("route guards, edit confirmation and 390px layout", async ({ page }, testInfo) => {
  await page.goto("/check/result");
  await expect(page).toHaveURL(/\/check$/);
  await enterSample(page, "Clean label");
  await page.getByRole("button", { name: "Back to label" }).click();
  await page.getByRole("checkbox", { name: "There is a readable ingredient panel" }).uncheck();
  await expect(page.getByRole("button", { name: "Continue", exact: true })).toBeDisabled();
  await page.getByRole("button", { name: "Clean label", exact: true }).click();
  await page.getByRole("textbox", { name: "Ingredient-panel text" }).fill("Aqua, Glycerin");
  await expect(page.getByRole("button", { name: "Continue", exact: true })).toBeDisabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
  await page.screenshot({ path: testInfo.outputPath("check.png"), fullPage: true, animations: "disabled" });
});

test("network failure allows unchanged samples only", async ({ page }) => {
  await enterSample(page);
  await page.route("**/api/check", (route) => route.abort("failed"));
  await page.getByRole("radio", { name: "Not sure I cannot confirm", exact: true }).check();
  await page.getByRole("button", { name: "Review matches" }).click();
  await expect(page.getByText("Offline sample preview.", { exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Download PDF", exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Check another label" }).click();
  await page.getByRole("textbox", { name: "Ingredient-panel text" }).fill("Aqua, Mercury");
  await page.getByRole("checkbox", { name: "I reviewed and corrected" }).check();
  await page.getByRole("checkbox", { name: "I agree to send" }).check();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("radio", { name: "No Not prescribed for me", exact: true }).check();
  await page.getByRole("button", { name: "Review matches" }).click();
  await expect(page.getByRole("heading", { name: "We couldn’t complete the check." })).toBeVisible();
  await expect(page.getByText("Offline sample preview.", { exact: true })).toHaveCount(0);
});

test("legacy frontend draft migrates without carrying confirmation or consent", async ({ page, context }) => {
  await page.goto("/");
  await page.evaluate(() => localStorage.setItem("ss_draft_v1", JSON.stringify({
    text: "Aqua, Mercury", hasPanel: true, prescribed: "not_sure", confirmed: true,
  })));
  await page.goto("/check");
  await expect(page.getByRole("textbox", { name: "Ingredient-panel text" })).toHaveValue("Aqua, Mercury");
  await expect(page.getByRole("checkbox", { name: "I reviewed and corrected" })).not.toBeChecked();
  await expect(page.getByRole("checkbox", { name: "I agree to send" })).not.toBeChecked();
  expect(await page.evaluate(() => localStorage.getItem("ss_draft_v1"))).toBeNull();
  const freshTab = await context.newPage();
  await freshTab.goto("/check");
  await expect(freshTab.getByRole("textbox", { name: "Ingredient-panel text" })).toHaveValue("");
  await freshTab.close();
});

test("mercury sample produces a red finding for each prescription answer", async ({ page }) => {
  await enterSample(page, "Mercury cream");
  for (const answer of ["no", "yes", "not_sure"]) {
    await page.locator(`input[type=radio][value="${answer}"]`).check();
    const checked = page.waitForResponse((response) => response.url().endsWith("/api/check"));
    await page.getByRole("button", { name: "Review matches", exact: true }).click();
    const response = await checked;
    expect(response.request().postDataJSON()).toEqual({ confirmed_text: "Aqua, Mercury, Glycerin", has_panel: true, prescribed: answer });
    const result = await response.json();
    expect(result.top_category).toBe("RED_BANNED_TOXIC");
    expect(result.flags[0].rule_id).toBe("HG-001");
    await expect(page.getByRole("article", { name: "Finding: Mercury", exact: true })).toBeVisible();
    await expect(page.getByText("Banned / toxic", { exact: true })).toBeVisible();
    await page.getByRole("button", { name: "Back to context", exact: true }).click();
  }
});

test("editing a no-flags label to mercury replaces the result and checked text", async ({ page }) => {
  await page.goto("/check");
  await page.getByRole("textbox", { name: "Ingredient-panel text" }).fill("Aqua, Glycerin");
  await page.getByRole("checkbox", { name: "I reviewed and corrected" }).check();
  await page.getByRole("checkbox", { name: "I agree to send" }).check();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  await page.getByRole("radio", { name: "No Not prescribed for me", exact: true }).check();
  await page.getByRole("button", { name: "Review matches", exact: true }).click();
  await expect(page.getByRole("article", { name: "Finding: No restricted matches", exact: true })).toBeVisible();
  await expect(page.getByTestId("checked-label-text")).toHaveText("Aqua, Glycerin");
  await page.getByRole("button", { name: "Review or correct label text", exact: true }).click();
  await page.getByRole("textbox", { name: "Ingredient-panel text" }).fill("Aqua, Mercury, Glycerin");
  await expect(page.getByRole("button", { name: "Continue", exact: true })).toBeDisabled();
  await page.getByRole("checkbox", { name: "I reviewed and corrected" }).check();
  await page.getByRole("button", { name: "Continue", exact: true }).click();
  const checked = page.waitForResponse((response) => response.url().endsWith("/api/check"));
  await page.getByRole("button", { name: "Review matches", exact: true }).click();
  const response = await checked;
  expect(response.request().postDataJSON().confirmed_text).toBe("Aqua, Mercury, Glycerin");
  await expect(page.getByTestId("checked-label-text")).toHaveText("Aqua, Mercury, Glycerin");
  await expect(page.getByRole("article", { name: "Finding: Mercury", exact: true })).toBeVisible();
  await expect(page.getByRole("article", { name: "Finding: No restricted matches", exact: true })).toHaveCount(0);
});
