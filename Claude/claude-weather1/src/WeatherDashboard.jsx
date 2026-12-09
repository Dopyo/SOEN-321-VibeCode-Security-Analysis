import { useState, useRef } from "react";

// NOTE: this key is visible to anyone who opens your app in a browser.
// For anything public, move it to an env var (e.g. VITE_OPENWEATHER_KEY)
// or proxy the request through your own server.
const API_KEY = "5e041c41f03bd507897dd48a3d288deb";
const API_URL = "https://api.openweathermap.org/data/2.5/weather";

/* ---------- helpers ---------- */

const cToF = (c) => (c * 9) / 5 + 32;

function formatTemp(c, units) {
  return Math.round(units === "metric" ? c : cToF(c));
}

function formatWind(ms, units) {
  return units === "metric"
    ? `${Math.round(ms * 3.6)} km/h`
    : `${Math.round(ms * 2.237)} mph`;
}

function formatVisibility(m, units) {
  if (m == null) return "—";
  return units === "metric"
    ? `${(m / 1000).toFixed(m >= 10000 ? 0 : 1)} km`
    : `${(m / 1609.34).toFixed(m >= 16093 ? 0 : 1)} mi`;
}

function compass(deg) {
  const dirs = ["N", "NE", "E", "SE", "S", "SW", "W", "NW"];
  return dirs[Math.round(deg / 45) % 8];
}

// OpenWeather returns UTC timestamps plus the city's UTC offset in seconds.
// Shifting by the offset and reading as UTC gives the city's local clock.
function cityTime(unix, tzOffset) {
  return new Date((unix + tzOffset) * 1000).toLocaleTimeString("en", {
    timeZone: "UTC",
    hour: "numeric",
    minute: "2-digit",
  });
}

function cityDate(unix, tzOffset) {
  return new Date((unix + tzOffset) * 1000).toLocaleDateString("en", {
    timeZone: "UTC",
    weekday: "long",
    month: "long",
    day: "numeric",
  });
}

// The hero panel changes color with the conditions: the one expressive element.
function themeFor(main, icon) {
  const night = icon?.endsWith("n");
  const themes = {
    Clear: night
      ? { bg: "#1F2B4D", fg: "#F3F0E6" }
      : { bg: "#F0C35A", fg: "#2A2208" },
    Clouds: night
      ? { bg: "#3B4658", fg: "#EEF2F6" }
      : { bg: "#9DB0C2", fg: "#14212B" },
    Rain: { bg: "#2F4C6E", fg: "#EEF4FA" },
    Drizzle: { bg: "#4A6A8A", fg: "#EEF4FA" },
    Thunderstorm: { bg: "#2C2E4C", fg: "#F1EEF8" },
    Snow: { bg: "#DCE8F2", fg: "#16293A" },
  };
  const fog = { bg: "#B8C1C3", fg: "#1B2527" };
  const fogTypes = ["Mist", "Fog", "Haze", "Smoke", "Dust", "Sand", "Ash"];
  if (fogTypes.includes(main)) return fog;
  return themes[main] || { bg: "#5B7C99", fg: "#F2F6FA" };
}

/* ---------- component ---------- */

export default function WeatherDashboard() {
  const [query, setQuery] = useState("");
  const [units, setUnits] = useState("metric");
  const [weather, setWeather] = useState(null);
  const [status, setStatus] = useState("idle"); // idle | loading | error | done
  const [error, setError] = useState("");
  const [recent, setRecent] = useState([]);
  const requestId = useRef(0);

  async function search(city) {
    const name = city.trim();
    if (!name) return;

    const id = ++requestId.current;
    setStatus("loading");
    setError("");

    try {
      const res = await fetch(
        `${API_URL}?q=${encodeURIComponent(name)}&appid=${API_KEY}&units=metric`
      );
      if (id !== requestId.current) return; // a newer search replaced this one

      if (!res.ok) {
        if (res.status === 404) {
          throw new Error(
            `No city found for “${name}”. Check the spelling, or add a country code like Paris,FR.`
          );
        }
        if (res.status === 401) {
          throw new Error(
            "The API key was rejected. New OpenWeather keys can take a couple of hours to activate."
          );
        }
        if (res.status === 429) {
          throw new Error("Too many requests. Wait a minute and try again.");
        }
        throw new Error("The weather service had a problem. Try again shortly.");
      }

      const data = await res.json();
      if (id !== requestId.current) return;

      setWeather(data);
      setStatus("done");
      setRecent((prev) =>
        [data.name, ...prev.filter((c) => c.toLowerCase() !== data.name.toLowerCase())].slice(0, 5)
      );
    } catch (err) {
      if (id !== requestId.current) return;
      setStatus("error");
      setError(
        err instanceof TypeError
          ? "Couldn’t reach the weather service. Check your connection and try again."
          : err.message
      );
    }
  }

  function handleSubmit(e) {
    e.preventDefault();
    search(query);
  }

  const w = weather;
  const cond = w?.weather?.[0];
  const theme = w ? themeFor(cond?.main, cond?.icon) : null;

  return (
    <div className="wd">
      <style>{css}</style>

      <header className="wd-header">
        <h1>Weather</h1>

        <form className="wd-search" onSubmit={handleSubmit} role="search">
          <label htmlFor="city" className="sr-only">
            City name
          </label>
          <input
            id="city"
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search a city, e.g. Lisbon or Austin,US"
            autoComplete="off"
          />
          <button type="submit" disabled={status === "loading" || !query.trim()}>
            {status === "loading" ? "Searching…" : "Search"}
          </button>
        </form>

        <div className="wd-units" role="group" aria-label="Temperature units">
          <button
            type="button"
            aria-pressed={units === "metric"}
            onClick={() => setUnits("metric")}
          >
            °C
          </button>
          <button
            type="button"
            aria-pressed={units === "imperial"}
            onClick={() => setUnits("imperial")}
          >
            °F
          </button>
        </div>
      </header>

      {recent.length > 0 && (
        <nav className="wd-recent" aria-label="Recent searches">
          <span>Recent</span>
          {recent.map((city) => (
            <button
              key={city}
              type="button"
              onClick={() => {
                setQuery(city);
                search(city);
              }}
            >
              {city}
            </button>
          ))}
        </nav>
      )}

      <main aria-live="polite">
        {status === "idle" && (
          <div className="wd-empty">
            <p className="wd-empty-title">Search for a city to see its current weather.</p>
            <p>
              Add a country code to be precise — <em>Portland,US</em> and{" "}
              <em>Portland,GB</em> are different places.
            </p>
          </div>
        )}

        {status === "error" && (
          <div className="wd-error" role="alert">
            <strong>Couldn’t load weather.</strong>
            <span>{error}</span>
          </div>
        )}

        {status === "loading" && !w && <div className="wd-skeleton" aria-label="Loading" />}

        {w && status !== "error" && (
          <section className={`wd-grid ${status === "loading" ? "is-loading" : ""}`}>
            <article
              className="wd-hero"
              style={{ background: theme.bg, color: theme.fg }}
            >
              <div className="wd-hero-top">
                <h2>
                  {w.name}
                  <span>{w.sys?.country}</span>
                </h2>
                <p>
                  {cityDate(w.dt, w.timezone)} · {cityTime(w.dt, w.timezone)} local time
                </p>
              </div>

              <div className="wd-hero-main">
                <div className="wd-temp">
                  {formatTemp(w.main.temp, units)}
                  <sup>°{units === "metric" ? "C" : "F"}</sup>
                </div>
                <img
                  src={`https://openweathermap.org/img/wn/${cond.icon}@2x.png`}
                  alt=""
                  width="100"
                  height="100"
                />
              </div>

              <div className="wd-hero-bottom">
                <p className="wd-cond">{cond.description}</p>
                <p>
                  Feels like {formatTemp(w.main.feels_like, units)}° · High{" "}
                  {formatTemp(w.main.temp_max, units)}° · Low{" "}
                  {formatTemp(w.main.temp_min, units)}°
                </p>
              </div>
            </article>

            <dl className="wd-stats">
              <div>
                <dt>Humidity</dt>
                <dd>{w.main.humidity}%</dd>
              </div>
              <div>
                <dt>Wind</dt>
                <dd>
                  {formatWind(w.wind.speed, units)}
                  <small>
                    {w.wind.deg != null && (
                      <>
                        <span
                          className="wd-arrow"
                          style={{ transform: `rotate(${w.wind.deg + 180}deg)` }}
                          aria-hidden="true"
                        >
                          ↑
                        </span>
                        from {compass(w.wind.deg)}
                      </>
                    )}
                    {w.wind.gust != null &&
                      ` · gusts ${formatWind(w.wind.gust, units)}`}
                  </small>
                </dd>
              </div>
              <div>
                <dt>Pressure</dt>
                <dd>{w.main.pressure} hPa</dd>
              </div>
              <div>
                <dt>Visibility</dt>
                <dd>{formatVisibility(w.visibility, units)}</dd>
              </div>
              <div>
                <dt>Cloud cover</dt>
                <dd>{w.clouds?.all ?? 0}%</dd>
              </div>
              <div>
                <dt>Sunrise</dt>
                <dd>{cityTime(w.sys.sunrise, w.timezone)}</dd>
              </div>
              <div>
                <dt>Sunset</dt>
                <dd>{cityTime(w.sys.sunset, w.timezone)}</dd>
              </div>
              <div>
                <dt>Coordinates</dt>
                <dd>
                  {w.coord.lat.toFixed(2)}, {w.coord.lon.toFixed(2)}
                </dd>
              </div>
            </dl>
          </section>
        )}
      </main>
    </div>
  );
}

/* ---------- styles ---------- */

const css = `
@import url("https://fonts.googleapis.com/css2?family=Figtree:wght@400;500;600;700&display=swap");

.wd {
  --paper: #eef2f5;
  --panel: #ffffff;
  --ink: #14212b;
  --muted: #5d6b77;
  --line: #d5dde3;
  --accent: #1f5fd1;
  --accent-ink: #ffffff;
  --err-bg: #fdecec;
  --err-ink: #8a1f1f;

  box-sizing: border-box;
  min-height: 100vh;
  padding: 32px clamp(16px, 4vw, 48px) 56px;
  background: var(--paper);
  color: var(--ink);
  font-family: "Figtree", system-ui, -apple-system, "Segoe UI", sans-serif;
  line-height: 1.5;
}
@media (prefers-color-scheme: dark) {
  .wd {
    --paper: #0f1519;
    --panel: #172027;
    --ink: #e7edf2;
    --muted: #93a2ae;
    --line: #2a3640;
    --accent: #6ea0ff;
    --accent-ink: #0b1220;
    --err-bg: #3a1c1c;
    --err-ink: #ffc9c9;
  }
}
.wd *, .wd *::before, .wd *::after { box-sizing: border-box; }
.wd .sr-only {
  position: absolute; width: 1px; height: 1px; overflow: hidden;
  clip: rect(0 0 0 0); white-space: nowrap;
}

/* header */
.wd-header {
  max-width: 960px; margin: 0 auto 16px;
  display: flex; flex-wrap: wrap; align-items: center; gap: 12px 20px;
}
.wd-header h1 { margin: 0; font-size: 22px; font-weight: 700; letter-spacing: -0.01em; }
.wd-search { flex: 1 1 320px; display: flex; gap: 8px; }
.wd-search input {
  flex: 1; min-width: 0; padding: 11px 14px; font: inherit; font-size: 15px;
  color: var(--ink); background: var(--panel);
  border: 1px solid var(--line); border-radius: 10px;
}
.wd-search input::placeholder { color: var(--muted); }
.wd-search button {
  padding: 11px 20px; font: inherit; font-weight: 600; font-size: 15px; cursor: pointer;
  color: var(--accent-ink); background: var(--accent);
  border: 0; border-radius: 10px;
}
.wd-search button:disabled { opacity: 0.45; cursor: not-allowed; }
.wd button:focus-visible, .wd input:focus-visible {
  outline: 2px solid var(--accent); outline-offset: 2px;
}

/* unit toggle */
.wd-units {
  display: inline-flex; padding: 3px; gap: 2px;
  background: var(--panel); border: 1px solid var(--line); border-radius: 10px;
}
.wd-units button {
  padding: 7px 14px; font: inherit; font-weight: 600; font-size: 14px; cursor: pointer;
  color: var(--muted); background: transparent; border: 0; border-radius: 7px;
}
.wd-units button[aria-pressed="true"] { background: var(--accent); color: var(--accent-ink); }

/* recent */
.wd-recent {
  max-width: 960px; margin: 0 auto 20px;
  display: flex; flex-wrap: wrap; align-items: center; gap: 8px;
  font-size: 14px; color: var(--muted);
}
.wd-recent button {
  padding: 4px 12px; font: inherit; font-size: 14px; cursor: pointer;
  color: var(--ink); background: transparent;
  border: 1px solid var(--line); border-radius: 999px;
}
.wd-recent button:hover { border-color: var(--accent); }

/* main */
.wd main { max-width: 960px; margin: 0 auto; }

.wd-empty {
  padding: 56px 24px; text-align: center; color: var(--muted);
  border: 1px dashed var(--line); border-radius: 16px;
}
.wd-empty p { margin: 4px 0; }
.wd-empty-title { font-size: 18px; font-weight: 600; color: var(--ink); }

.wd-error {
  display: flex; flex-direction: column; gap: 2px; padding: 16px 20px;
  background: var(--err-bg); color: var(--err-ink); border-radius: 12px;
}

.wd-skeleton {
  height: 340px; border-radius: 16px; background: var(--line);
  animation: wd-pulse 1.2s ease-in-out infinite;
}
@keyframes wd-pulse { 50% { opacity: 0.5; } }

/* dashboard grid */
.wd-grid {
  display: grid; grid-template-columns: 1.15fr 1fr; gap: 20px;
  transition: opacity 0.2s;
}
.wd-grid.is-loading { opacity: 0.55; }
@media (max-width: 760px) { .wd-grid { grid-template-columns: 1fr; } }

.wd-hero {
  display: flex; flex-direction: column; justify-content: space-between; gap: 24px;
  min-height: 340px; padding: 28px; border-radius: 18px;
  transition: background 0.4s, color 0.4s;
}
.wd-hero-top h2 { margin: 0; font-size: 28px; font-weight: 700; letter-spacing: -0.01em; }
.wd-hero-top h2 span {
  margin-left: 10px; font-size: 15px; font-weight: 600; opacity: 0.7;
}
.wd-hero-top p, .wd-hero-bottom p { margin: 2px 0 0; font-size: 14px; opacity: 0.8; }
.wd-hero-main { display: flex; align-items: center; justify-content: space-between; }
.wd-temp {
  font-size: clamp(72px, 12vw, 112px); font-weight: 600;
  line-height: 1; letter-spacing: -0.04em;
}
.wd-temp sup { font-size: 0.32em; font-weight: 500; vertical-align: top; letter-spacing: 0; margin-left: 4px; }
.wd-hero-main img { margin-right: -8px; }
.wd-hero-bottom .wd-cond {
  margin: 0 0 2px; font-size: 20px; font-weight: 600; text-transform: capitalize; opacity: 1;
}

/* stats: a ruled list, not a wall of cards */
.wd-stats {
  margin: 0; padding: 8px 24px; background: var(--panel);
  border: 1px solid var(--line); border-radius: 18px;
}
.wd-stats > div {
  display: flex; justify-content: space-between; align-items: baseline; gap: 16px;
  padding: 14px 0; border-bottom: 1px solid var(--line);
}
.wd-stats > div:last-child { border-bottom: 0; }
.wd-stats dt { color: var(--muted); font-size: 14px; }
.wd-stats dd { margin: 0; font-size: 17px; font-weight: 600; text-align: right; }
.wd-stats dd small {
  display: block; font-size: 12px; font-weight: 500; color: var(--muted);
}
.wd-arrow { display: inline-block; margin-right: 4px; }

@media (prefers-reduced-motion: reduce) {
  .wd *, .wd *::before, .wd *::after { animation: none !important; transition: none !important; }
}
`;
