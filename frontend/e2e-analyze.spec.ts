import { expect, test } from "@playwright/test";

test("property analysis completes from the frontend", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Property Scan" }).click();
  await page.getByRole("button", { name: "Miami" }).click();
  await expect(page.getByText("Current map location:")).toBeVisible();
  await expect(page.getByText("Miami").first()).toBeVisible();
  await page.getByRole("button", { name: "Analyze selected location" }).click();
  await expect(page.getByText("Property scan completed and NVIDIA report generated.")).toBeVisible({ timeout: 120_000 });
  await expect(page.getByRole("heading", { name: "Miami" })).toBeVisible();
});

test("typed coordinates update the map and analysis target", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Property Scan" }).click();
  await page.getByLabel("Latitude").fill("-4.0505");
  await page.getByLabel("Longitude").fill("39.6672");
  await page.getByRole("button", { name: "Use this location" }).click();
  const currentLocationPanel = page.getByText("Current map location:").locator("..");
  await expect(currentLocationPanel).toBeVisible();
  await expect(currentLocationPanel).toContainText(/Mombasa|Wajir Road|Kikowani/, { timeout: 30_000 });
  await page.getByRole("button", { name: "Analyze selected location" }).click();
  await expect(page.getByText("Property scan completed and NVIDIA report generated.")).toBeVisible({ timeout: 120_000 });
  await expect(page.getByRole("heading", { name: /Mombasa|Wajir Road|Kikowani/ })).toBeVisible();
});

test("typed place name replaces stale coordinates from a previous selection", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Property Scan" }).click();
  await page.getByRole("button", { name: "Miami" }).click();
  let currentLocationPanel = page.getByText("Current map location:").locator("..");
  await expect(currentLocationPanel).toContainText("25.7617");

  await page.getByLabel("Street Address / City").fill("Mombasa");
  await page.getByRole("button", { name: "Use this location" }).click();
  currentLocationPanel = page.getByText("Current map location:").locator("..");
  await expect(currentLocationPanel).toContainText(/Mombasa/, { timeout: 30_000 });
  await expect(currentLocationPanel).toContainText("-4.050");
  await expect(currentLocationPanel).not.toContainText("25.7617");
});

test("map basemap loads and map clicks select a custom point", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Property Scan" }).click();
  await expect(page.locator(".leaflet-tile-pane img.leaflet-tile-loaded").first()).toBeVisible({ timeout: 30_000 });

  const mapBox = await page.locator(".leaflet-container").boundingBox();
  expect(mapBox).not.toBeNull();
  await page.mouse.click(mapBox!.x + mapBox!.width * 0.35, mapBox!.y + mapBox!.height * 0.35);

  const currentLocationPanel = page.getByText("Current map location:").locator("..");
  await expect(currentLocationPanel).toContainText("Map point");
});

test("removed navigation controls are absent", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("button", { name: "Support" })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Account" })).toHaveCount(0);
  await expect(page.locator('button[title="Notifications"]')).toHaveCount(0);
  await expect(page.locator('button[title="History"]')).toHaveCount(0);
});

test("portfolio dashboard uses analyzed data instead of static fixtures", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Portfolio View" }).click();

  await expect(page.getByText("Pacific Nexus Tower")).toHaveCount(0);
  await expect(page.getByText("Miami Shoreline Villas")).toHaveCount(0);
  await expect(page.getByText("The Hague Logistics Hub")).toHaveCount(0);
  await expect(page.getByText("Austin Tech Center")).toHaveCount(0);
  await expect(page.getByText("1,248")).toHaveCount(0);
  await expect(page.getByText("$14.2B")).toHaveCount(0);
  await expect(page.getByText("1.2k")).toHaveCount(0);

  await expect(page.getByText("Portfolio Inventory")).toBeVisible();
  await expect(page.getByText("Analyzed Property").first()).toBeVisible({ timeout: 30_000 });
  await expect(page.getByText(/Nairobi|Miami|Mombasa|Kilimani|Kileleshwa|London/).first()).toBeVisible();
});

test("view projection button opens the risk projection chart", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Intelligence Hub" }).click();
  await page.getByRole("button", { name: "View Projection" }).click();

  await expect(page.getByRole("heading", { name: "Risk Trend Projection" })).toBeVisible();
  await expect(page.getByRole("button", { name: "MAX" })).toHaveClass(/bg-primary\/10/);
});

test("risk report final assessment is generated from the current analysis", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Property Scan" }).click();
  await page.getByRole("button", { name: "Miami" }).click();
  await page.getByRole("button", { name: "Analyze selected location" }).click();
  await expect(page.getByText("Property scan completed and NVIDIA report generated.")).toBeVisible({ timeout: 120_000 });

  await page.getByRole("button", { name: "Risk Reports" }).click();
  await expect(page.getByText("Final AI Assessment")).toBeVisible();
  await expect(page.getByText(/Miami is rated .* with a \d+\/100 composite investment risk score/)).toBeVisible();
  await expect(page.getByText("Continue monitoring rainfall, heat stress, and insurance terms.")).toHaveCount(0);
});
