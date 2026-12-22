import { test, expect } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import path from "node:path";

test("local mock workflow and responsive layouts", async ({ page }) => {
  const stamp = String(Date.now());
  const isolated = process.env.E2E_API_URL;
  if (!isolated)
    throw new Error("Set E2E_API_URL to an isolated test API before running this test.");
  await page.route("http://127.0.0.1:8000/**", async (route) => {
    const url = new URL(route.request().url());
    await route.continue({
      url: (isolated.endsWith("/") ? isolated.slice(0, -1) : isolated) + url.pathname + url.search,
    });
  });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Overview" })).toBeVisible();
  await page.getByRole("link", { name: "Agents", exact: true }).click();
  await page.getByRole("button", { name: "Add agent" }).click();
  await page.getByLabel("Name", { exact: true }).fill(`Browser test oracle ${stamp}`);
  await page.getByLabel("Provider").selectOption("mock");
  await page.getByLabel("Model identifier").fill("fixture");
  await page.getByRole("button", { name: "Create agent" }).click();
  await expect(page.getByText(`Browser test oracle ${stamp}`)).toBeVisible();
  const agentRow = page.getByRole("row").filter({ hasText: `Browser test oracle ${stamp}` });
  await agentRow.getByRole("button", { name: "Edit" }).click();
  await page.getByLabel("System prompt").fill("Fixture prompt");
  await page.getByRole("button", { name: "Save agent" }).click();
  await agentRow.getByRole("button", { name: "History" }).click();
  await expect(page.getByText("Version 2", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Close", exact: true }).click();
  await page.getByRole("link", { name: "Benchmarks" }).click();
  await page.getByRole("button", { name: "Install dataset" }).first().click();
  await expect(page.getByRole("status")).toHaveText("Action completed.");
  await page.getByRole("link", { name: "Datasets", exact: true }).click();
  await page.getByRole("button", { name: "Upload dataset" }).click();
  await page.getByLabel("Name", { exact: true }).fill(`Browser dataset ${stamp}`);
  await page.getByLabel("JSON dataset").setInputFiles({
    name: "tasks.json",
    mimeType: "application/json",
    buffer: Buffer.from('[{"input":"2 + 2","expected":"4"}]'),
  });
  await page.getByRole("button", { name: "Create dataset" }).click();
  await expect(page.getByText(`Browser dataset ${stamp}`)).toBeVisible();
  await page.getByRole("button", { name: "New experiment" }).click();
  await page.getByLabel("Name", { exact: true }).fill("Browser test run");
  await page
    .getByRole("combobox", { name: "Dataset", exact: true })
    .selectOption({ label: "Reasoning · 3 tasks" });
  await page.getByRole("checkbox", { name: new RegExp(`Browser test oracle ${stamp}`) }).check();
  await page.getByRole("button", { name: "Launch experiment" }).click();
  await expect(page.getByRole("heading", { name: "Browser test run" })).toBeVisible();
  await expect(page.getByText("completed", { exact: true })).toBeVisible();
  await expect(page.locator(".trace")).toHaveCount(3);
  await page.locator(".trace summary").first().click();
  await expect(page.getByText("Response", { exact: true }).first()).toBeVisible();
  await page.getByRole("link", { name: "Regression tests" }).click();
  await page.getByRole("combobox", { name: "Baseline experiment" }).selectOption({ index: 1 });
  await page.getByRole("combobox", { name: "Candidate experiment" }).selectOption({ index: 1 });
  await page.getByRole("combobox", { name: "Baseline agent" }).selectOption({ index: 1 });
  await page.getByRole("combobox", { name: "Candidate agent" }).selectOption({ index: 1 });
  await page.getByRole("button", { name: "Run comparison" }).click();
  await expect(page.getByRole("status")).toContainText("Passed");
  await page.goto("/");
  await expect(page.locator(".chart")).toBeVisible();
  await page
    .getByRole("combobox", { name: "Agent", exact: true })
    .selectOption({ label: "Browser test oracle " + stamp });
  await expect(page.getByRole("button", { name: "Clear filters" })).toBeVisible();
  await page.getByRole("button", { name: "Clear filters" }).click();
  const audit = process.env.AUDIT_DIR;
  if (audit) {
    await mkdir(audit, { recursive: true });
    for (const [width, height] of [
      [1440, 900],
      [1280, 800],
      [768, 1024],
      [390, 844],
    ]) {
      await page.setViewportSize({ width, height });
      await page.screenshot({
        path: path.join(audit, `overview-${width}.png`),
        fullPage: true,
      });
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
        width,
      );
    }
    await page.getByRole("button", { name: "Open navigation" }).click();
    await expect(page.getByRole("link", { name: "Agents", exact: true })).toBeVisible();
    await page.goto("/about");
    await expect(page.getByRole("heading", { name: /Measure what matters/ })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
      390,
    );
  }
});
