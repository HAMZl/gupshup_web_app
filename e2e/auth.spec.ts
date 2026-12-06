import { expect, test } from "@playwright/test";
import { createUser, db, emailLink, PASSWORD, SEED_PASSWORD, signIn, uniqueName } from "./helpers";

test("landing page for signed-out visitors", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("gupshup");
  await expect(page.getByRole("link", { name: "Join GupShup" })).toBeVisible();
});

test("protected pages redirect to sign in", async ({ page }) => {
  await page.goto("/settings");
  await expect(page).toHaveURL(/\/signin/);
});

test("register: validation, duplicate username, success", async ({ page }) => {
  // Sign-up is limited to 5 attempts an hour per IP; start this test with a fresh window.
  await db.query(`DELETE FROM "RateLimit" WHERE key LIKE 'register:%'`);
  const username = uniqueName();
  await page.goto("/register");

  await page.getByLabel("Username").fill("x");
  await page.getByLabel("Email").fill("bad");
  await page.getByLabel("Password", { exact: true }).fill("short");
  await page.getByLabel("Repeat password").fill("nope");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("Username must be at least 3 characters")).toBeVisible();
  await expect(page.getByText("Passwords do not match")).toBeVisible();

  await page.getByLabel("Username").fill("ayesha");
  await page.getByLabel("Email").fill(`${username}@example.com`);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Repeat password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByText("That username is taken")).toBeVisible();
  // Non-secret fields survive a failed submit; passwords are cleared.
  await expect(page.getByLabel("Email")).toHaveValue(`${username}@example.com`);
  await expect(page.getByLabel("Password", { exact: true })).toHaveValue("");

  await page.getByLabel("Username").fill(username);
  await page.getByLabel("Password", { exact: true }).fill(PASSWORD);
  await page.getByLabel("Repeat password").fill(PASSWORD);
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page).toHaveURL("/");
  // New accounts must verify before posting.
  await expect(page.getByText("Verify your email to start posting")).toBeVisible();
});

test("sign in rejects a wrong password and keeps the identifier", async ({ page }) => {
  const user = await createUser();
  await page.goto("/signin");
  await page.getByLabel("Email or username").fill(user.username);
  await page.getByLabel("Password").fill("wrong-password");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Incorrect email/username or password")).toBeVisible();
  await expect(page.getByLabel("Email or username")).toHaveValue(user.username);
});

test("change password, then sign in with the new one", async ({ page }) => {
  const user = await createUser();
  await signIn(page, user.username);
  await page.goto("/settings");

  await page.getByLabel("Current password").fill("not-my-password");
  await page.getByLabel("New password", { exact: true }).fill("newpassword1");
  await page.getByLabel("Repeat new password").fill("newpassword1");
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page.getByText("Current password is incorrect")).toBeVisible();

  await page.getByLabel("Current password").fill(PASSWORD);
  await page.getByLabel("New password", { exact: true }).fill("newpassword1");
  await page.getByLabel("Repeat new password").fill("newpassword1");
  await page.getByRole("button", { name: "Update password" }).click();
  await expect(page.getByText("Password updated")).toBeVisible();

  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/signin/);
  await signIn(page, user.username, "newpassword1");
});

test("password reset link works once", async ({ page }) => {
  const user = await createUser();
  await page.goto("/forgot-password");
  await page.getByLabel("Email").fill(user.email);
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("If an account exists")).toBeVisible();

  const link = await emailLink(user.email, "/reset-password");
  await page.goto(link);
  await page.getByLabel("New password", { exact: true }).fill("resetpass123");
  await page.getByLabel("Repeat new password").fill("resetpass123");
  await page.getByRole("button", { name: "Set new password" }).click();
  await expect(page).toHaveURL(/\/signin\?reset=1/);
  await expect(page.getByText("Password updated")).toBeVisible();

  await page.goto(link);
  await page.getByLabel("New password", { exact: true }).fill("another123");
  await page.getByLabel("Repeat new password").fill("another123");
  await page.getByRole("button", { name: "Set new password" }).click();
  await expect(page.getByText("invalid or has expired")).toBeVisible();

  await signIn(page, user.username, "resetpass123");
});

test("email verification", async ({ page }) => {
  const user = await createUser({ verified: false });
  await signIn(page, user.username);
  await page.getByRole("button", { name: "Resend email" }).click();
  await expect(page.getByText("Verification email sent.")).toBeVisible();

  await page.goto(await emailLink(user.email, "/verify-email"));
  await expect(page).toHaveURL(/\/settings\?verified=1/);
  await expect(page.getByText("Your email is verified")).toBeVisible();
  await expect(page.getByText("(verified)")).toBeVisible();
});

test("regular users cannot open the moderation page", async ({ page }) => {
  await signIn(page, "ayesha", SEED_PASSWORD);
  await page.goto("/admin");
  await expect(page).toHaveURL("/");
});
