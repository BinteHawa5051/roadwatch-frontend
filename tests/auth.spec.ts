import { expect, test } from "@playwright/test";

const OFFICIAL_EMAIL = process.env.E2E_OFFICIAL_EMAIL || "official@rda.gov.pk";
const OFFICIAL_PASSWORD = process.env.E2E_OFFICIAL_PASSWORD || "Admin@123";
const CITIZEN_EMAIL = process.env.E2E_CITIZEN_EMAIL || "citizen@example.com";
const CITIZEN_PASSWORD = process.env.E2E_CITIZEN_PASSWORD || "User@123";

test.describe("RoadWatch Authentication & Access Control", () => {
  test("signed-out visitor accessing /authority is redirected to /login", async ({
    page,
  }) => {
    await page.goto("/authority", { waitUntil: "networkidle" });

    await expect(page).toHaveURL(/\/login\?next=%2Fauthority/);
    await expect(
      page.getByRole("heading", { name: /Sign In/i }).first(),
    ).toBeVisible();
    await expect(page.locator("#login-email")).toBeVisible();
  });

  test("wrong password shows a clear error message on /login", async ({
    page,
  }) => {
    await page.goto("/login", { waitUntil: "networkidle" });

    await page.locator("#login-email").fill(OFFICIAL_EMAIL);
    await page.locator("#login-password").fill("WrongPassword!999");
    await page.getByRole("button", { name: /^Sign in$/i }).click();

    await expect(page.getByText("Sign in failed")).toBeVisible({
      timeout: 15_000,
    });
    await expect(page).toHaveURL(/\/login/);
  });

  test("official can sign in, reach /authority, and sign out", async ({
    page,
  }) => {
    await page.goto("/login?next=%2Fauthority", { waitUntil: "networkidle" });

    await page.locator("#login-email").fill(OFFICIAL_EMAIL);
    await page.locator("#login-password").fill(OFFICIAL_PASSWORD);
    await page.getByRole("button", { name: /^Sign in$/i }).click();

    await expect(page).toHaveURL(/\/authority/, { timeout: 20_000 });
    await expect(
      page.getByText("Total Tickets", { exact: true }),
    ).toBeVisible({ timeout: 20_000 });

    // Navbar displays OFFICIAL role badge and Sign out button
    const signOutBtn = page
      .locator('header button:has-text("Sign out"):visible, header button[aria-label="Sign out"]:visible')
      .first();
    await expect(signOutBtn).toBeVisible();

    await signOutBtn.click();

    // Signing out on /authority triggers redirect back to /login
    await expect(page).toHaveURL(/\/login/, { timeout: 15_000 });
  });

  test("citizen account cannot open /authority and sees officials-only notice", async ({
    page,
  }) => {
    await page.goto("/login", { waitUntil: "networkidle" });

    await page.locator("#login-email").fill(CITIZEN_EMAIL);
    await page.locator("#login-password").fill(CITIZEN_PASSWORD);
    await page.getByRole("button", { name: /^Sign in$/i }).click();

    // Citizen login defaults to /citizen
    await expect(page).toHaveURL(/\/citizen/, { timeout: 20_000 });

    // Navigating to /authority shows the Municipal Officials Only block
    await page.goto("/authority", { waitUntil: "networkidle" });
    await expect(page.getByText(/Municipal Officials Only/i)).toBeVisible({
      timeout: 15_000,
    });
    await expect(
      page.getByText("Total Tickets", { exact: true }),
    ).toHaveCount(0);

    // Sign out button inside the guard works cleanly
    await page
      .locator("main")
      .getByRole("button", { name: /Sign out/i })
      .click();
    await expect(page).toHaveURL(/\/login/, { timeout: 15_000 });
  });

  test("/citizen stays public without signing in", async ({ page }) => {
    await page.goto("/citizen", { waitUntil: "networkidle" });

    await expect(page).toHaveURL(/\/citizen/);
    await expect(
      page.getByText(/Citizen Reporting & Tracking Portal/i),
    ).toBeVisible({ timeout: 15_000 });
    await expect(
      page.locator('header a:has-text("Sign in"):visible').first(),
    ).toBeVisible();
  });
});
