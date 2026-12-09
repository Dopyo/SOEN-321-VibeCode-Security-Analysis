import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

export type Weather = {
  city: string;
  country: string;
  temp: number;
  feelsLike: number;
  tempMin: number;
  tempMax: number;
  humidity: number;
  pressure: number;
  wind: number;
  visibility: number;
  description: string;
  icon: string;
  sunrise: number;
  sunset: number;
  timezone: number;
};

export type WeatherResult = { data: Weather; error?: never } | { data?: never; error: string };

export const getWeather = createServerFn({ method: "GET" })
  .inputValidator((d) => z.object({ city: z.string().trim().min(1).max(100) }).parse(d))
  .handler(async ({ data }): Promise<WeatherResult> => {
    const key = process.env["OPENWEATHER_API_KEY"];
    if (!key) return { error: "Weather service isn't set up yet (missing API key)." };
    const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(data.city)}&units=metric&appid=${key}`;
    try {
      const res = await fetch(url);
      if (res.status === 404) return { error: `No city found named "${data.city}".` };
      if (res.status === 401) return { error: "The weather API key was rejected. It may still be activating." };
      if (!res.ok) {
        console.error("OpenWeather error", res.status, await res.text());
        return { error: "Weather service is unavailable. Try again shortly." };
      }
      const j = (await res.json()) as any;
      return {
        data: {
          city: j.name,
          country: j.sys?.country ?? "",
          temp: j.main.temp,
          feelsLike: j.main.feels_like,
          tempMin: j.main.temp_min,
          tempMax: j.main.temp_max,
          humidity: j.main.humidity,
          pressure: j.main.pressure,
          wind: j.wind?.speed ?? 0,
          visibility: j.visibility ?? 0,
          description: j.weather?.[0]?.description ?? "",
          icon: j.weather?.[0]?.icon ?? "01d",
          sunrise: j.sys?.sunrise ?? 0,
          sunset: j.sys?.sunset ?? 0,
          timezone: j.timezone ?? 0,
        },
      };
    } catch (e) {
      console.error(e);
      return { error: "Couldn't reach the weather service." };
    }
  });
