import { createDOM } from "@qwik.dev/core/testing";
import { readFileSync } from "node:fs";
import { afterEach, describe, expect, test, vi } from "vitest";

import MeteoPage from "./index";
import messages from "./ja.json";
import { WEATHER_ERROR_CODES } from "./weather";

const FIXTURE_DIRECTORY = "../../../../../tests/fixtures/open-meteo";

const REFRESH_INTERVAL_MS = 60 * 60 * 1000;

const TOKYO_HUMIDITY = "51%";
const SAPPORO_HUMIDITY = "81%";

const TOKYO = { latitude: 35.6812, longitude: 139.7671 };

const PERMISSION_DENIED = 1;

interface Deferred<T> {
  readonly promise: Promise<T>;
  readonly resolve: (value: T) => void;
}

function createDeferred<T>(): Deferred<T> {
  let resolve: (value: T) => void = () => undefined;
  const promise = new Promise<T>((settle) => {
    resolve = settle;
  });
  return { promise, resolve };
}

function readFixture(name: string): Uint8Array<ArrayBuffer> {
  const url = new URL(`${FIXTURE_DIRECTORY}/${name}.bin`, import.meta.url);
  return new Uint8Array(readFileSync(url));
}

const TOKYO_RESPONSE = readFixture("tokyo");
const SAPPORO_RESPONSE = readFixture("sapporo");

function allowGeolocationAt(latitude: number, longitude: number): void {
  vi.stubGlobal("navigator", {
    geolocation: {
      getCurrentPosition: (success: PositionCallback) => {
        success({ coords: { latitude, longitude } } as GeolocationPosition);
      },
    },
  });
}

function denyGeolocation(): void {
  vi.stubGlobal("navigator", {
    geolocation: {
      getCurrentPosition: (
        _success: PositionCallback,
        error: PositionErrorCallback,
      ) => {
        error({
          code: PERMISSION_DENIED,
          message: "denied",
        } as unknown as GeolocationPositionError);
      },
    },
  });
}

type FetchOutcome = Error | Promise<Response> | Uint8Array<ArrayBuffer>;

function toResponse(outcome: FetchOutcome): Promise<Response> {
  if (outcome instanceof Error) {
    return Promise.reject(outcome);
  }
  if (outcome instanceof Promise) {
    return outcome;
  }
  return Promise.resolve(new Response(outcome));
}

function stubFetch(outcomes: FetchOutcome[]): ReturnType<typeof vi.fn> {
  const pendingOutcomes = [...outcomes];
  const fetchMock = vi.fn(() => {
    const outcome =
      pendingOutcomes.shift() ?? new TypeError("Failed to fetch");
    return toResponse(outcome);
  });
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

function stubWeatherApi(outcomes: FetchOutcome[]): ReturnType<typeof vi.fn> {
  allowGeolocationAt(TOKYO.latitude, TOKYO.longitude);
  return stubFetch(outcomes);
}

function findAll(screen: HTMLElement, selector: string): Element[] {
  return Array.from(
    screen.querySelectorAll(selector) as unknown as Element[],
  );
}

function findProgressBar(screen: HTMLElement): Element | undefined | null {
  return screen.querySelector("progress");
}

function findWeatherHeading(screen: HTMLElement): Element | undefined {
  return findAll(screen, "h2").find(
    (heading) => heading.textContent === messages.current,
  );
}

function findErrorText(screen: HTMLElement): string | undefined {
  return screen.querySelector("output")?.textContent ?? undefined;
}

function findButtonText(screen: HTMLElement): string | undefined {
  return screen.querySelector("button")?.textContent ?? undefined;
}

function readValueOf(screen: HTMLElement, label: string): string | undefined {
  const term = findAll(screen, "dt").find(
    (element) => element.textContent === label,
  );
  return term?.nextElementSibling?.textContent ?? undefined;
}

async function renderPage(): Promise<Awaited<ReturnType<typeof createDOM>>> {
  vi.useFakeTimers({ toFake: ["clearInterval", "setInterval"] });
  const dom = await createDOM();
  await dom.render(<MeteoPage />);
  return dom;
}

async function showWeatherUntilLoaded(
  dom: Awaited<ReturnType<typeof createDOM>>,
  humidity: string,
): Promise<void> {
  await dom.userEvent("button", "click");
  await vi.waitFor(() => {
    expect(readValueOf(dom.screen, messages.humidity)).toBe(humidity);
  });
}

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("天気ページ", () => {
  test("初期状態ではボタンを表示し、Progress Bar と天気はない", async () => {
    const fetchMock = stubWeatherApi([TOKYO_RESPONSE]);
    const { screen } = await renderPage();

    expect(findButtonText(screen)).toBe(messages.showWeather);
    expect(findProgressBar(screen)).toBeFalsy();
    expect(findWeatherHeading(screen)).toBeUndefined();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  test("ボタンを押すと Progress Bar を表示し、取得が済むと天気を表示する", async () => {
    const firstResponse = createDeferred<Response>();
    const fetchMock = stubWeatherApi([firstResponse.promise]);
    const dom = await renderPage();

    await dom.userEvent("button", "click");

    await vi.waitFor(() => {
      expect(findProgressBar(dom.screen)).toBeTruthy();
      expect(fetchMock).toHaveBeenCalledTimes(1);
    });
    expect(findWeatherHeading(dom.screen)).toBeUndefined();
    expect(dom.screen.textContent).toContain(messages.loading);

    firstResponse.resolve(new Response(TOKYO_RESPONSE));

    await vi.waitFor(() => {
      expect(findProgressBar(dom.screen)).toBeFalsy();
      expect(findWeatherHeading(dom.screen)).toBeDefined();
    });
    expect(readValueOf(dom.screen, messages.humidity)).toBe(TOKYO_HUMIDITY);
    expect(findButtonText(dom.screen)).toBeUndefined();
  });

  test("1 時間経過するまでは再取得しない", async () => {
    const fetchMock = stubWeatherApi([TOKYO_RESPONSE]);
    const dom = await renderPage();
    await showWeatherUntilLoaded(dom, TOKYO_HUMIDITY);

    vi.advanceTimersByTime(REFRESH_INTERVAL_MS - 1);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(findProgressBar(dom.screen)).toBeFalsy();
  });

  test("1 時間ごとに再取得し、その間も前回の天気を表示し続ける", async () => {
    const secondResponse = createDeferred<Response>();
    const fetchMock = stubWeatherApi([
      TOKYO_RESPONSE,
      secondResponse.promise,
    ]);
    const dom = await renderPage();
    await showWeatherUntilLoaded(dom, TOKYO_HUMIDITY);

    vi.advanceTimersByTime(REFRESH_INTERVAL_MS);

    await vi.waitFor(() => {
      expect(findProgressBar(dom.screen)).toBeTruthy();
      expect(fetchMock).toHaveBeenCalledTimes(2);
    });
    expect(readValueOf(dom.screen, messages.humidity)).toBe(TOKYO_HUMIDITY);

    secondResponse.resolve(new Response(SAPPORO_RESPONSE));

    await vi.waitFor(() => {
      expect(findProgressBar(dom.screen)).toBeFalsy();
      expect(readValueOf(dom.screen, messages.humidity)).toBe(
        SAPPORO_HUMIDITY,
      );
    });
  });

  test("再取得に失敗した場合は前回の天気とエラーメッセージを表示する", async () => {
    stubWeatherApi([TOKYO_RESPONSE, new TypeError("Failed to fetch")]);
    const dom = await renderPage();
    await showWeatherUntilLoaded(dom, TOKYO_HUMIDITY);

    vi.advanceTimersByTime(REFRESH_INTERVAL_MS);

    await vi.waitFor(() => {
      expect(findErrorText(dom.screen)).toBe(
        messages.errors.weather_unreachable,
      );
    });
    expect(findWeatherHeading(dom.screen)).toBeDefined();
    expect(readValueOf(dom.screen, messages.humidity)).toBe(TOKYO_HUMIDITY);
    expect(findProgressBar(dom.screen)).toBeFalsy();
    expect(findButtonText(dom.screen)).toBe(messages.retry);
  });

  test("初回の取得で位置情報を拒否された場合はエラーメッセージと再試行ボタンを表示する", async () => {
    denyGeolocation();
    const fetchMock = stubFetch([]);
    const dom = await renderPage();
    await dom.userEvent("button", "click");

    await vi.waitFor(() => {
      expect(findErrorText(dom.screen)).toBe(
        messages.errors.geolocation_denied,
      );
    });
    expect(findWeatherHeading(dom.screen)).toBeUndefined();
    expect(findProgressBar(dom.screen)).toBeFalsy();
    expect(findButtonText(dom.screen)).toBe(messages.retry);
    expect(fetchMock).not.toHaveBeenCalled();
  });
});

describe("エラーメッセージ", () => {
  test.each(WEATHER_ERROR_CODES)("%s にメッセージがある", (code) => {
    expect(messages.errors[code]).toBeTruthy();
  });
});
