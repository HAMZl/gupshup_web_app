import { expect, test } from "@playwright/test";
import { createPost, createUser, PASSWORD, SEED_PASSWORD, signIn, uniqueName } from "./helpers";

test("report a post and an admin removes it", async ({ browser }) => {
  const author = await createUser();
  const reporter = await createUser();
  const text = `Reportable ${uniqueName()}`;

  const authorPage = await (await browser.newContext()).newPage();
  await signIn(authorPage, author.username);
  await createPost(authorPage, text);

  const reporterPage = await (await browser.newContext()).newPage();
  await signIn(reporterPage, reporter.username);
  await reporterPage.locator("article", { hasText: text }).getByRole("button", { name: /More actions/ }).click();
  await reporterPage.getByRole("menuitem", { name: "Report" }).click();
  await reporterPage.getByLabel("Spam").check();
  await reporterPage.getByRole("button", { name: "Submit report" }).click();
  await expect(reporterPage.getByText("Our moderators will review this")).toBeVisible();

  const adminPage = await (await browser.newContext()).newPage();
  await signIn(adminPage, "admin", SEED_PASSWORD);
  await adminPage.goto("/admin");
  const report = adminPage.locator("article", { hasText: text });
  await expect(report.getByText("Reason: Spam")).toBeVisible();
  await report.getByRole("button", { name: "Remove post" }).click();
  await expect(report).toHaveCount(0);

  await authorPage.goto("/");
  await expect(authorPage.getByText(text)).toHaveCount(0);
});

test("banned users are signed out and cannot sign back in", async ({ browser }) => {
  const target = await createUser();
  const reporter = await createUser();

  const targetPage = await (await browser.newContext()).newPage();
  await signIn(targetPage, target.username);

  const reporterPage = await (await browser.newContext()).newPage();
  await signIn(reporterPage, reporter.username);
  await reporterPage.goto(`/u/${target.username}`);
  await reporterPage.getByRole("button", { name: `More actions for @${target.username}` }).click();
  await reporterPage.getByRole("menuitem", { name: "Report user" }).click();
  await reporterPage.getByLabel("Hate or harassment").check();
  await reporterPage.getByRole("button", { name: "Submit report" }).click();
  await expect(reporterPage.getByText("Our moderators will review this")).toBeVisible();

  const adminPage = await (await browser.newContext()).newPage();
  await signIn(adminPage, "admin", SEED_PASSWORD);
  await adminPage.goto("/admin");
  const report = adminPage.locator("article", { hasText: `by @${target.username}` });
  await report.getByRole("button", { name: "Ban user" }).click();
  await expect(report).toHaveCount(0);
  await expect(adminPage.getByRole("listitem").filter({ hasText: `@${target.username}` })).toBeVisible();

  await targetPage.goto("/settings");
  await expect(targetPage).toHaveURL(/\/signin/);
  await targetPage.getByLabel("Email or username").fill(target.username);
  await targetPage.getByLabel("Password").fill(PASSWORD);
  await targetPage.getByRole("button", { name: "Sign in" }).click();
  await expect(targetPage.getByText("This account has been suspended")).toBeVisible();
});
