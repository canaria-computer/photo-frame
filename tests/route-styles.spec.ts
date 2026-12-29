import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

async function expectTailwindStyles(page: Page, expectsProse: boolean) {
  await expect(page.locator(".mdst-ui")).toHaveCount(0);
  await expect(page.locator("body")).toHaveCSS("margin", "0px");
  await expect(page.locator("body")).toHaveCSS("--mdst-color-fg", "");
  await expect(page.locator(".prose")).toHaveCount(expectsProse ? 1 : 0);
  await expect(page.getByTestId("utility-probe")).toHaveCSS(
    "padding-top",
    "32px",
  );

  for (const collection of ["mdi", "meteocons", "wi"]) {
    const icon = page.getByTestId(`${collection}-icon`);
    await expect
      .poll(async () =>
        icon.evaluate((element) => {
          const style = getComputedStyle(element);
          return style.maskImage !== "none" || style.backgroundImage !== "none";
        }),
      )
      .toBe(true);
    await expect(icon).toBeVisible();
    const bounds = await icon.boundingBox();
    expect(bounds!.width).toBeGreaterThan(0);
    expect(bounds!.height).toBeGreaterThan(0);
  }
}

const NOT_PROSE_PATHS = ["/wasm-demo/", "/debug/meteo/"];

for (const path of [
  "/",
  "/wasm-demo/",
  "/application/",
  "/debug/meteo/",
  "/app",
  "/app/",
  "/app/nested/",
]) {
  test(`${path}にTailwind CSSが適用される`, async ({ page }) => {
    const expectsProse = path !== "/app" && !path.startsWith("/app/");
    await page.goto(path);
    await expectTailwindStyles(page, expectsProse);
    if (expectsProse) {
      const headingWeight = NOT_PROSE_PATHS.includes(path) ? "600" : "800";
      await expect(page.locator("h1")).toHaveCSS("font-weight", headingWeight);
    }
  });
}

test("クライアント遷移と履歴移動でTailwind CSSが維持される", async ({
  page,
}) => {
  await page.goto("/");
  await expectTailwindStyles(page, true);
  await page.evaluate(() => {
    document.documentElement.dataset.navigationProbe = "preserved";
  });

  for (const [linkTestId, path, expectsProse] of [
    ["app-link", "/app/", false],
    ["nested-link", "/app/nested/", false],
    ["similar-link", "/application/", true],
    ["app-link", "/app/", false],
    ["outside-link", "/", true],
  ] as const) {
    await page.getByTestId(linkTestId).click();
    await expect(page).toHaveURL(new URL(path, "http://127.0.0.1:4173").href);
    await expectTailwindStyles(page, expectsProse);
    await expect(page.locator("html")).toHaveAttribute(
      "data-navigation-probe",
      "preserved",
    );
  }

  await page.goBack();
  await expectTailwindStyles(page, false);
  await page.goForward();
  await expectTailwindStyles(page, true);
});
