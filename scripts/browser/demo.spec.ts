import { expect, test, type Page } from "@playwright/test";
import { DEMO_DURATION_MS, DEMO_STORAGE_KEY } from "../../src/lib/demo";

async function startDemo(page: Page, role: "Admin" | "User" = "Admin") {
  await page.getByRole("button", { name: `Demo ${role}`, exact: true }).click();
  const notice = page.getByRole("dialog", { name: "Notice" });
  await expect(notice).toBeVisible();
  await notice.getByRole("button", { name: "Paham", exact: true }).click();
}

test("complete admin, booking, reports, refresh, and end-demo flow without API calls", async ({ page }) => {
  const errors: string[] = [];
  const apiCalls: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("request", (request) => { if (new URL(request.url()).pathname.startsWith("/api/")) apiCalls.push(request.url()); });
  page.on("dialog", (dialog) => dialog.accept());
  await page.goto("/");
  await startDemo(page);
  await expect(page.getByRole("heading", { name: /Admin Dashboard/ })).toBeVisible();
  const original = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), DEMO_STORAGE_KEY);

  await page.getByRole("button", { name: "ADD MALL", exact: true }).click();
  await page.getByLabel("Mall Name").fill("Browser Mall");
  await page.getByLabel("Mall Address").fill("Browser Address");
  await page.getByRole("button", { name: "Add Mall", exact: true }).last().click();
  const added = page.locator("[data-demo-mall]").filter({ has: page.getByRole("heading", { name: "Browser Mall", exact: true }) });
  await added.getByRole("button", { name: "Details>>>" }).click();
  await added.getByRole("button", { name: "Add Floor" }).click();
  await added.getByRole("button", { name: "Edit Slots" }).click();
  await page.getByTitle("Add new slot").click();
  await page.getByRole("button", { name: "01", exact: true }).click();
  await page.getByRole("button", { name: "Occupied", exact: true }).click();
  await expect(page.getByRole("button", { name: "01", exact: true })).toHaveClass(/bg-red/);

  await page.getByRole("button", { name: "Coba sebagai Pengguna" }).click();
  const central = page.locator("[data-demo-mall]").filter({ has: page.getByRole("heading", { name: "SmartPark Central", exact: true }) });
  await central.getByRole("button", { name: "Details>>>" }).click();
  await central.getByRole("button", { name: "View Slots" }).first().click();
  await page.getByRole("button", { name: "03", exact: true }).click();
  await page.getByRole("button", { name: "Book Slot", exact: true }).click();
  await expect(page.getByRole("button", { name: "03", exact: true })).toHaveClass(/bg-blue/);
  await page.reload();
  await expect(page.getByRole("heading", { name: "Available Parking" })).toBeVisible();
  const refreshed = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), DEMO_STORAGE_KEY);
  expect(refreshed.id).toBe(original.id);
  expect(refreshed.expiresAt).toBe(original.expiresAt);
  expect(JSON.stringify(refreshed)).toContain("demo-visitor");

  await page.getByRole("button", { name: "Coba sebagai Admin" }).click();
  await page.getByRole("link", { name: "Laporan", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Demo Analytics" })).toBeVisible();
  await expect(page.getByText("Total Slots: 37", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Coba sebagai Pengguna" }).click();
  await expect(page.getByText(/Ganti ke tampilan Admin melalui banner/)).toBeVisible();
  await page.getByRole("button", { name: "Akhiri Demo" }).click();
  await expect(page.getByRole("button", { name: "Demo Admin", exact: true })).toBeVisible();
  expect(await page.evaluate((key) => localStorage.getItem(key), DEMO_STORAGE_KEY)).toBeNull();
  expect(apiCalls).toEqual([]);
  expect(errors).toEqual([]);
});

test("20-minute expiry returns to the landing page and a new demo has clean data", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  await startDemo(page);
  await expect(page.getByRole("heading", { name: /Admin Dashboard/ })).toBeVisible();
  const oldId = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!).id, DEMO_STORAGE_KEY);
  await page.clock.fastForward(DEMO_DURATION_MS + 1000);
  await expect(page.getByRole("status")).toContainText("habis");
  await expect(page.getByRole("button", { name: "Demo Admin", exact: true })).toBeVisible();
  expect(await page.evaluate((key) => localStorage.getItem(key), DEMO_STORAGE_KEY)).toBeNull();
  await startDemo(page);
  const restarted = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), DEMO_STORAGE_KEY);
  expect(restarted.id).not.toBe(oldId);
  expect(restarted.malls).toHaveLength(2);
});

test("same-browser tabs share role and expiry, but independent visitors do not", async ({ page, context, browser }) => {
  await page.goto("/");
  await startDemo(page);
  const second = await context.newPage();
  await second.goto("/");
  await expect(second.getByRole("heading", { name: /Admin Dashboard/ })).toBeVisible();
  await page.getByRole("button", { name: "Coba sebagai Pengguna" }).click();
  await expect(second.getByRole("heading", { name: "Available Parking" })).toBeVisible();
  const separate = await browser.newContext();
  const independent = await separate.newPage();
  await independent.goto("/");
  await expect(independent.getByRole("button", { name: "Demo Admin", exact: true })).toBeVisible();
  page.on("dialog", (dialog) => dialog.accept());
  await page.getByRole("button", { name: "Akhiri Demo" }).click();
  await expect(second.getByRole("button", { name: "Demo Admin", exact: true })).toBeVisible();
  await separate.close();
});

test("blocked storage shows a warning but still permits a memory-only demo", async ({ page }) => {
  await page.addInitScript((key) => {
    const original = Storage.prototype.getItem;
    Storage.prototype.getItem = function (name) {
      if (name === key) throw new Error("Storage blocked for this test");
      return original.call(this, name);
    };
  }, DEMO_STORAGE_KEY);
  await page.goto("/");
  await expect(page.getByRole("alert").filter({ hasText: "Penyimpanan browser tidak tersedia" })).toBeVisible();
  await startDemo(page);
  await expect(page.getByRole("heading", { name: /Admin Dashboard/ })).toBeVisible();
});

test("old login and register bookmarks redirect to the account-free demo", async ({ page }) => {
  for (const path of ["/login", "/register"]) {
    await page.goto(path);
    await expect(page).toHaveURL("http://127.0.0.1:3178/");
    await expect(page.getByRole("button", { name: "Demo Admin", exact: true })).toBeVisible();
  }
});

test("role choice shows Notice first and the timer starts only after Paham", async ({ page }) => {
  await page.clock.install();
  await page.goto("/");
  await expect(page.getByText("Demo interaktif · Tanpa akun", { exact: true })).toHaveCount(0);
  await expect(page.getByText("Tanpa akun atau database. Data contoh siap dipakai di browser kamu.", { exact: true })).toHaveCount(0);
  await page.getByRole("button", { name: "Demo User", exact: true }).click();
  const notice = page.getByRole("dialog", { name: "Notice" });
  await expect(notice).toBeVisible();
  await expect(notice).toContainText("20 menit");
  await expect(notice.getByRole("button", { name: "Paham", exact: true })).toBeFocused();
  expect(await page.evaluate((key) => localStorage.getItem(key), DEMO_STORAGE_KEY)).toBeNull();
  await page.clock.fastForward(60_000);
  expect(await page.evaluate((key) => localStorage.getItem(key), DEMO_STORAGE_KEY)).toBeNull();
  await notice.getByRole("button", { name: "Paham", exact: true }).click();
  await expect(page.getByRole("heading", { name: "Available Parking" })).toBeVisible();
  const session = await page.evaluate((key) => JSON.parse(localStorage.getItem(key)!), DEMO_STORAGE_KEY);
  const now = await page.evaluate(() => Date.now());
  expect(session.role).toBe("user");
  expect(session.expiresAt).toBe(session.startedAt + DEMO_DURATION_MS);
  expect(now - session.startedAt).toBeLessThan(2000);
});

test("Notice can be cancelled with Escape or close without starting a demo", async ({ page }) => {
  await page.goto("/");
  const adminButton = page.getByRole("button", { name: "Demo Admin", exact: true });
  await adminButton.click();
  await expect(page.getByRole("dialog", { name: "Notice" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(page.getByRole("dialog", { name: "Notice" })).toHaveCount(0);
  await expect(adminButton).toBeFocused();
  expect(await page.evaluate((key) => localStorage.getItem(key), DEMO_STORAGE_KEY)).toBeNull();
  await page.getByRole("button", { name: "Demo User", exact: true }).click();
  await page.getByRole("button", { name: "Batal memulai demo", exact: true }).click();
  expect(await page.evaluate((key) => localStorage.getItem(key), DEMO_STORAGE_KEY)).toBeNull();
  await startDemo(page, "Admin");
  await expect(page.getByRole("heading", { name: /Admin Dashboard/ })).toBeVisible();
});

test("Notice fits a mobile viewport and role selection also works from reports", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 667 });
  await page.goto("/reports");
  await page.getByRole("button", { name: "Demo User", exact: true }).click();
  const notice = page.getByRole("dialog", { name: "Notice" });
  await expect(notice).toBeVisible();
  const box = await notice.boundingBox();
  expect(box).not.toBeNull();
  expect(box!.x).toBeGreaterThanOrEqual(0);
  expect(box!.x + box!.width).toBeLessThanOrEqual(375);
  await notice.getByRole("button", { name: "Paham", exact: true }).click();
  await expect(page).toHaveURL("http://127.0.0.1:3178/");
  await expect(page.getByRole("heading", { name: "Available Parking" })).toBeVisible();
});
