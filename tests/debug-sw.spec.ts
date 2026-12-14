import { expect, test } from "@playwright/test";

test("Service Worker デバッグページが登録状態とオフライン健全性を表示する", async ({
  page,
}) => {
  await page.goto("/debug/sw/");

  await expect(
    page.getByRole("heading", { name: "Service Worker デバッグ", level: 1 }),
  ).toBeVisible();

  const origin = await page.evaluate(() => location.origin);
  await expect(page.getByTestId("sw-controller")).toHaveText(
    "制御中（controller あり）",
    { timeout: 15000 },
  );
  await expect(page.getByTestId("sw-scope")).toHaveText(`${origin}/`);
  await expect(page.getByTestId("sw-script-url")).toHaveText(
    `${origin}/sw.js`,
  );
  await expect(page.getByTestId("sw-active")).toContainText("activated");
  await expect(page.getByTestId("sw-waiting")).toHaveText("なし");
  await expect(page.getByTestId("sw-installing")).toHaveText("なし");
  await expect(page.getByTestId("sw-build-version")).not.toHaveText(
    "取得できません",
  );
  await expect(page.getByTestId("sw-build-match")).toHaveText("一致");
  await expect(page.getByTestId("sw-online")).toHaveText("オンライン");
  await expect(page.getByTestId("sw-storage-usage")).not.toHaveText(
    "取得できません",
  );
  await expect(page.getByTestId("sw-storage-quota")).not.toHaveText(
    "取得できません",
  );
  await expect(page.getByTestId("sw-storage-percent")).toHaveText(/\d+\.\d{2}%/);
  await expect(page.getByTestId("sw-storage-persisted")).not.toHaveText(
    "取得できません",
  );
});
