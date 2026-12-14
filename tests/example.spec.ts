import { expect, test } from "@playwright/test";

test("トップページのタイトルと見出しを表示する", async ({ page }) => {
  await page.goto("/");

  await expect(page).toHaveTitle("Welcome to Qwik");
  await expect(
    page.getByRole("heading", { name: "Hi 👋", level: 1 }),
  ).toBeVisible();
});

test("WASM デモに画像入力と処理結果のキャンバスを表示する", async ({ page }) => {
  await page.goto("/wasm-demo/");

  await expect(page.locator('input[type="file"]')).toHaveAttribute(
    "accept",
    "image/*",
  );
  await expect(page.locator('input[type="file"]')).toBeEnabled();
  await expect(page.locator("canvas")).toBeVisible();
});
