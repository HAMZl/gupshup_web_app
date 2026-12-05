import { expect, test } from "@playwright/test";
import { createUser, signIn } from "./helpers";

test("dark mode toggle persists across reloads", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Switch to dark mode" }).click();
  await page.reload();
  await expect(page.locator("html")).toHaveClass(/dark/);
  await page.getByRole("button", { name: "Switch to light mode" }).click();
  await page.reload();
  await expect(page.locator("html")).not.toHaveClass(/dark/);
});

test("security headers are set", async ({ page }) => {
  const res = await page.goto("/signin");
  const headers = res!.headers();
  expect(headers["content-security-policy"]).toMatch(/script-src 'self' 'nonce-/);
  expect(headers["x-frame-options"]).toBe("DENY");
  expect(headers["x-content-type-options"]).toBe("nosniff");
});

test("feed API requires authentication", async ({ request }) => {
  expect((await request.get("/api/feed")).status()).toBe(401);
});

test("skip link moves focus to the main content", async ({ page }) => {
  await page.goto("/");
  await page.keyboard.press("Tab");
  const skip = page.getByRole("link", { name: "Skip to content" });
  await expect(skip).toBeFocused();
  await skip.press("Enter");
  await expect(page).toHaveURL(/#main$/);
});

test.describe("mobile", () => {
  test.use({ viewport: { width: 390, height: 844 } });

  test("bottom navigation replaces the header links", async ({ page }) => {
    const user = await createUser();
    await signIn(page, user.username);
    const bottom = page.getByRole("navigation", { name: "Main mobile" });
    await expect(bottom).toBeVisible();
    const box = await bottom.boundingBox();
    expect(box!.y).toBeGreaterThan(700); // pinned to the bottom of the screen
    await expect(page.getByRole("navigation", { name: "Main", exact: true }).getByRole("link", { name: "Home" })).toBeHidden();
  });
});
