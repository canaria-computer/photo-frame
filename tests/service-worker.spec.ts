import { expect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

const samplePngBase64 =
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=";

async function waitForCachedPage(page: Page): Promise<void> {
  /* ready は Service Worker が有効化するまで解決しないため、
     プリキャッシュと現在ページ HTML の保存もこの時点で保証される。 */
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(async () => {
    if (!navigator.serviceWorker.controller) {
      return false;
    }
    const cache = await caches.open("pages");
    return Boolean(await cache.match(location.href));
  });
}

test("wasm-demo ページをオフラインで再読み込みしてもグレースケール処理できる", async ({
  page,
  context,
}) => {
  await page.goto("/wasm-demo/");
  await expect(
    page.getByRole("heading", { name: "モノクロ現像室", level: 1 }),
  ).toBeVisible();
  await waitForCachedPage(page);

  await context.setOffline(true);
  await page.reload();

  await expect(
    page.getByRole("heading", { name: "モノクロ現像室", level: 1 }),
  ).toBeVisible();
  await page.locator('input[type="file"]').setInputFiles({
    name: "sample.png",
    mimeType: "image/png",
    buffer: Buffer.from(samplePngBase64, "base64"),
  });
  await expect(page.locator("canvas")).toHaveClass(/\bopacity-100\b/);
});
