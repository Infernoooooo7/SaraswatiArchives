import { expect, test, type Page } from "@playwright/test";

const run = Date.now().toString(36);

/** A 1x1 PNG, enough to exercise the upload pipeline. */
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

const STORY_TEXT =
  "Every year after the first rains my grandmother sang this song while the paddy was being transplanted. " +
  "The women answered each line together and the rhythm kept the work going until the light faded over the fields.";

async function signUp(page: Page, name: string, email: string) {
  await page.goto("/sign-up");
  await page.getByLabel("Your name").fill(name);
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("correct-horse-battery");
  await page.getByRole("button", { name: "Create account" }).click();
  await expect(page.getByRole("button", { name: "Your account" })).toBeVisible();
}

async function signIn(page: Page, email: string) {
  await page.goto("/sign-in");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("correct-horse-battery");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByRole("button", { name: "Your account" })).toBeVisible();
}

async function chooseOption(page: Page, label: string, option: string) {
  await page.getByLabel(label).click();
  const item = page.getByRole("option", { name: option, exact: true });
  await item.scrollIntoViewIfNeeded();
  await item.click();
  await expect(page.getByLabel(label)).toContainText(option);
}

test("a visitor can browse, search and read a story", async ({ page }) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toContainText("The stories India keeps");

  await page.getByRole("link", { name: "Explore the archive" }).click();
  await expect(page).toHaveURL(/\/explore/);
  await page.getByLabel("Search the archive").fill("bihu");
  await expect(page).toHaveURL(/q=bihu/);
  const result = page.getByRole("link", { name: "Bihu: the songs of Bohag" });
  await expect(result).toBeVisible();
  await result.click();

  await expect(page.getByRole("heading", { level: 1, name: "Bihu: the songs of Bohag" })).toBeVisible();
  await expect(page.getByText("Rongali Bihu, the spring Bihu")).toBeVisible();
});

test("search works in Devanagari and filters by tradition", async ({ page }) => {
  await page.goto("/explore?q=" + encodeURIComponent("मगरमच्छ"));
  await expect(page.getByRole("link", { name: "बंदर और मगरमच्छ" })).toBeVisible();

  await page.goto("/explore?category=craft");
  await expect(page.getByText(/^3 stories/)).toBeVisible();
});

test("a story can be read in another language", async ({ page }) => {
  await page.goto("/stories/the-cow-who-kept-her-word-punyakoti");
  await page.getByRole("button", { name: "Read this story in another language" }).click();
  await page.getByRole("menuitem", { name: /हिन्दी/ }).click();
  await expect(page).toHaveURL(/lang=hi/);
  await expect(page.getByText("[हिन्दी]").first()).toBeVisible();
  await expect(page.getByText("Machine translation from English.")).toBeVisible();

  // The second request is served from the saved translation.
  await page.reload();
  await expect(page.getByText("[हिन्दी]").first()).toBeVisible();

  await page.getByRole("button", { name: "Show original" }).click();
  await expect(page.getByText("In Karnataka, many children learn one song")).toBeVisible();
});

test.describe.serial("a contributor's journey", () => {
  const email = `teller-${run}@example.test`;
  const title = `The transplanting song ${run}`;
  let storyUrl = "";

  test("signs up, writes and publishes a story with a cover photo", async ({ page }) => {
    await signUp(page, "Meera Test", email);

    await page.goto("/contribute");
    await page.waitForLoadState("networkidle");
    await page.getByPlaceholder("Title of the story").fill(title);
    const editor = page.locator(".tiptap");
    await editor.click();
    await editor.pressSequentially(STORY_TEXT, { delay: 0 });

    await chooseOption(page, "Tradition", "Songs");
    await chooseOption(page, "State or territory", "Kerala");
    await page.getByLabel("Village, town or city").fill("Palakkad");

    await page.locator("#cover-picker").setInputFiles({ name: "cover.png", mimeType: "image/png", buffer: PNG });
    await expect(page.getByAltText("Cover")).toBeVisible();

    await page.getByRole("button", { name: "Share story" }).click();
    await page.waitForURL(/\/stories\/the-transplanting-song/);
    storyUrl = new URL(page.url()).pathname;

    await expect(page.getByRole("heading", { level: 1, name: title })).toBeVisible();
    await expect(page.locator(".prose-story").getByText("my grandmother sang this song")).toBeVisible();
    // Mock AI filled the summary and tags because the writer left them empty.
    await expect(page.getByRole("link", { name: "oral history" })).toBeVisible();
  });

  test("appreciates, saves and comments on the story", async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("correct-horse-battery");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("button", { name: "Your account" })).toBeVisible();

    await page.goto(storyUrl);
    const like = page.getByRole("button", { name: /Appreciate this story/ });
    await like.click();
    await expect(page.getByRole("button", { name: /Remove appreciation/ })).toContainText("1");

    await page.getByRole("button", { name: "Save", exact: true }).click();
    await expect(page.getByRole("button", { name: "Saved" })).toBeVisible();

    await page.getByLabel("Add to the conversation").fill("My grandmother sang a version of this too.");
    await page.getByRole("button", { name: "Post comment" }).click();
    await expect(page.getByText("My grandmother sang a version of this too.")).toBeVisible();

    await page.goto("/me/saved");
    await expect(page.getByRole("link", { name: title })).toBeVisible();
  });

  test("edits the story", async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("correct-horse-battery");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("button", { name: "Your account" })).toBeVisible();

    await page.goto(`${storyUrl}/edit`);
    // Wait for hydration so typing isn't overwritten by React taking over the form.
    await page.waitForLoadState("networkidle");
    await page.getByLabel("Short summary").fill("A paddy transplanting song from Palakkad.");
    await expect(page.getByLabel("Short summary")).toHaveValue("A paddy transplanting song from Palakkad.");
    await page.getByRole("button", { name: "Update story" }).click();
    await page.waitForURL(new RegExp(`${storyUrl}$`));
    await expect(page.getByRole("paragraph").filter({ hasText: "A paddy transplanting song from Palakkad." })).toBeVisible();
  });

  test("claims admin and publishes a story from the moderation queue", async ({ page }) => {
    await page.goto("/sign-in");
    await page.getByLabel("Email").fill(email);
    await page.getByLabel("Password").fill("correct-horse-battery");
    await page.getByRole("button", { name: "Sign in" }).click();
    await expect(page.getByRole("button", { name: "Your account" })).toBeVisible();

    await page.goto("/admin/claim?token=local-dev-claim-token");
    await page.getByRole("button", { name: /Make Meera Test the admin/ }).click();
    await page.waitForURL(/\/moderation/);
    await expect(page.getByRole("heading", { level: 1, name: "Moderation" })).toBeVisible();
  });

  test("a flagged story waits for review, then a moderator publishes it", async ({ browser, page }) => {
    // A second contributor submits something the AI check flags.
    const writer = await browser.newPage();
    await signUp(writer, "Second Teller", `second-${run}@example.test`);
    await writer.goto("/contribute");
    await writer.waitForLoadState("networkidle");
    const flaggedTitle = `Buy now festival offer ${run}`;
    await writer.getByPlaceholder("Title of the story").fill(flaggedTitle);
    await writer.locator(".tiptap").click();
    await writer.locator(".tiptap").pressSequentially(`${STORY_TEXT} Buy now at the casino.`, { delay: 0 });
    await writer.getByRole("button", { name: "Share story" }).click();
    await writer.waitForURL(/\/stories\//);
    await expect(writer.getByText("waiting for a moderator")).toBeVisible();
    await writer.close();

    const mod = await browser.newPage();
    await mod.goto("/sign-in");
    await mod.getByLabel("Email").fill(email);
    await mod.getByLabel("Password").fill("correct-horse-battery");
    await mod.getByRole("button", { name: "Sign in" }).click();
    await expect(mod.getByRole("button", { name: "Your account" })).toBeVisible();
    await mod.goto("/moderation");
    const card = mod.locator("article").filter({ hasText: flaggedTitle });
    await expect(card).toBeVisible();
    await expect(card.getByText("Looks like promotional content")).toBeVisible();
    await card.getByRole("button", { name: "Publish" }).click();
    // The queue refreshes: the story leaves it and shows up as published.
    await expect(mod.locator("article").filter({ hasText: flaggedTitle })).toHaveCount(0);
    const decided = mod.getByRole("listitem").filter({ hasText: flaggedTitle });
    await expect(decided.getByText("Published", { exact: true })).toBeVisible();
    await mod.close();

    // And it is now public.
    await page.goto("/explore?q=" + encodeURIComponent(flaggedTitle));
    await expect(page.getByRole("link", { name: flaggedTitle })).toBeVisible();
  });

  test("deletes the story, and its cover photo goes with it", async ({ page, request }) => {
    await signIn(page, email);
    await page.goto(`${storyUrl}/edit`);
    await page.waitForLoadState("networkidle");

    // next/image wraps the upload's own URL; unwrap it.
    const src = (await page.getByAltText("Cover").getAttribute("src")) ?? "";
    const coverUrl = src.startsWith("/_next/image")
      ? new URL(src, "http://localhost").searchParams.get("url")
      : src;
    expect(coverUrl).toMatch(/^\/uploads\//);
    expect((await request.get(coverUrl!)).status()).toBe(200);

    await page.getByRole("button", { name: "Delete story" }).click();
    await page.getByRole("alertdialog").getByRole("button", { name: "Delete story" }).click();
    await page.waitForURL(/\/me\/stories/);
    await expect(page.getByRole("link", { name: title })).toHaveCount(0);

    // The file is removed after the response is sent.
    await expect.poll(async () => (await request.get(coverUrl!)).status()).toBe(404);

    await page.goto("/explore?q=" + encodeURIComponent(title));
    await expect(page.getByRole("link", { name: title })).toHaveCount(0);
  });
});
