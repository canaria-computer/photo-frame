import {
  $,
  component$,
  useComputed$,
  useSignal,
  useTask$,
} from "@qwik.dev/core";

import { tw } from "~/utils/tw";

import messages from "./ja.json";
import { loadForecast, toWeatherErrorCode } from "./weather";
import { WeatherView } from "./WeatherView";

import type { Forecast, WeatherErrorCode } from "./weather";
import type { DocumentHead } from "@qwik.dev/router";

const BUTTON_CLASS = tw(
  "border border-neutral-900 bg-white px-4 py-2 text-sm font-medium text-neutral-900 hover:bg-neutral-100",
);

/* Preflight の border リセットが indeterminate のアニメーションを止めるため、
   border を UA の既定値へ戻す。 */
const PROGRESS_CLASS = tw("block h-1 w-full accent-neutral-900 [border:revert]");

const REFRESH_INTERVAL_MS = 60 * 60 * 1000;

const NOT_STARTED = 0;

interface ErrorResult {
  readonly status: "error";
  readonly code: WeatherErrorCode;
  readonly forecast?: Forecast;
}

interface IdleResult {
  readonly status: "idle";
  readonly forecast?: undefined;
}

interface SuccessResult {
  readonly status: "success";
  readonly forecast: Forecast;
}

type WeatherResult = IdleResult | SuccessResult | ErrorResult;

const IDLE_RESULT: WeatherResult = { status: "idle" };

function isWeatherResult(value: unknown): value is WeatherResult {
  return typeof value === "object" && value !== null && "status" in value;
}

export default component$(() => {
  const requestCount = useSignal(0);
  const requestWeather = $(() => {
    requestCount.value += 1;
  });

  const result = useComputed$(
    async ({ abortSignal, previous }): Promise<WeatherResult> => {
      if (requestCount.value === NOT_STARTED) {
        return IDLE_RESULT;
      }
      const lastForecast = isWeatherResult(previous)
        ? previous.forecast
        : undefined;

      return loadForecast(abortSignal).then(
        (forecast): WeatherResult => ({ status: "success", forecast }),
        (cause: unknown): WeatherResult => {
          if (abortSignal.aborted) {
            throw abortSignal.reason;
          }
          return {
            status: "error",
            code: toWeatherErrorCode(cause),
            forecast: lastForecast,
          };
        },
      );
    },
    { initial: IDLE_RESULT },
  );

  useTask$(({ track, cleanup }) => {
    if (!track(() => requestCount.value > NOT_STARTED)) {
      return;
    }
    const timer = setInterval(() => {
      requestCount.value += 1;
    }, REFRESH_INTERVAL_MS);
    cleanup(() => {
      clearInterval(timer);
    });
  });

  const isFetching = result.pending;
  const current = result.value;
  const isStarted = requestCount.value > NOT_STARTED;
  const isFirstFetch = isStarted && !current.forecast;

  return (
    <main class="not-prose mx-auto grid gap-4">
      <div class="h-1">
        {isFetching && (
          <>
            <label for="weather-progress" class="sr-only">
              {messages.loading}
            </label>
            <progress id="weather-progress" class={PROGRESS_CLASS} />
          </>
        )}
      </div>
      <header class="grid gap-1">
        <h1 class="text-4xl font-semibold tracking-tight">{messages.title}</h1>
        <p class="text-neutral-600">{messages.description}</p>
      </header>
      {!isStarted && (
        <div class="grid gap-2">
          <p>{messages.explanation}</p>
          <div>
            <button type="button" class={BUTTON_CLASS} onClick$={requestWeather}>
              {messages.showWeather}
            </button>
          </div>
        </div>
      )}
      {isFirstFetch && isFetching && (
        <p class="text-neutral-600">{messages.loading}</p>
      )}
      {current.forecast && <WeatherView forecast={current.forecast} />}
      {current.status === "error" && (
        <div class="grid gap-2 border border-neutral-900 bg-white p-4">
          <output class="block text-sm">
            {messages.errors[current.code]}
          </output>
          <div>
            <button type="button" class={BUTTON_CLASS} onClick$={requestWeather}>
              {messages.retry}
            </button>
          </div>
        </div>
      )}
    </main>
  );
});

export const head: DocumentHead = { title: messages.title };
