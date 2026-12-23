import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

async function expectTailwindStyles(page: Page) {
  await expect(page.locator(".mdst-ui")).toHaveCount(0);
  await expect(page.locator("body")).toHaveCSS("margin", "0px");
  await expect(page.locator("body")).toHaveCSS("--mdst-color-fg", "");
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

for (const path of [
  "/",
  "/wasm-demo/",
  "/application/",
  "/app",
  "/app/",
  "/app/nested/",
]) {
  test(`${path}にTailwind CSSが適用される`, async ({ page }) => {
    await page.goto(path);
    await expectTailwindStyles(page);
  });
}

test("クライアント遷移と履歴移動でTailwind CSSが維持される", async ({
  page,
}) => {
  await page.goto("/");
  await expectTailwindStyles(page);
  await page.evaluate(() => {
    document.documentElement.dataset.navigationProbe = "preserved";
  });

  for (const [linkTestId, path] of [
    ["app-link", "/app/"],
    ["nested-link", "/app/nested/"],
    ["similar-link", "/application/"],
    ["app-link", "/app/"],
    ["outside-link", "/"],
  ] as const) {
    await page.getByTestId(linkTestId).click();
    await expect(page).toHaveURL(new URL(path, "http://127.0.0.1:4173").href);
    await expectTailwindStyles(page);
    await expect(page.locator("html")).toHaveAttribute(
      "data-navigation-probe",
      "preserved",
    );
  }

  await page.goBack();
  await expectTailwindStyles(page);
  await page.goForward();
  await expectTailwindStyles(page);
});
