import { expect, test, type Browser } from "@playwright/test";
import { createPost, createUser, PASSWORD, signIn, uniqueName } from "./helpers";

async function as(browser: Browser, username: string) {
  const page = await (await browser.newContext()).newPage();
  await signIn(page, username);
  return page;
}

async function reportUser(browser: Browser, target: string, reason = "Hate or harassment") {
  const reporter = await createUser();
  const page = await as(browser, reporter.username);
  await page.goto(`/u/${target}`);
  await page.getByRole("button", { name: `More actions for @${target}` }).click();
  await page.getByRole("menuitem", { name: "Report user" }).click();
  await page.getByLabel(reason).check();
  await page.getByRole("button", { name: "Submit report" }).click();
  await expect(page.getByText("Our moderators will review this")).toBeVisible();
}

test("a moderator removes a reported post", async ({ browser }) => {
  const author = await createUser();
  const reporter = await createUser();
  const mod = await createUser({ role: "MODERATOR" });
  const text = `Reportable ${uniqueName()}`;

  const authorPage = await as(browser, author.username);
  await createPost(authorPage, text);

  const reporterPage = await as(browser, reporter.username);
  await reporterPage.locator("article", { hasText: text }).getByRole("button", { name: /More actions/ }).click();
  await reporterPage.getByRole("menuitem", { name: "Report" }).click();
  await reporterPage.getByLabel("Spam").check();
  await reporterPage.getByRole("button", { name: "Submit report" }).click();
  await expect(reporterPage.getByText("Our moderators will review this")).toBeVisible();

  const modPage = await as(browser, mod.username);
  // Staff see an open-reports badge on the Moderation link.
  await expect(modPage.getByRole("link", { name: /Moderation, \d+ open reports?/ }).first()).toBeVisible();
  await modPage.goto("/admin");
  const report = modPage.locator("article", { hasText: text });
  await expect(report.getByText("Reason: Spam")).toBeVisible();
  await report.getByRole("button", { name: "Remove post" }).click();
  await expect(report).toHaveCount(0);

  await authorPage.goto("/");
  await expect(authorPage.getByText(text)).toHaveCount(0);
});

test("banning requires a reason, which the banned user sees", async ({ browser }) => {
  const target = await createUser();
  const mod = await createUser({ role: "MODERATOR" });
  const targetPage = await as(browser, target.username);
  await reportUser(browser, target.username);

  const modPage = await as(browser, mod.username);
  await modPage.goto("/admin");
  const report = modPage.locator("article", { hasText: `by @${target.username}` });
  await report.getByRole("button", { name: "Ban user" }).click();
  const dialog = modPage.getByRole("dialog", { name: `Ban @${target.username}?` });
  await expect(dialog.getByLabel("Reason (shown to the user)")).toHaveValue("Hate or harassment");
  await dialog.getByLabel("Reason (shown to the user)").fill("Repeated harassment of other members");
  await dialog.getByRole("button", { name: "Ban user" }).click();
  await expect(report).toHaveCount(0);
  const banned = modPage.getByRole("listitem").filter({ hasText: `@${target.username}` });
  await expect(banned).toContainText("Reason: Repeated harassment of other members");
  await expect(banned).toContainText(`by @${mod.username}`);

  await targetPage.goto("/settings");
  await expect(targetPage).toHaveURL(/\/signin/);
  await targetPage.getByLabel("Email or username").fill(target.username);
  await targetPage.getByLabel("Password").fill(PASSWORD);
  await targetPage.getByRole("button", { name: "Sign in" }).click();
  await expect(targetPage.getByText("Reason: Repeated harassment of other members")).toBeVisible();

  // Unban restores access.
  await banned.getByRole("button", { name: `Unban @${target.username}` }).click();
  await expect(banned).toHaveCount(0);
  await signIn(targetPage, target.username);
});

test("moderators can ban from a profile, but not other staff", async ({ browser }) => {
  const member = await createUser();
  const otherMod = await createUser({ role: "MODERATOR" });
  const mod = await createUser({ role: "MODERATOR" });
  const page = await as(browser, mod.username);

  await page.goto(`/u/${otherMod.username}`);
  await expect(page.getByText("Moderator", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: `More actions for @${otherMod.username}` }).click();
  await expect(page.getByRole("menuitem", { name: "Ban user" })).toHaveCount(0);
  await page.keyboard.press("Escape");

  await page.goto(`/u/${member.username}`);
  await page.getByRole("button", { name: `More actions for @${member.username}` }).click();
  await page.getByRole("menuitem", { name: "Ban user" }).click();
  const dialog = page.getByRole("dialog", { name: `Ban @${member.username}?` });
  await dialog.getByLabel("Reason (shown to the user)").fill("Spam account");
  await dialog.getByRole("button", { name: "Ban user" }).click();
  await expect(page.getByRole("heading", { name: "Not found" })).toBeVisible();
});

test("only admins manage the team", async ({ browser }) => {
  const admin = await createUser({ role: "ADMIN" });
  const recruit = await createUser();
  const mod = await createUser({ role: "MODERATOR" });

  const modPage = await as(browser, mod.username);
  await modPage.goto("/admin");
  await expect(modPage.getByRole("heading", { name: /Moderation team/ })).toBeVisible();
  await expect(modPage.getByRole("form", { name: "Change a member's role" })).toHaveCount(0);

  const recruitPage = await as(browser, recruit.username);
  await recruitPage.goto("/admin");
  await expect(recruitPage).toHaveURL("/"); // members can't open it

  const adminPage = await as(browser, admin.username);
  await adminPage.goto("/admin");
  await adminPage.getByLabel("Username", { exact: true }).fill(`@${recruit.username}`);
  await adminPage.getByLabel("Role", { exact: true }).selectOption("MODERATOR");
  await adminPage.getByRole("button", { name: "Update role" }).click();
  await expect(adminPage.getByText(`@${recruit.username} is now a moderator.`)).toBeVisible();

  await recruitPage.goto("/admin");
  await expect(recruitPage.getByRole("heading", { name: "Moderation", exact: true })).toBeVisible();

  // Admins can't change their own role, and unknown usernames are reported.
  await adminPage.getByLabel("Username", { exact: true }).fill(admin.username);
  await adminPage.getByRole("button", { name: "Update role" }).click();
  await expect(adminPage.getByText("You can't change your own role")).toBeVisible();
  await adminPage.getByLabel("Username", { exact: true }).fill("nobody_here_123");
  await adminPage.getByRole("button", { name: "Update role" }).click();
  await expect(adminPage.getByText("No user called @nobody_here_123")).toBeVisible();

  // Remove the role again.
  await adminPage.reload();
  await adminPage.getByRole("button", { name: `Remove @${recruit.username}'s role` }).click();
  await expect(adminPage.getByRole("button", { name: `Remove @${recruit.username}'s role` })).toHaveCount(0);
  await recruitPage.goto("/admin");
  await expect(recruitPage).toHaveURL("/");
});
