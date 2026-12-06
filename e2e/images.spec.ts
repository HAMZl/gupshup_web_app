import { expect, test, type Page } from "@playwright/test";
import { createUser, signIn, uniqueName } from "./helpers";

/** Draw a real image of the given type and size with canvas, returning its bytes. */
async function makeImage(page: Page, type: string, w: number, h: number, noise = false) {
  const b64 = await page.evaluate(
    async ({ type, w, h, noise }) => {
      const c = document.createElement("canvas");
      c.width = w;
      c.height = h;
      const x = c.getContext("2d")!;
      if (noise) {
        const d = x.createImageData(w, h);
        for (let i = 0; i < d.data.length; i++) d.data[i] = (Math.random() * 256) | 0;
        x.putImageData(d, 0, 0);
      } else {
        const g = x.createLinearGradient(0, 0, w, h);
        g.addColorStop(0, "#0b5d3b");
        g.addColorStop(1, "#d6a64c");
        x.fillStyle = g;
        x.fillRect(0, 0, w, h);
      }
      const blob = await new Promise<Blob>((r) => c.toBlob((b) => r(b!), type, 0.92));
      const buf = new Uint8Array(await blob.arrayBuffer());
      let s = "";
      for (let i = 0; i < buf.length; i += 0x8000) s += String.fromCharCode(...buf.subarray(i, i + 0x8000));
      return btoa(s);
    },
    { type, w, h, noise },
  );
  return Buffer.from(b64, "base64");
}

// A 2-frame animated GIF.
const GIF = Buffer.from(
  "R0lGODlhAgACAPABAP8AAAAAACH/C05FVFNDQVBFMi4wAwEAAAAh+QQEMgAAACwAAAAAAgACAAACAoRRACH5BAQyAAAALAAAAAACAAIAgAD/AAAAAAIChFEAOw==",
  "base64",
);

test.beforeEach(async ({ page }) => {
  const user = await createUser();
  await signIn(page, user.username);
});

async function postImage(page: Page, file: { name: string; mimeType: string; buffer: Buffer }, alt?: string) {
  await page.goto("/");
  await page.locator("input[type=file][name=image]").setInputFiles(file);
  if (alt) await page.getByLabel("Image description (alt text)").fill(alt);
  await page.getByRole("button", { name: "Post", exact: true }).click();
}

async function expectLoaded(page: Page, alt: string) {
  const img = page.getByRole("img", { name: alt });
  await expect(img).toBeVisible();
  await expect.poll(() => img.evaluate((el: HTMLImageElement) => el.complete && el.naturalWidth > 0)).toBe(true);
  return img;
}

for (const [type, ext] of [
  ["image/jpeg", "jpg"],
  ["image/webp", "webp"],
] as const) {
  test(`${ext} uploads display`, async ({ page }) => {
    const alt = `${ext} ${uniqueName()}`;
    await postImage(
      page,
      { name: `photo.${ext}`, mimeType: type, buffer: await makeImage(page, type, 1600, 1200) },
      alt,
    );
    const box = (await (await expectLoaded(page, alt)).boundingBox())!;
    expect(box.width).toBeLessThanOrEqual(560); // fits inside the card
  });
}

test("animated GIF uploads display", async ({ page }) => {
  const alt = `gif ${uniqueName()}`;
  await postImage(page, { name: "anim.gif", mimeType: "image/gif", buffer: GIF }, alt);
  await expectLoaded(page, alt);
});

test("very tall images are capped in height", async ({ page }) => {
  const alt = `tall ${uniqueName()}`;
  await postImage(
    page,
    { name: "tall.jpg", mimeType: "image/jpeg", buffer: await makeImage(page, "image/jpeg", 600, 2400) },
    alt,
  );
  const box = (await (await expectLoaded(page, alt)).boundingBox())!;
  expect(box.height).toBeLessThanOrEqual(520);
});

test("SVG uploads are rejected", async ({ page }) => {
  await page.getByLabel("What's on your mind?").fill("svg attempt");
  await page.locator("input[type=file][name=image]").setInputFiles({
    name: "x.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" onload="alert(1)"/>'),
  });
  await page.getByRole("button", { name: "Post", exact: true }).click();
  await expect(page.getByText("Use a JPEG, PNG, GIF or WebP image")).toBeVisible();
  await expect(page.getByLabel("What's on your mind?")).toHaveValue("svg attempt");
});

test("images over 4 MB are blocked before upload", async ({ page }) => {
  const huge = await makeImage(page, "image/png", 1400, 1400, true);
  expect(huge.length).toBeGreaterThan(4 * 1024 * 1024);
  await page
    .locator("input[type=file][name=image]")
    .setInputFiles({ name: "huge.png", mimeType: "image/png", buffer: huge });
  await expect(page.getByText("Images must be 4 MB or smaller")).toBeVisible();

  // Regression: an oversized profile picture used to crash the settings page.
  await page.goto("/settings");
  await page.getByLabel("Profile picture").setInputFiles({ name: "huge.png", mimeType: "image/png", buffer: huge });
  await expect(page.getByText("Images must be 4 MB or smaller")).toBeVisible();
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile saved.")).toBeVisible();
});

test("upload and remove a profile picture", async ({ page }) => {
  await page.goto("/settings");
  await page.getByLabel("Profile picture").setInputFiles({
    name: "me.jpg",
    mimeType: "image/jpeg",
    buffer: await makeImage(page, "image/jpeg", 800, 800),
  });
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile saved.")).toBeVisible();
  await page.goto("/");
  const profileHref = await page.getByRole("link", { name: "Profile" }).first().getAttribute("href");
  await page.goto(profileHref!);
  await expect(page.locator("main section").first().locator("img")).toHaveCount(1);

  await page.goto("/settings");
  await page.getByLabel("Remove current picture").check();
  await page.getByRole("button", { name: "Save profile" }).click();
  await expect(page.getByText("Profile saved.")).toBeVisible();
  await page.goto(profileHref!);
  await expect(page.locator("main section").first().locator("img")).toHaveCount(0);
});

test("tapping an image opens it full size", async ({ page }) => {
  const alt = `viewer ${uniqueName()}`;
  await postImage(
    page,
    { name: "tall.jpg", mimeType: "image/jpeg", buffer: await makeImage(page, "image/jpeg", 600, 2400) },
    alt,
  );
  // Mouse/touch: tap the image itself.
  await page.getByRole("img", { name: alt }).click();
  await expect(page.getByRole("dialog", { name: "Image viewer" })).toBeVisible();
  await page.keyboard.press("Escape");

  // Keyboard: the expand button.
  const thumb = page.getByRole("button", { name: `View image full size: ${alt}` });
  await thumb.focus();
  await page.keyboard.press("Enter");
  const viewer = page.getByRole("dialog", { name: "Image viewer" });
  await expect(viewer).toBeVisible();
  const full = viewer.getByRole("img", { name: alt });
  const box = (await full.boundingBox())!;
  expect(box.height).toBeGreaterThan(520); // larger than the capped thumbnail
  await expect(viewer.getByText(alt)).toBeVisible(); // alt text caption
  await expect(viewer.getByRole("link", { name: "Open original" })).toHaveAttribute("href", /\/uploads\//);

  await page.keyboard.press("Escape");
  await expect(viewer).toBeHidden();
  await expect(thumb).toBeFocused(); // focus returns to the image
});
