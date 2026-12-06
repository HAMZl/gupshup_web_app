import { expect, test } from "@playwright/test";
import { createUser, emailLink, insertPost, signIn, uniqueName } from "./helpers";

test.describe("unverified users", () => {
  let postText: string;
  let postId: string;
  let authorName: string;

  test.beforeEach(async ({ page }) => {
    const author = await createUser();
    authorName = author.username;
    postText = `Post to interact with ${uniqueName()}`;
    postId = await insertPost(author.id, postText);
    const user = await createUser({ verified: false });
    await signIn(page, user.username);
  });

  test("see a verify notice instead of the composer", async ({ page }) => {
    await expect(page.getByText("Verify your email to start posting")).toBeVisible();
    await expect(page.getByLabel("What's on your mind?")).toHaveCount(0);
  });

  test("are asked to verify when liking, and nothing is saved", async ({ page }) => {
    await page.goto(`/post/${postId}`);
    const post = page.locator("article", { hasText: postText });
    await post.getByRole("button", { name: /^Like post/ }).click();
    const dialog = page.getByRole("dialog", { name: "Verify your email first" });
    await expect(dialog).toBeVisible();
    await expect(dialog).toContainText("To like posts");
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await page.reload();
    await expect(post.getByRole("button", { name: "Like post, 0 likes" })).toBeVisible();
  });

  test("cannot comment or follow, but can still report", async ({ page }) => {
    await page.goto(`/post/${postId}`);
    await expect(page.getByText("Verify your email to join the conversation")).toBeVisible();
    await expect(page.getByLabel("Write a comment")).toHaveCount(0);

    await page.goto(`/u/${authorName}`);
    await page.getByRole("button", { name: `Follow @${authorName}` }).click();
    await expect(page.getByRole("dialog", { name: "Verify your email first" })).toContainText("To follow people");
    await page.keyboard.press("Escape");

    await page.getByRole("button", { name: `More actions for @${authorName}` }).click();
    await page.getByRole("menuitem", { name: "Report user" }).click();
    await page.getByRole("button", { name: "Submit report" }).click();
    await expect(page.getByText("Our moderators will review this")).toBeVisible();
  });

  test("can post once verified", async ({ page }) => {
    await page.getByRole("button", { name: "Resend email" }).click();
    const me = await page.getByRole("link", { name: "Profile" }).first().getAttribute("href");
    const email = `${me!.split("/").pop()}@example.com`;
    await page.goto(await emailLink(email, "/verify-email"));
    await page.goto("/");
    await expect(page.getByLabel("What's on your mind?")).toBeVisible();
  });
});
