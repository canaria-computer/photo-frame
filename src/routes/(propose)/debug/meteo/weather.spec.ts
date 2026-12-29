import { readFileSync } from "node:fs";
import { afterEach, describe, expect, test, vi } from "vitest";

import { WeatherError, loadForecast, toWeatherErrorCode } from "./weather";

const PERMISSION_DENIED = 1;
const POSITION_UNAVAILABLE = 2;
const TIMEOUT = 3;

const FIXTURE_DIRECTORY = "../../../../../tests/fixtures/open-meteo";

const tokyoResponse = readFileSync(
  new URL(`${FIXTURE_DIRECTORY}/tokyo.bin`, import.meta.url),
);

const TOKYO = { latitude: 35.6812, longitude: 139.7671 };

function createPosition(
  latitude: number,
  longitude: number,
): GeolocationPosition {
  return {
    coords: { latitude, longitude },
  } as GeolocationPosition;
}

function allowGeolocationAt(
  latitude: number,
  longitude: number,
): ReturnType<typeof vi.fn> {
  const getCurrentPosition = vi.fn((success: PositionCallback) => {
    success(createPosition(latitude, longitude));
  });
  vi.stubGlobal("navigator", { geolocation: { getCurrentPosition } });
  return getCurrentPosition;
}

function failGeolocationWith(code: number): void {
  vi.stubGlobal("navigator", {
    geolocation: {
      getCurrentPosition: vi.fn((_success: PositionCallback, error: PositionErrorCallback) => {
        error({
          code,
          message: "geolocation failed",
          PERMISSION_DENIED: 1,
          POSITION_UNAVAILABLE: 2,
          TIMEOUT: 3,
        });
      }),
    },
  });
}

function answerWith(body: BodyInit | null, status = 200): ReturnType<typeof vi.fn> {
  const fetchMock = vi.fn(() => Promise.resolve(new Response(body, { status })));
  vi.stubGlobal("fetch", fetchMock);
  return fetchMock;
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("loadForecast", () => {
  test("位置情報をもとに天気を取得し、検証済みの値を返す", async () => {
    const getCurrentPosition = allowGeolocationAt(TOKYO.latitude, TOKYO.longitude);
    const fetchMock = answerWith(tokyoResponse);

    const forecast = await loadForecast(new AbortController().signal);

    expect(getCurrentPosition).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const requestUrl = String(fetchMock.mock.calls[0][0]);
    expect(requestUrl).toContain("latitude=35.6812&longitude=139.7671");
    expect(requestUrl).toContain("current=is_day%2Ctemperature_2m");
    expect(requestUrl).toContain("hourly=temperature_2m%2Cweather_code%2Cis_day");
    expect(requestUrl).toContain("forecast_days=1");
    expect(requestUrl).toContain("format=flatbuffers");

    expect(forecast.current.time).toBe(Date.parse("2026-12-23T02:30:00Z"));
    expect(forecast.current.isDay).toBe(true);
    expect(forecast.current.temperatureCelsius).toBeCloseTo(10.015, 3);
    expect(forecast.current.humidityPercent).toBe(51);
    expect(forecast.current.precipitationMillimeters).toBe(0);

    expect(forecast.hourly).toHaveLength(24);
    expect(forecast.hourly[0].time).toBe(Date.parse("2026-12-22T15:00:00Z"));
    expect(forecast.hourly[0].temperatureCelsius).toBeCloseTo(4.815, 3);
    expect(forecast.hourly[0].weatherCode).toBe(0);
    expect(forecast.hourly[0].isDay).toBe(false);
    expect(forecast.hourly[7].isDay).toBe(true);
    expect(forecast.hourly[23].weatherCode).toBe(61);
  });

  test("通信に失敗した場合は weather_unreachable になる", async () => {
    allowGeolocationAt(TOKYO.latitude, TOKYO.longitude);
    vi.stubGlobal(
      "fetch",
      vi.fn(() => Promise.reject(new TypeError("Failed to fetch"))),
    );

    const fetchForecast = () => loadForecast(new AbortController().signal);

    await expect(fetchForecast()).rejects.toMatchObject({
      name: "WeatherError",
      code: "weather_unreachable",
      cause: expect.any(TypeError),
    });
  });

  test("Open-Meteo がエラーを返した場合は weather_unreachable になる", async () => {
    allowGeolocationAt(TOKYO.latitude, TOKYO.longitude);
    answerWith(JSON.stringify({ reason: "Invalid parameters" }), 400);

    const fetchForecast = () => loadForecast(new AbortController().signal);

    await expect(fetchForecast()).rejects.toMatchObject({
      code: "weather_unreachable",
    });
  });

  test("応答に現在の天気がない場合は weather_invalid_response になる", async () => {
    allowGeolocationAt(TOKYO.latitude, TOKYO.longitude);
    answerWith(new Uint8Array(tokyoResponse.byteLength));

    const fetchForecast = () => loadForecast(new AbortController().signal);

    await expect(fetchForecast()).rejects.toMatchObject({
      code: "weather_invalid_response",
    });
  });

  test.each([
    { code: PERMISSION_DENIED, expected: "geolocation_denied" },
    { code: POSITION_UNAVAILABLE, expected: "geolocation_unavailable" },
    { code: TIMEOUT, expected: "geolocation_timeout" },
    { code: 0, expected: "geolocation_unavailable" },
  ])(
    "位置情報のエラー (code $code) は $expected になる",
    async ({ code, expected }) => {
      failGeolocationWith(code);
      const fetchMock = answerWith(tokyoResponse);

      const fetchForecast = () => loadForecast(new AbortController().signal);

      await expect(fetchForecast()).rejects.toMatchObject({ code: expected });
      expect(fetchMock).not.toHaveBeenCalled();
    },
  );

  test("位置情報に未対応の環境では geolocation_unsupported になる", async () => {
    vi.stubGlobal("navigator", {});

    const fetchForecast = () => loadForecast(new AbortController().signal);

    await expect(fetchForecast()).rejects.toMatchObject({
      code: "geolocation_unsupported",
    });
  });

  test("位置情報を待っている間に中止すると AbortError を返す", async () => {
    vi.stubGlobal("navigator", {
      geolocation: {
        getCurrentPosition: vi.fn(),
      },
    });
    const controller = new AbortController();
    const pendingForecast = loadForecast(controller.signal);

    controller.abort();

    await expect(pendingForecast).rejects.toBe(controller.signal.reason);
  });

  test("中止済みのシグナルでは何も要求せず AbortError を返す", async () => {
    const getCurrentPosition = allowGeolocationAt(TOKYO.latitude, TOKYO.longitude);
    const controller = new AbortController();
    controller.abort();

    const fetchForecast = () => loadForecast(controller.signal);

    await expect(fetchForecast()).rejects.toBe(controller.signal.reason);
    expect(getCurrentPosition).not.toHaveBeenCalled();
  });
});

describe("toWeatherErrorCode", () => {
  test("WeatherError はその code を返す", () => {
    const cause = new WeatherError("geolocation_timeout");

    expect(toWeatherErrorCode(cause)).toBe("geolocation_timeout");
  });

  test("未知のエラーは unexpected になる", () => {
    expect(toWeatherErrorCode(new TypeError("boom"))).toBe("unexpected");
    expect(toWeatherErrorCode(undefined)).toBe("unexpected");
  });
});
