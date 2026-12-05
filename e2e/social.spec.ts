import { expect, test } from "@playwright/test";
import { createPost, createUser, signIn, uniqueName } from "./helpers";

test("follow a user and see their posts in the Following tab", async ({ page }) => {
  const user = await createUser();
  await signIn(page, user.username);
  await page.goto("/u/mei");
  await page.getByRole("button", { name: "Follow @mei" }).click();
  await expect(page.getByRole("button", { name: "Unfollow @mei" })).toBeVisible();

  await page.goto("/?tab=following");
  await expect(page.getByText("Made dumplings with my grandma")).toBeVisible();
  await expect(page.getByText("Hot take")).toHaveCount(0);
});

test("edit profile", async ({ page }) => {
  const user = await createUser();
  await signIn(page, user.username);
  await page.goto("/settings");
  await page.getByLabel("Display name").fill("E2E Tester");
  await page.getByLabel("Bio").fill("I test things");
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile saved.")).toBeVisible();

  await page.goto(`/u/${user.username}`);
  await expect(page.getByRole("heading", { name: "E2E Tester" })).toBeVisible();
  await expect(page.getByText("I test things")).toBeVisible();
});

test("likes, comments and follows create notifications", async ({ browser }) => {
  const author = await createUser();
  const fan = await createUser({ displayName: "Big Fan" });
  const text = `Notify me ${uniqueName()}`;

  const authorPage = await (await browser.newContext()).newPage();
  await signIn(authorPage, author.username);
  await createPost(authorPage, text);

  const fanPage = await (await browser.newContext()).newPage();
  await signIn(fanPage, fan.username);
  const post = fanPage.locator("article", { hasText: text });
  await post.getByRole("button", { name: /^Like post/ }).click();
  await expect(post.getByRole("button", { name: /^Unlike post/ })).toBeVisible();
  await post.getByRole("link", { name: /comment/ }).click();
  await fanPage.getByLabel("Write a comment").fill("Love this");
  await fanPage.getByRole("button", { name: "Reply" }).click();
  await expect(fanPage.getByText("Love this")).toBeVisible();
  await fanPage.goto(`/u/${author.username}`);
  await fanPage.getByRole("button", { name: `Follow @${author.username}` }).click();
  await expect(fanPage.getByRole("button", { name: `Unfollow @${author.username}` })).toBeVisible();

  await authorPage.goto("/");
  await expect(authorPage.getByRole("link", { name: "Notifications, 3 unread" }).first()).toBeVisible();
  const markedRead = authorPage.waitForResponse((r) => r.request().method() === "POST" && r.ok());
  await authorPage.goto("/notifications");
  await expect(authorPage.getByText("liked your post")).toBeVisible();
  await expect(authorPage.getByText("commented on your post")).toBeVisible();
  await expect(authorPage.getByText("started following you")).toBeVisible();
  // Visiting the page marks everything read.
  await markedRead;
  await authorPage.reload();
  await expect(authorPage.getByRole("link", { name: "Notifications", exact: true }).first()).toBeVisible();
});
