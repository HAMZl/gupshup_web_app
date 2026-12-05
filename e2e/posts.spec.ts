import { expect, test } from "@playwright/test";
import { createPost, createUser, insertPost, signIn, uniqueName } from "./helpers";

// A real 1x1 PNG.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

test.beforeEach(async ({ page }) => {
  const user = await createUser();
  await signIn(page, user.username);
});

/** A post by someone else, opened on its own page. */
async function openOthersPost(page: import("@playwright/test").Page) {
  const other = await createUser();
  const text = `Someone else's post ${uniqueName()}`;
  const id = await insertPost(other.id, text);
  await page.goto(`/post/${id}`);
  return page.locator("article", { hasText: text });
}

test("composer counts characters and disables Post when empty or too long", async ({ page }) => {
  const post = page.getByRole("button", { name: "Post", exact: true });
  const box = page.getByLabel("What's on your mind?");
  await expect(post).toBeDisabled();
  await box.fill("a".repeat(505));
  await expect(page.getByText("5 characters over the limit")).toBeVisible();
  await expect(post).toBeDisabled();
  await box.fill("hello");
  await expect(page.getByText("495 characters left")).toBeVisible();
  await expect(post).toBeEnabled();
});

test("create a post and the composer clears", async ({ page }) => {
  const text = `Hello from ${uniqueName()} 👋`;
  await createPost(page, text);
  await expect(page.getByLabel("What's on your mind?")).toHaveValue("");
});

test("image post with alt text is uploaded and served", async ({ page }) => {
  const alt = `Pixel ${uniqueName()}`;
  await page.locator("input[type=file][name=image]").setInputFiles({ name: "meme.png", mimeType: "image/png", buffer: PNG });
  await page.getByLabel("Image description (alt text)").fill(alt);
  await page.getByRole("button", { name: "Post", exact: true }).click();

  const img = page.getByRole("img", { name: alt });
  await expect(img).toBeVisible();
  const res = await page.request.get((await img.getAttribute("src"))!);
  expect(res.status()).toBe(200);
  expect(res.headers()["content-type"]).toBe("image/png");
});

test("non-images are rejected even with an image extension", async ({ page }) => {
  await page.locator("input[type=file][name=image]").setInputFiles({
    name: "evil.png",
    mimeType: "image/png",
    buffer: Buffer.from("<script>alert(1)</script>"),
  });
  await page.getByRole("button", { name: "Post", exact: true }).click();
  await expect(page.getByText("Use a JPEG, PNG, GIF or WebP image")).toBeVisible();
});

test("upload route blocks path traversal", async ({ page }) => {
  const res = await page.request.get("/uploads/..%2f..%2fpackage.json");
  expect(res.status()).toBe(404);
});

test("likes update instantly and persist", async ({ page }) => {
  const post = await openOthersPost(page);
  // The heart updates optimistically; wait for the server action to finish before reloading.
  const saved = page.waitForResponse((r) => r.request().method() === "POST" && r.ok());
  await post.getByRole("button", { name: "Like post, 0 likes" }).click();
  await expect(post.getByRole("button", { name: "Unlike post, 1 like" })).toBeVisible();
  await saved;
  await page.reload();
  await expect(post.getByRole("button", { name: "Unlike post, 1 like" })).toBeVisible();
  await post.getByRole("button", { name: /^Unlike post/ }).click();
  await expect(post.getByRole("button", { name: "Like post, 0 likes" })).toBeVisible();
});

test("comment on a post and like the comment", async ({ page }) => {
  const text = `Comment ${uniqueName()}`;
  await openOthersPost(page);
  await page.getByLabel("Write a comment").fill(text);
  await page.getByRole("button", { name: "Reply" }).click();

  const comment = page.getByRole("listitem").filter({ hasText: text });
  await expect(comment).toBeVisible();
  await comment.getByRole("button", { name: /^Like comment/ }).click();
  await expect(comment.getByRole("button", { name: /^Unlike comment, 1 like/ })).toBeVisible();
});

test("edit and delete your own post", async ({ page }) => {
  const id = uniqueName();
  const post = await createPost(page, `Original ${id}`);

  await post.getByRole("button", { name: /More actions/ }).click();
  await page.getByRole("menuitem", { name: "Edit" }).click();
  await post.getByRole("textbox").fill(`Original ${id} (edited)`);
  await post.getByRole("button", { name: "Save" }).click();
  await expect(post.getByText("· edited")).toBeVisible();
  await page.reload();
  await expect(page.getByText(`Original ${id} (edited)`)).toBeVisible();

  const edited = page.locator("article", { hasText: id });
  await edited.getByRole("button", { name: /More actions/ }).click();
  await page.getByRole("menuitem", { name: "Delete" }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Delete" }).click();
  await expect(edited).toHaveCount(0);
  await page.reload();
  await expect(page.getByText(id)).toHaveCount(0);
});

test("other people's posts can be reported but not edited", async ({ page }) => {
  const post = await openOthersPost(page);
  await post.getByRole("button", { name: /More actions/ }).click();
  await expect(page.getByRole("menuitem", { name: "Report" })).toBeVisible();
  await expect(page.getByRole("menuitem", { name: "Edit" })).toHaveCount(0);
});
