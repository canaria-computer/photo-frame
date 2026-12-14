import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

async function expectRouteStyles(page: Page, isAppRoute: boolean) {
  if (isAppRoute) {
    await expect(page.locator(".mdst-ui")).toHaveCount(0);
    await expect(page.locator("body")).toHaveCSS("margin", "0px");
    await expect(page.locator("body")).toHaveCSS("--mdst-color-fg", "");
  } else {
    await expect(page.locator(".mdst-ui")).toHaveCount(1);
    await expect(page.locator("body")).toHaveCSS("margin", "8px");
    await expect(page.locator("body")).toHaveCSS("--mdst-line-height", "1.5");
  }
  await expect(page.getByTestId("utility-probe")).toHaveCSS(
    "padding-top",
    isAppRoute ? "32px" : "0px",
  );

  for (const collection of ["mdi", "meteocons", "wi"]) {
    const icon = page.getByTestId(`${collection}-icon`);
    await expect.poll(async () =>
      icon.evaluate((element) => {
        const style = getComputedStyle(element);
        return style.maskImage !== "none" ||
          style.backgroundImage !== "none";
      })
    ).toBe(isAppRoute);
    if (isAppRoute) {
      await expect(icon).toBeVisible();
      const bounds = await icon.boundingBox();
      expect(bounds!.width).toBeGreaterThan(0);
      expect(bounds!.height).toBeGreaterThan(0);
    }
  }
}

for (
  const path of [
    "/",
    "/wasm-demo/",
    "/application/",
    "/app",
    "/app/",
    "/app/nested/",
  ]
) {
  test(`${path}の初期表示に対応するCSSだけを適用する`, async ({ page }) => {
    const isAppRoute = path === "/app" || path.startsWith("/app/");
    await page.goto(path);
    await expectRouteStyles(page, isAppRoute);
  });
}

test("クライアント遷移と履歴移動でCSSとアイコンが切り替わる", async ({ page }) => {
  await page.goto("/");
  await expectRouteStyles(page, false);
  await page.evaluate(() => {
    document.documentElement.dataset.navigationProbe = "preserved";
  });

  for (
    const [linkTestId, path, isAppRoute] of [
      ["app-link", "/app/", true],
      ["nested-link", "/app/nested/", true],
      ["similar-link", "/application/", false],
      ["app-link", "/app/", true],
      ["outside-link", "/", false],
    ] as const
  ) {
    await page.getByTestId(linkTestId).click();
    await expect(page).toHaveURL(new URL(path, "http://127.0.0.1:4173").href);
    await expectRouteStyles(page, isAppRoute);
    await expect(page.locator("html")).toHaveAttribute(
      "data-navigation-probe",
      "preserved",
    );
  }

  await page.goBack();
  await expectRouteStyles(page, true);
  await page.goForward();
  await expectRouteStyles(page, false);
});
