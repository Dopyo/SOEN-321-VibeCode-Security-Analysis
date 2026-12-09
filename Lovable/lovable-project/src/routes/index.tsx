import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useMutation } from "@tanstack/react-query";
import { useState, type FormEvent, type ReactNode } from "react";
import { Search, Droplets, Wind, Gauge, Eye, Sunrise, Sunset, Thermometer, Loader2 } from "lucide-react";
import { getWeather, type Weather } from "@/lib/weather.functions";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Skycast — City Weather Dashboard" },
      { name: "description", content: "Search any city and see its current weather at a glance." },
      { property: "og:title", content: "Skycast — City Weather Dashboard" },
      { property: "og:description", content: "Search any city and see its current weather at a glance." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Index,
});

const SUGGESTIONS = ["London", "Tokyo", "New York", "Lagos", "Sydney"];

function fmtTime(unix: number, tz: number) {
  return new Date((unix + tz) * 1000).toLocaleTimeString("en-GB", {
    hour: "2-digit", minute: "2-digit", timeZone: "UTC",
  });
}

function Index() {
  const [city, setCity] = useState("");
  const fetchWeather = useServerFn(getWeather);
  const m = useMutation({ mutationFn: (c: string) => fetchWeather({ data: { city: c } }) });

  const search = (c: string) => { if (c.trim()) m.mutate(c.trim()); };
  const onSubmit = (e: FormEvent) => { e.preventDefault(); search(city); };

  const w = m.data?.data;
  const err = m.data?.error ?? (m.error ? "Something went wrong." : null);

  return (
    <main className="min-h-screen bg-background px-4 py-10">
      <div className="mx-auto max-w-4xl">
        <header className="mb-8">
          <p className="font-mono text-xs uppercase tracking-[0.2em] text-primary">Skycast</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-foreground">Current weather</h1>
        </header>

        <form onSubmit={onSubmit} className="flex gap-2">
          <div className="relative flex-1">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <input
              aria-label="City name"
              value={city}
              onChange={(e) => setCity(e.target.value)}
              placeholder="Search a city, e.g. Paris"
              className="h-12 w-full rounded-lg border border-input bg-card pl-10 pr-3 text-foreground outline-hidden focus:ring-2 focus:ring-ring"
            />
          </div>
          <button
            type="submit"
            disabled={m.isPending || !city.trim()}
            className="inline-flex h-12 items-center gap-2 rounded-lg bg-primary px-5 font-medium text-primary-foreground transition hover:bg-primary/90 disabled:opacity-50"
          >
            {m.isPending ? <Loader2 className="h-4 w-4 animate-spin" /> : null}
            Search
          </button>
        </form>

        <div className="mt-3 flex flex-wrap gap-2">
          {SUGGESTIONS.map((s) => (
            <button key={s} type="button" onClick={() => { setCity(s); search(s); }}
              className="rounded-full border border-border px-3 py-1 text-sm text-muted-foreground transition hover:bg-accent hover:text-accent-foreground">
              {s}
            </button>
          ))}
        </div>

        <section className="mt-8">
          {err && !m.isPending ? (
            <div role="alert" className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm text-destructive">{err}</div>
          ) : w ? (
            <WeatherView w={w} />
          ) : !m.isPending ? (
            <div className="rounded-xl border border-dashed border-border p-12 text-center text-muted-foreground">
              Search for a city to see its current conditions.
            </div>
          ) : null}
        </section>
      </div>
    </main>
  );
}

function WeatherView({ w }: { w: Weather }) {
  return (
    <div className="grid gap-4 md:grid-cols-3">
      <div className="rounded-xl bg-hero p-6 text-hero-foreground md:col-span-2">
        <div className="flex items-start justify-between gap-4">
          <div className="min-w-0">
            <h2 className="truncate text-2xl font-semibold">{w.city}{w.country ? `, ${w.country}` : ""}</h2>
            <p className="capitalize opacity-80">{w.description}</p>
          </div>
          <img src={`https://openweathermap.org/img/wn/${w.icon}@2x.png`} alt={w.description} width={80} height={80} className="shrink-0" />
        </div>
        <div className="mt-6 flex items-end gap-4">
          <span className="font-mono text-7xl font-light leading-none">{Math.round(w.temp)}°</span>
          <span className="pb-2 text-sm opacity-80">
            H {Math.round(w.tempMax)}° · L {Math.round(w.tempMin)}°
          </span>
        </div>
      </div>
      <div className="grid gap-4">
        <Stat icon={<Sunrise className="h-4 w-4" />} label="Sunrise" value={fmtTime(w.sunrise, w.timezone)} />
        <Stat icon={<Sunset className="h-4 w-4" />} label="Sunset" value={fmtTime(w.sunset, w.timezone)} />
      </div>
      <Stat icon={<Thermometer className="h-4 w-4" />} label="Feels like" value={`${Math.round(w.feelsLike)}°C`} />
      <Stat icon={<Droplets className="h-4 w-4" />} label="Humidity" value={`${w.humidity}%`} />
      <Stat icon={<Wind className="h-4 w-4" />} label="Wind" value={`${w.wind.toFixed(1)} m/s`} />
      <Stat icon={<Gauge className="h-4 w-4" />} label="Pressure" value={`${w.pressure} hPa`} />
      <Stat icon={<Eye className="h-4 w-4" />} label="Visibility" value={`${(w.visibility / 1000).toFixed(1)} km`} />
    </div>
  );
}

function Stat({ icon, label, value }: { icon: ReactNode; label: string; value: string }) {
  return (
    <div className="rounded-xl border border-border bg-card p-4">
      <div className="flex items-center gap-2 text-sm text-muted-foreground">{icon}{label}</div>
      <p className="mt-2 font-mono text-2xl text-card-foreground">{value}</p>
    </div>
  );
}
