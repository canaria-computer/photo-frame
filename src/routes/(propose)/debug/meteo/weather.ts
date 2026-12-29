import { fetchWeatherApi } from "openmeteo";

const FORECAST_URL = "https://api.open-meteo.com/v1/forecast";
const FORECAST_DAYS = 1;
const POSITION_TIMEOUT_MS = 10_000;
const REQUEST_TIMEOUT_MS = 15_000;
const CURRENT_VARIABLES = [
  "is_day",
  "temperature_2m",
  "relative_humidity_2m",
  "precipitation",
];
const HOURLY_VARIABLES = ["temperature_2m", "weather_code", "is_day"];

export const WEATHER_ERROR_CODES = [
  "geolocation_unsupported",
  "geolocation_denied",
  "geolocation_unavailable",
  "geolocation_timeout",
  "weather_unreachable",
  "weather_invalid_response",
  "unexpected",
] as const;

const GEOLOCATION_ERROR_CODES: Partial<Record<number, WeatherErrorCode>> = {
  1: "geolocation_denied",
  2: "geolocation_unavailable",
  3: "geolocation_timeout",
};

const DAY = 1;
const NIGHT = 0;

type ForecastResponse = Awaited<ReturnType<typeof fetchWeatherApi>>[number];
type VariablesWithTime = NonNullable<ReturnType<ForecastResponse["current"]>>;
type VariableWithValues = NonNullable<ReturnType<VariablesWithTime["variables"]>>;

export type WeatherErrorCode = (typeof WEATHER_ERROR_CODES)[number];

export interface Coordinates {
  readonly latitude: number;
  readonly longitude: number;
}

export interface CurrentWeather {
  readonly time: number;
  readonly isDay: boolean;
  readonly temperatureCelsius: number;
  readonly humidityPercent: number;
  readonly precipitationMillimeters: number;
}

export interface HourlyWeather {
  readonly time: number;
  readonly temperatureCelsius: number;
  readonly weatherCode: number;
  readonly isDay: boolean;
}

export interface Forecast {
  readonly latitude: number;
  readonly longitude: number;
  readonly current: CurrentWeather;
  readonly hourly: readonly HourlyWeather[];
}

export class WeatherError extends Error {
  readonly code: WeatherErrorCode;

  constructor(code: WeatherErrorCode, options?: ErrorOptions) {
    super(code, options);
    this.name = "WeatherError";
    this.code = code;
  }
}

export function toWeatherErrorCode(cause: unknown): WeatherErrorCode {
  return cause instanceof WeatherError ? cause.code : "unexpected";
}

/**
 * 契約 (Contract):
 *   `signal` は必須。呼び出し元が中止すると、位置情報の待機と Open-Meteo への要求を中断する。
 *   成功時は検証済みの `Forecast`（現在の天気と 1 日分の時間ごとの天気）を返す。
 *   失敗時は `WeatherError` を reject し、`code` が原因を表す。
 *   呼び出し元による中止では `signal.reason` をそのまま reject する。
 *   認証は不要。Open-Meteo は SDK の既定で 3 回まで再試行する。位置情報は再試行しない。
 *   副作用として、ブラウザーの位置情報と Open-Meteo の API を呼ぶ。
 *
 * 呼び出し例 (Call Example):
 *   loadForecast(abortSignal).then(
 *     (forecast) => render(forecast),
 *     (cause: unknown) => showError(toWeatherErrorCode(cause)),
 *   );
 *
 * 実装メモ (Implementation Notes):
 *   位置情報の取得は 10 秒、Open-Meteo への要求は 15 秒で打ち切る。
 *   時刻はすべて Unix 時間 (ミリ秒) に正規化して返す。
 *   端末の時間帯に合わせて 1 日分を要求する。
 */
export function loadForecast(signal: AbortSignal): Promise<Forecast> {
  return getCurrentPosition(signal).then((coordinates) =>
    fetchForecast(coordinates, signal),
  );
}

function getCurrentPosition(signal: AbortSignal): Promise<Coordinates> {
  const geolocation = (navigator as Partial<Navigator>).geolocation;
  if (!geolocation) {
    return Promise.reject(new WeatherError("geolocation_unsupported"));
  }
  if (signal.aborted) {
    return Promise.reject(toAbortError(signal));
  }

  return new Promise((resolve, reject) => {
    const rejectWhenAborted = (): void => {
      reject(toAbortError(signal));
    };
    const stopWatchingAbort = (): void => {
      signal.removeEventListener("abort", rejectWhenAborted);
    };

    signal.addEventListener("abort", rejectWhenAborted, { once: true });
    geolocation.getCurrentPosition(
      (position) => {
        stopWatchingAbort();
        resolve({
          latitude: position.coords.latitude,
          longitude: position.coords.longitude,
        });
      },
      (error) => {
        stopWatchingAbort();
        reject(
          new WeatherError(
            GEOLOCATION_ERROR_CODES[error.code] ?? "geolocation_unavailable",
            { cause: error },
          ),
        );
      },
      { timeout: POSITION_TIMEOUT_MS },
    );
  });
}

function fetchForecast(
  coordinates: Coordinates,
  signal: AbortSignal,
): Promise<Forecast> {
  const requestSignal = AbortSignal.any([
    signal,
    AbortSignal.timeout(REQUEST_TIMEOUT_MS),
  ]);

  return fetchWeatherApi(
    FORECAST_URL,
    createRequestParams(coordinates),
    undefined,
    undefined,
    undefined,
    { signal: requestSignal },
  ).then(
    (responses) => parseForecast(responses),
    (cause: unknown) => Promise.reject(toFetchError(cause, signal)),
  );
}

function toFetchError(cause: unknown, signal: AbortSignal): Error {
  if (signal.aborted) {
    return toAbortError(signal);
  }
  return new WeatherError("weather_unreachable", { cause });
}

function toAbortError(signal: AbortSignal): Error {
  return signal.reason instanceof Error
    ? signal.reason
    : new DOMException("Aborted", "AbortError");
}

function createRequestParams(
  coordinates: Coordinates,
): Record<string, number | string> {
  return {
    latitude: coordinates.latitude,
    longitude: coordinates.longitude,
    current: CURRENT_VARIABLES.join(","),
    hourly: HOURLY_VARIABLES.join(","),
    forecast_days: FORECAST_DAYS,
    timezone: Intl.DateTimeFormat().resolvedOptions().timeZone,
  };
}

function parseForecast(responses: ForecastResponse[]): Forecast {
  const response = responses.at(0);
  const current = response?.current();
  const hourly = response?.hourly();
  if (!response || !current || !hourly) {
    throw new WeatherError("weather_invalid_response");
  }

  return {
    latitude: response.latitude(),
    longitude: response.longitude(),
    current: parseCurrent(current),
    hourly: parseHourly(hourly),
  };
}

function parseCurrent(block: VariablesWithTime): CurrentWeather {
  return {
    time: toEpochMilliseconds(block.time()),
    isDay: toDayFlag(requireVariable(block, 0).value()),
    temperatureCelsius: requireFinite(requireVariable(block, 1).value()),
    humidityPercent: requireFinite(requireVariable(block, 2).value()),
    precipitationMillimeters: requireFinite(requireVariable(block, 3).value()),
  };
}

function parseHourly(block: VariablesWithTime): HourlyWeather[] {
  const interval = block.interval();
  const start = Number(block.time());
  const end = Number(block.timeEnd());
  const count = (end - start) / interval;
  if (!(interval > 0) || !Number.isInteger(count) || count < 1) {
    throw new WeatherError("weather_invalid_response");
  }

  const temperatures = requireValues(requireVariable(block, 0), count);
  const weatherCodes = requireValues(requireVariable(block, 1), count);
  const dayFlags = requireValues(requireVariable(block, 2), count);

  return temperatures.map((temperatureCelsius, index) => ({
    time: (start + index * interval) * 1000,
    temperatureCelsius,
    weatherCode: weatherCodes[index],
    isDay: toDayFlag(dayFlags[index]),
  }));
}

/* Open-Meteo の時刻は UTC 基準の Unix 時間。utcOffsetSeconds は現地の時刻文字列を作る
   ための値なので、絶対時刻を扱うここでは加算しない。 */
function toEpochMilliseconds(seconds: bigint): number {
  return Number(seconds) * 1000;
}

function requireVariable(
  block: VariablesWithTime,
  index: number,
): VariableWithValues {
  const variable = block.variables(index);
  if (!variable) {
    throw new WeatherError("weather_invalid_response");
  }
  return variable;
}

function requireValues(
  variable: VariableWithValues,
  count: number,
): number[] {
  const values = variable.valuesArray();
  if (values?.length !== count) {
    throw new WeatherError("weather_invalid_response");
  }
  return Array.from(values, requireFinite);
}

function requireFinite(value: number): number {
  if (!Number.isFinite(value)) {
    throw new WeatherError("weather_invalid_response");
  }
  return value;
}

function toDayFlag(value: number): boolean {
  const flag = requireFinite(value);
  if (flag !== DAY && flag !== NIGHT) {
    throw new WeatherError("weather_invalid_response");
  }
  return flag === DAY;
}
