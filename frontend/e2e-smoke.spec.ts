import { expect, test } from "@playwright/test";

test("Stitch-inspired dashboard sections and controls are interactive", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByText("ClimateRisk AI").first()).toBeVisible();

  await page.getByRole("button", { name: "Intelligence Hub" }).click();
  await expect(page.getByText("AI-powered climate risk intelligence")).toBeVisible();
  await page.getByRole("button", { name: "MAX" }).click();
  await expect(page.getByRole("button", { name: "MAX" })).toHaveClass(/text-primary/);

  await page.getByRole("button", { name: "Portfolio View" }).click();
  await expect(page.getByText("Portfolio Inventory")).toBeVisible();
  await page.getByRole("button", { name: "All Assets" }).click();
  await expect(page.getByRole("button", { name: "High Risk" })).toBeVisible();
  await page.getByTitle("Risk 82").click();
  await expect(page.getByText("Selected risk 82")).toBeVisible();
  await page.getByTitle("Open actions for Miami Shoreline Villas").click();
  await expect(page.getByText("Miami Shoreline Villas action menu opened.")).toBeVisible();
  await page.getByRole("button", { name: "Dismiss" }).click();

  await page.getByRole("button", { name: "Property Scan" }).click();
  await expect(page.getByText("Analyze site-specific vulnerability")).toBeVisible();
  await page.locator("button[title='Toggle layers']").click();
  await page.locator("button[title='Zoom in']").click();
  await page.locator("button[title='Zoom out']").click();

  await page.getByRole("button", { name: "Risk Reports" }).click();
  await expect(page.getByText("Executive Summary")).toBeVisible();
  await page.getByRole("button", { name: "Download PDF" }).click();
  await expect(page.getByText("Run an analysis before exporting a PDF.")).toBeVisible();
  await page.getByRole("button", { name: "Dismiss" }).click();

  await page.getByRole("button", { name: "Settings" }).click();
  await expect(page.getByText("WeatherAI integration")).toBeVisible();
  await page.getByRole("button", { name: "Enabled" }).first().click();
  await expect(page.getByRole("button", { name: "Disabled" }).first()).toBeVisible();
  await page.getByRole("button", { name: "Save Settings" }).click();
  await expect(page.getByText("Settings saved for this browser session.")).toBeVisible();

  await page.getByTitle("Notifications").click();
  await expect(page.getByText("notifications panel opened.")).toBeVisible();
});
