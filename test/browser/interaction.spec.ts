import { expect, test } from "@playwright/test";
import { fixturePrecondition } from "./fixture-pages.ts";

// The controls' behaviour in a real browser: the menus
// and the drawer opening and closing the way their
// libraries promise, the assistant's heading offering
// the moves each of its forms allows, and the form
// sending what was typed. The window's geometry is
// window.spec.ts's ground and the stylesheet's measures
// are layout.spec.ts's; what is pinned here is the
// wiring between a reader's act and the page's answer.

test("the language menu closes on Escape", async ({ page }) => {
  await page.goto("/Wikinder");
  await page.locator("header >> nth=0 >> button").click();
  const panel = page.locator("[data-language-panel]");
  await panel.waitFor({ state: "visible" });
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
});

test("Escape closes the language menu and focus returns to its button", async ({ page }) => {
  await page.goto("/Wikinder");
  const button = page.locator("header >> nth=0 >> button");
  await button.click();
  const panel = page.locator("[data-language-panel]");
  await panel.waitFor({ state: "visible" });
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(button).toBeFocused();
});

test("Escape closes the drawer and focus returns to the contents toggle", async ({ page }) => {
  await page.setViewportSize({ width: 500, height: 800 });
  await page.goto("/Wikinder");
  const toggle = page.locator('article header h1 button[aria-label="Contents"]');
  await toggle.click();
  const popup = page.locator("[data-drawer-popup]");
  await popup.waitFor({ state: "visible" });
  await page.keyboard.press("Escape");
  await expect(popup).toBeHidden();
  await expect(toggle).toBeFocused();
});

test("a code block's copy button copies the code and says so in its pill", async ({
  page,
  context,
}) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/Bear-arithmetic");
  // The page carrying a code block is the fixture's part
  // of the bargain (see fixture-pages.ts).
  fixturePrecondition(
    (await page.locator(".expressive-code .copy button").count()) > 0,
    "/Bear-arithmetic",
    "carry an Expressive Code block with a copy button",
  );
  const button = page.locator(".expressive-code .copy button").first();
  await button.scrollIntoViewIfNeeded();
  const code = await button.getAttribute("data-code");
  if (code === null) {
    throw new Error("the copy button carries no code");
  }
  await button.click();
  // The feedback is Expressive Code's own: its module puts a
  // .feedback pill in the button's live region and shows it.
  const feedback = page.locator(".expressive-code .copy .feedback").first();
  await expect(feedback).toHaveText("Copied!");
  await expect(feedback).toHaveClass(/show/u);
  const copied = await page.evaluate(() => navigator.clipboard.readText());
  // The button carries the code with its line breaks encoded
  // as DEL characters; the clipboard holds them as breaks.
  expect(copied).toBe(code.replace(/\u007f/gu, "\n"));
});

test("the language menu closes on a press outside it", async ({ page }) => {
  await page.goto("/Wikinder");
  await page.locator("header >> nth=0 >> button").click();
  const panel = page.locator("[data-language-panel]");
  await panel.waitFor({ state: "visible" });
  await page.locator("article header h1").click();
  await expect(panel).toBeHidden();
});

test("the contents toggle opens the drawer, and the drawer's own close button closes it", async ({
  page,
}) => {
  await page.setViewportSize({ width: 500, height: 800 });
  await page.goto("/Wikinder");
  const popup = page.locator("[data-drawer-popup]");
  await page.locator('article header h1 button[aria-label="Contents"]').click();
  await popup.waitFor({ state: "visible" });
  // The open panel covers the toggle, so the panel's own
  // bar carries the way back.
  await page.locator("[data-drawer-popup] button").click();
  await expect(popup).toBeHidden();
});

test("a link in the drawer navigates, and the drawer is closed on arrival", async ({ page }) => {
  await page.setViewportSize({ width: 500, height: 800 });
  await page.goto("/");
  await page.locator('article header h1 button[aria-label="Contents"]').click();
  const popup = page.locator("[data-drawer-popup]");
  await popup.waitFor({ state: "visible" });
  await page.waitForTimeout(400);
  const href = await popup.locator("a").first().getAttribute("href");
  if (href === null) {
    throw new Error("the drawer's list has no link");
  }
  await popup.locator("a").first().click();
  await page.waitForURL(`**${href}`);
  await expect(popup).toBeHidden();
});

test("each form of the assistant offers the moves that form allows", async ({ page }) => {
  const labels = (scope: string) =>
    page.evaluate((scopeSelector) => {
      const root = document.querySelector(scopeSelector);
      if (root === null) {
        throw new Error(`no element matches ${scopeSelector}`);
      }
      return [...root.querySelectorAll("button[aria-label]")].map((button) =>
        button.getAttribute("aria-label"),
      );
    }, scope);

  // Floating on a narrow screen: no dock to offer.
  await page.setViewportSize({ width: 700, height: 900 });
  await page.goto("/LilyPond-sheet-music");
  await page.click('button[aria-label="AI"]');
  await page.locator("[data-ai-frame] > div").waitFor({ state: "visible" });
  const floatingNarrow = await labels("[data-ai-frame] > div");
  expect(floatingNarrow).toContain("Full screen");
  expect(floatingNarrow).toContain("Minimize");
  expect(floatingNarrow).not.toContain("Dock");
  expect(floatingNarrow).not.toContain("Float");

  // Docked on a wide screen: float is offered, dock is not.
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto("/LilyPond-sheet-music");
  await page.click('button[aria-label="AI"]');
  await page.locator("[data-ai-panel]").waitFor({ state: "visible" });
  const docked = await labels("[data-ai-panel]");
  expect(docked).toContain("Float");
  expect(docked).toContain("Full screen");
  expect(docked).toContain("Minimize");
  expect(docked).not.toContain("Dock");

  // Floated from the dock, the way back is offered.
  await page.click('[data-ai-panel] button[aria-label="Float"]');
  await page.locator("[data-ai-frame] > div").waitFor({ state: "visible" });
  const floatingWide = await labels("[data-ai-frame] > div");
  expect(floatingWide).toContain("Dock");
  expect(floatingWide).toContain("Full screen");
  expect(floatingWide).toContain("Minimize");
});

test("Enter sends the typed message into the conversation; an empty field sends nothing", async ({
  page,
}) => {
  await page.setViewportSize({ width: 700, height: 900 });
  await page.goto("/Wikinder");
  await page.click('button[aria-label="AI"]');
  await page.locator("[data-ai-frame] > div").waitFor({ state: "visible" });
  const input = page.locator("textarea");
  await input.press("Enter");
  await page.waitForTimeout(300);
  expect(await page.locator("[data-role]").count()).toBe(0);
  await input.fill("a first message");
  await input.press("Enter");
  const bubble = page.locator('[data-role="user"]', {
    hasText: "a first message",
  });
  await bubble.waitFor({ state: "visible" });
  await expect(input).toHaveValue("");
});

test("opening the assistant puts the cursor in the composer", async ({ page }) => {
  await page.setViewportSize({ width: 1200, height: 900 });
  await page.goto("/Wikinder");
  await page.click('button[aria-label="AI"]');
  await page.locator("[data-ai-panel]").waitFor({ state: "visible" });
  await expect(page.locator("textarea")).toBeFocused();
});

test("opening the assistant on a narrow screen focuses its composer too", async ({ page }) => {
  await page.setViewportSize({ width: 500, height: 900 });
  await page.goto("/Wikinder");
  await page.click('button[aria-label="AI"]');
  await page.locator("[data-ai-frame] > div").waitFor({ state: "visible" });
  await expect(page.locator("textarea")).toBeFocused();
});

test("moving between open forms does not steal the focus back", async ({ page }) => {
  await page.setViewportSize({ width: 1400, height: 900 });
  await page.goto("/Wikinder");
  await page.click('button[aria-label="AI"]');
  await page.locator("[data-ai-panel]").waitFor({ state: "visible" });
  await expect(page.locator("textarea")).toBeFocused();
  await page.click('[data-ai-panel] button[aria-label="Float"]');
  await page.locator("[data-ai-frame] > div").waitFor({ state: "visible" });
  await expect(page.locator("textarea")).not.toBeFocused();
});
