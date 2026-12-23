import { component$ } from "@qwik.dev/core";

export default component$(() => {
  // 1. 天気を表示するボタンを作成
  // 2. Geolocation API を呼び出して 緯度/経度 を取り出す
  // 3. OpenMeteo APIを呼び出す
  // 4. 表示する
  // 5. 2～4を1時間おきに行う
  /*
import { fetchWeatherApi } from "openmeteo";

const params = {
  latitude: 52.52,
  longitude: 13.41,
  hourly: ["temperature_2m", "weather_code"],
  current: ["is_day", "temperature_2m", "relative_humidity_2m", "precipitation"],
  forecast_days: 1,
  wind_speed_unit: "ms",
};
const url = "https://api.open-meteo.com/v1/forecast";
const responses = await fetchWeatherApi(url, params);

// Process first location. Add a for-loop for multiple locations or weather models
const response = responses[0];

// Attributes for timezone and location
const latitude = response.latitude();
const longitude = response.longitude();
const elevation = response.elevation();
const utcOffsetSeconds = response.utcOffsetSeconds();

console.log(
  `\nCoordinates: ${Math.abs(latitude)}°${latitude < 0 ? 'S' : 'N'} ${Math.abs(longitude)}°${longitude < 0 ? 'W' : 'E'}`,
  `\nElevation: ${elevation}m asl`,
  `\nTimezone difference to GMT+0: ${utcOffsetSeconds}s`,
);

const current = response.current()!;
const hourly = response.hourly()!;

// Note: The order of weather variables in the URL query and the indices below need to match!
const weatherData = {
  current: {
    time: new Date((Number(current.time()) + utcOffsetSeconds) * 1000),
    is_day: current.variables(0)!.value(),
    temperature_2m: current.variables(1)!.value(),
    relative_humidity_2m: current.variables(2)!.value(),
    precipitation: current.variables(3)!.value(),
  },
  hourly: {
    time: Array.from(
      { length: (Number(hourly.timeEnd()) - Number(hourly.time())) / hourly.interval() }, 
      (_ , i) => new Date((Number(hourly.time()) + i * hourly.interval() + utcOffsetSeconds) * 1000)
    ),
    temperature_2m: hourly.variables(0)!.valuesArray(),
    weather_code: hourly.variables(1)!.valuesArray(),
  },
};

// The 'weatherData' object now contains a simple structure, with arrays of datetimes and weather information
console.log(
  `\nCurrent time: ${weatherData.current.time}\n`,
  `\nCurrent is_day: ${weatherData.current.is_day}`,
  `\nCurrent temperature_2m: ${weatherData.current.temperature_2m}`,
  `\nCurrent relative_humidity_2m: ${weatherData.current.relative_humidity_2m}`,
  `\nCurrent precipitation: ${weatherData.current.precipitation}`,
);
console.log("\nHourly data:\n", weatherData.hourly)


  */

  // 再取得中は、Indeterminate Progress Bar

  return (<>
    <button>天気を表示する</button>
  </>)
});