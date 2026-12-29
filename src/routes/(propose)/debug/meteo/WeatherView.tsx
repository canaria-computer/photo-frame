import { getLocale } from "@qwik.dev/core";

import { cn } from "~/utils/cn";
import { tw } from "~/utils/tw";

import messages from "./ja.json";

import type { Forecast } from "./weather";
import type { JSXChildren, JSXOutput } from "@qwik.dev/core";

interface WeatherFormatters {
  readonly coordinates: Intl.NumberFormat;
  readonly dateTime: Intl.DateTimeFormat;
  readonly hour: Intl.DateTimeFormat;
  readonly humidity: Intl.NumberFormat;
  readonly precipitation: Intl.NumberFormat;
  readonly temperature: Intl.NumberFormat;
}

interface WeatherIcon {
  readonly day: string;
  readonly night: string;
}

interface WeatherIconBadgeProps {
  readonly badgeClass: string;
  readonly iconClass: string;
  readonly isDay: boolean;
  readonly weatherCode: number;
}

interface WeatherTermProps {
  label: string;
  children: JSXChildren;
}

interface WeatherViewProps {
  forecast: Forecast;
}

const UNKNOWN_WEATHER_ICON: WeatherIcon = {
  day: tw("i-meteocons-not-available"),
  night: tw("i-meteocons-not-available"),
};

const WEATHER_ICONS: Readonly<Partial<Record<number, WeatherIcon>>> = {
  0: { day: tw("i-meteocons-clear-day"), night: tw("i-meteocons-clear-night") },
  1: {
    day: tw("i-meteocons-partly-cloudy-day"),
    night: tw("i-meteocons-partly-cloudy-night"),
  },
  2: {
    day: tw("i-meteocons-partly-cloudy-day"),
    night: tw("i-meteocons-partly-cloudy-night"),
  },
  3: { day: tw("i-meteocons-cloudy"), night: tw("i-meteocons-cloudy") },
  45: { day: tw("i-meteocons-fog"), night: tw("i-meteocons-fog") },
  48: { day: tw("i-meteocons-fog"), night: tw("i-meteocons-fog") },
  51: { day: tw("i-meteocons-drizzle"), night: tw("i-meteocons-drizzle") },
  53: { day: tw("i-meteocons-drizzle"), night: tw("i-meteocons-drizzle") },
  55: { day: tw("i-meteocons-drizzle"), night: tw("i-meteocons-drizzle") },
  56: { day: tw("i-meteocons-sleet"), night: tw("i-meteocons-sleet") },
  57: { day: tw("i-meteocons-sleet"), night: tw("i-meteocons-sleet") },
  61: { day: tw("i-meteocons-rain"), night: tw("i-meteocons-rain") },
  63: { day: tw("i-meteocons-rain"), night: tw("i-meteocons-rain") },
  65: { day: tw("i-meteocons-rain"), night: tw("i-meteocons-rain") },
  66: { day: tw("i-meteocons-sleet"), night: tw("i-meteocons-sleet") },
  67: { day: tw("i-meteocons-sleet"), night: tw("i-meteocons-sleet") },
  71: { day: tw("i-meteocons-snow"), night: tw("i-meteocons-snow") },
  73: { day: tw("i-meteocons-snow"), night: tw("i-meteocons-snow") },
  75: { day: tw("i-meteocons-snow"), night: tw("i-meteocons-snow") },
  77: { day: tw("i-meteocons-snow"), night: tw("i-meteocons-snow") },
  80: {
    day: tw("i-meteocons-partly-cloudy-day-rain"),
    night: tw("i-meteocons-partly-cloudy-night-rain"),
  },
  81: {
    day: tw("i-meteocons-partly-cloudy-day-rain"),
    night: tw("i-meteocons-partly-cloudy-night-rain"),
  },
  82: {
    day: tw("i-meteocons-partly-cloudy-day-rain"),
    night: tw("i-meteocons-partly-cloudy-night-rain"),
  },
  85: {
    day: tw("i-meteocons-partly-cloudy-day-snow"),
    night: tw("i-meteocons-partly-cloudy-night-snow"),
  },
  86: {
    day: tw("i-meteocons-partly-cloudy-day-snow"),
    night: tw("i-meteocons-partly-cloudy-night-snow"),
  },
  95: {
    day: tw("i-meteocons-thunderstorms-day"),
    night: tw("i-meteocons-thunderstorms-night"),
  },
  96: {
    day: tw("i-meteocons-thunderstorms-day"),
    night: tw("i-meteocons-thunderstorms-night"),
  },
  99: {
    day: tw("i-meteocons-thunderstorms-day"),
    night: tw("i-meteocons-thunderstorms-night"),
  },
};

const WEATHER_CODE_LABELS: Readonly<Partial<Record<string, string>>> =
  messages.weatherCodes;

const CURRENT_ICON_BADGE_CLASS = tw(
  "grid size-24 shrink-0 place-items-center rounded-full bg-neutral-900",
);

const CURRENT_ICON_CLASS = tw("text-7xl");

const ROW_ICON_BADGE_CLASS = tw(
  "grid size-7 shrink-0 place-items-center rounded-full bg-neutral-900",
);

const ROW_ICON_CLASS = tw("text-xl");

/* アプリがロケールを未設定のとき getLocale() は例外を投げる。そのときは Intl の既定
   (端末のロケール) に任せる。 */
function resolveLocale(): string | undefined {
  const activeLocale = getLocale("");
  return activeLocale.length > 0 ? activeLocale : undefined;
}

function createFormatters(locale: string | undefined): WeatherFormatters {
  return {
    coordinates: new Intl.NumberFormat(locale, { maximumFractionDigits: 4 }),
    dateTime: new Intl.DateTimeFormat(locale, {
      dateStyle: "medium",
      timeStyle: "short",
    }),
    hour: new Intl.DateTimeFormat(locale, { hour: "numeric" }),
    humidity: new Intl.NumberFormat(locale, {
      maximumFractionDigits: 0,
      style: "unit",
      unit: "percent",
      unitDisplay: "short",
    }),
    precipitation: new Intl.NumberFormat(locale, {
      maximumFractionDigits: 1,
      style: "unit",
      unit: "millimeter",
      unitDisplay: "narrow",
    }),
    temperature: new Intl.NumberFormat(locale, {
      maximumFractionDigits: 1,
      style: "unit",
      unit: "celsius",
      unitDisplay: "short",
    }),
  };
}

function pickWeatherIcon(weatherCode: number, isDay: boolean): string {
  const icon = WEATHER_ICONS[weatherCode] ?? UNKNOWN_WEATHER_ICON;
  return isDay ? icon.day : icon.night;
}

function pickWeatherLabel(weatherCode: number): string {
  return WEATHER_CODE_LABELS[weatherCode] ?? messages.unknownWeather;
}

function findHourContaining(forecast: Forecast, time: number) {
  return forecast.hourly.filter((hour) => hour.time <= time).at(-1);
}

/* meteocons は明るい色で描かれるため、暗い円の上に置く。 */
function WeatherIconBadge(props: WeatherIconBadgeProps): JSXOutput {
  return (
    <span class={props.badgeClass}>
      <span
        class={cn(
          props.iconClass,
          pickWeatherIcon(props.weatherCode, props.isDay),
        )}
      />
    </span>
  );
}

function WeatherTerm(props: WeatherTermProps): JSXOutput {
  return (
    <>
      <dt class="text-neutral-600">{props.label}</dt>
      <dd>{props.children}</dd>
    </>
  );
}

export function WeatherView(props: WeatherViewProps): JSXOutput {
  const formatters = createFormatters(resolveLocale());
  const { current } = props.forecast;
  const currentHour = findHourContaining(props.forecast, current.time);

  return (
    <div class="grid gap-4">
      <section class="border border-neutral-900 bg-white">
        <h2 class="border-b border-neutral-900 p-4 text-sm font-semibold">
          {messages.current}
        </h2>
        <div class="grid gap-6 p-4 sm:grid-cols-[auto_1fr] sm:items-center">
          <p class="flex items-center gap-4 text-5xl tabular-nums">
            {currentHour && (
              <WeatherIconBadge
                badgeClass={CURRENT_ICON_BADGE_CLASS}
                iconClass={CURRENT_ICON_CLASS}
                isDay={current.isDay}
                weatherCode={currentHour.weatherCode}
              />
            )}
            <span>{formatters.temperature.format(current.temperatureCelsius)}</span>
          </p>
          <dl class="grid gap-2 text-sm sm:grid-cols-[auto_1fr] sm:gap-x-6">
            {currentHour && (
              <WeatherTerm label={messages.weather}>
                {pickWeatherLabel(currentHour.weatherCode)}
              </WeatherTerm>
            )}
            <WeatherTerm label={messages.observedAt}>
              {formatters.dateTime.format(current.time)}
            </WeatherTerm>
            <WeatherTerm label={messages.humidity}>
              {formatters.humidity.format(current.humidityPercent)}
            </WeatherTerm>
            <WeatherTerm label={messages.precipitation}>
              {formatters.precipitation.format(current.precipitationMillimeters)}
            </WeatherTerm>
            <WeatherTerm label={messages.latitude}>
              {formatters.coordinates.format(props.forecast.latitude)}
            </WeatherTerm>
            <WeatherTerm label={messages.longitude}>
              {formatters.coordinates.format(props.forecast.longitude)}
            </WeatherTerm>
          </dl>
        </div>
      </section>
      <section class="border border-neutral-900 bg-white">
        <h2 class="border-b border-neutral-900 p-4 text-sm font-semibold">
          {messages.hourly}
        </h2>
        <table class="w-full text-sm tabular-nums">
          <thead>
            <tr class="border-b border-neutral-900 text-left">
              <th scope="col" class="p-3 font-semibold">
                {messages.time}
              </th>
              <th scope="col" class="p-3 font-semibold">
                {messages.weather}
              </th>
              <th scope="col" class="p-3 text-right font-semibold">
                {messages.temperature}
              </th>
            </tr>
          </thead>
          <tbody>
            {props.forecast.hourly.map((hour) => (
              <tr key={hour.time} class="border-b border-neutral-200 last:border-b-0">
                <th scope="row" class="p-3 text-left font-normal">
                  {formatters.hour.format(hour.time)}
                </th>
                <td class="p-3">
                  <span class="flex items-center gap-2">
                    <WeatherIconBadge
                      badgeClass={ROW_ICON_BADGE_CLASS}
                      iconClass={ROW_ICON_CLASS}
                      isDay={hour.isDay}
                      weatherCode={hour.weatherCode}
                    />
                    <span>{pickWeatherLabel(hour.weatherCode)}</span>
                  </span>
                </td>
                <td class="p-3 text-right">
                  {formatters.temperature.format(hour.temperatureCelsius)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>
    </div>
  );
}
