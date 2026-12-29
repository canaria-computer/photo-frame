import { readFileSync } from "node:fs";

import { expect as baseExpect, test } from "@playwright/test";

import type { Page } from "@playwright/test";

/* 他のテストと並走するとチャンクの読み込みが遅れるため、既定より長く待つ。 */
const expect = baseExpect.configure({ timeout: 20_000 });

test.setTimeout(60_000);

/* Open-Meteo の応答を page.route で差し替えるため、Service Worker による横取りを無効にする。 */
test.use({ serviceWorkers: "block" });

const API_URL = "https://api.open-meteo.com/**";

const FIXTURE_DIRECTORY = "./fixtures/open-meteo";

const PAGE_URL = "/debug/meteo/";

const REFRESH_INTERVAL = "01:00:00";

const SAPPORO_HUMIDITY = "81%";

const TOKYO = { latitude: 35.6812, longitude: 139.7671 };

const TOKYO_HUMIDITY = "51%";

const SHOW_WEATHER = "天気を表示する";

const RETRY = "再試行する";

const CURRENT_WEATHER = "現在の天気";

const DENIED_MESSAGE =
  "位置情報の利用が許可されていません。ブラウザーの設定で許可してから、もう一度お試しください。";

const PERMISSION_DENIED = 1;

interface Gate {
  readonly wait: Promise<void>;
  readonly open: () => void;
}

interface WeatherApiStub {
  readonly requests: string[];
  holdResponse(index: number): Gate;
}

function createGate(): Gate {
  let open: () => void = () => {};
  const wait = new Promise<void>((resolve) => {
    open = resolve;
  });
  return { wait, open };
}

function readFixture(name: string): Buffer {
  const url = new URL(`${FIXTURE_DIRECTORY}/${name}.bin`, import.meta.url);
  return readFileSync(url);
}

const TOKYO_RESPONSE = readFixture("tokyo");

const SAPPORO_RESPONSE = readFixture("sapporo");

async function stubWeatherApi(
  page: Page,
  responses: Buffer[],
): Promise<WeatherApiStub> {
  const requests: string[] = [];
  const gates: Gate[] = [];
  await page.route(API_URL, async (route) => {
    const index = requests.length;
    requests.push(route.request().url());
    await gates[index]?.wait;
    const body = responses[index];
    if (body) {
      await route.fulfill({
        contentType: "application/octet-stream",
        body,
      });
    } else {
      await route.abort("failed");
    }
  });
  return {
    requests,
    holdResponse(index: number): Gate {
      const gate = createGate();
      gates[index] = gate;
      return gate;
    },
  };
}

/* Qwik City のクライアント初期化が済んでから操作する。 */
async function openWeatherPage(page: Page): Promise<void> {
  await page.goto(PAGE_URL);
  await page.waitForLoadState("networkidle");
}

function findProgressBar(page: Page) {
  return page.locator("progress");
}

function findHumidity(page: Page) {
  return page.locator("dt").filter({ hasText: "湿度" }).locator("+ dd");
}

function findCurrentWeather(page: Page) {
  return page.getByRole("heading", { name: CURRENT_WEATHER });
}

test.describe("位置情報が許可されている場合", () => {
  test.use({
    geolocation: TOKYO,
    permissions: ["geolocation"],
  });

  test("初回取得中は Progress Bar が動き、取得が済むと天気を表示する", async ({
    page,
  }) => {
    const weatherApi = await stubWeatherApi(page, [TOKYO_RESPONSE]);
    const firstResponse = weatherApi.holdResponse(0);
    await openWeatherPage(page);

    await expect(
      page.getByRole("button", { name: SHOW_WEATHER }),
    ).toBeVisible();
    await expect(findProgressBar(page)).toHaveCount(0);

    await page.getByRole("button", { name: SHOW_WEATHER }).click();

    await expect(findProgressBar(page)).toBeVisible();
    await expect(findCurrentWeather(page)).toHaveCount(0);
    await expect.poll(() => weatherApi.requests.length).toBe(1);
    expect(weatherApi.requests[0]).toContain("latitude=35.6812");
    expect(weatherApi.requests[0]).toContain("format=flatbuffers");

    const firstFrame = await findProgressBar(page).screenshot();
    await page.waitForTimeout(400);
    const secondFrame = await findProgressBar(page).screenshot();
    expect(secondFrame.equals(firstFrame)).toBe(false);

    firstResponse.open();

    await expect(findCurrentWeather(page)).toBeVisible();
    await expect(findHumidity(page)).toHaveText(TOKYO_HUMIDITY);
    await expect(page.locator("tbody tr")).toHaveCount(24);
    await expect(findProgressBar(page)).toHaveCount(0);
  });

  test("1 時間ごとに再取得し、その間も前回の天気を表示し続ける", async ({
    page,
  }) => {
    await page.clock.install();
    const weatherApi = await stubWeatherApi(page, [
      TOKYO_RESPONSE,
      SAPPORO_RESPONSE,
    ]);
    const secondResponse = weatherApi.holdResponse(1);
    await openWeatherPage(page);

    await page.getByRole("button", { name: SHOW_WEATHER }).click();
    await expect(findHumidity(page)).toHaveText(TOKYO_HUMIDITY);

    await page.clock.fastForward(REFRESH_INTERVAL);

    await expect(findProgressBar(page)).toBeVisible();
    await expect.poll(() => weatherApi.requests.length).toBe(2);
    await expect(findHumidity(page)).toHaveText(TOKYO_HUMIDITY);

    secondResponse.open();

    await expect(findHumidity(page)).toHaveText(SAPPORO_HUMIDITY);
    await expect(findProgressBar(page)).toHaveCount(0);
  });
});

test.describe("位置情報が拒否されている場合", () => {
  test("エラーメッセージと再試行ボタンを表示する", async ({ page }) => {
    await page.addInitScript((code) => {
      navigator.geolocation.getCurrentPosition = (
        _success: PositionCallback,
        error: PositionErrorCallback,
      ) => {
        error(Object.assign(new Error("denied"), { code }));
      };
    }, PERMISSION_DENIED);
    const weatherApi = await stubWeatherApi(page, []);
    await openWeatherPage(page);

    await page.getByRole("button", { name: SHOW_WEATHER }).click();

    await expect(page.locator("output")).toHaveText(DENIED_MESSAGE);
    await expect(page.getByRole("button", { name: RETRY })).toBeVisible();
    await expect(findCurrentWeather(page)).toHaveCount(0);
    expect(weatherApi.requests).toHaveLength(0);
  });
});
