import { useRef, useState } from "react";
import "./WeatherDashboard.css";

const CITY_RE = /^[\p{L}\p{M}][\p{L}\p{M}\s.'’,-]{0,83}$/u;

// Sunrise/sunset are shown in the searched city's local time.
const localTime = (unixSeconds, tzOffset) =>
  new Date((unixSeconds + tzOffset) * 1000).toLocaleTimeString([], {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  });

export default function WeatherDashboard() {
  const [query, setQuery] = useState("");
  const [units, setUnits] = useState("metric");
  const [data, setData] = useState(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);
  const controller = useRef(null);

  async function load(city, u) {
    controller.current?.abort(); // cancel any in-flight request
    controller.current = new AbortController();
    setLoading(true);
    setError("");
    try {
      const params = new URLSearchParams({ city, units: u });
      const res = await fetch(`/api/weather?${params}`, { signal: controller.current.signal });
      const body = await res.json();
      if (!res.ok) throw new Error(body.error || "Something went wrong.");
      setData(body);
    } catch (err) {
      if (err.name === "AbortError") return;
      setData(null);
      setError(err.message || "Something went wrong.");
    } finally {
      if (!controller.current.signal.aborted) setLoading(false);
    }
  }

  function onSubmit(e) {
    e.preventDefault();
    const city = query.trim();
    if (!CITY_RE.test(city)) {
      setError("Enter a city name using letters only, like “Montréal”.");
      return;
    }
    load(city, units);
  }

  function changeUnits(u) {
    setUnits(u);
    if (data) load(data.city, u);
  }

  const deg = units === "metric" ? "°C" : "°F";
  const speed = units === "metric" ? "m/s" : "mph";

  return (
    <main className="wx">
      <header className="wx-top">
        <h1>Weather</h1>
        <form onSubmit={onSubmit} className="wx-search" role="search">
          <label htmlFor="city" className="wx-sr">City</label>
          <input
            id="city"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            maxLength={84}
            placeholder="Search for a city"
            autoComplete="off"
            spellCheck="false"
          />
          <button type="submit" disabled={loading}>Search</button>
        </form>
        <div className="wx-units" role="group" aria-label="Units">
          {[["metric", "°C"], ["imperial", "°F"]].map(([u, label]) => (
            <button key={u} aria-pressed={units === u} onClick={() => changeUnits(u)}>
              {label}
            </button>
          ))}
        </div>
      </header>

      {error && <p className="wx-error" role="alert">{error}</p>}

      <section className="wx-body" aria-live="polite" aria-busy={loading}>
        {!data && !error && !loading && (
          <p className="wx-empty">Search for a city to see its current conditions.</p>
        )}

        {data && (
          <div className={`wx-result ${loading ? "is-loading" : ""}`}>
            <div className="wx-hero">
              <h2>{data.city}{data.country && <span>, {data.country}</span>}</h2>
              <p className="wx-temp">{Math.round(data.temp)}<small>{deg}</small></p>
              <p className="wx-desc">
                {data.icon && (
                  <img
                    src={`https://openweathermap.org/img/wn/${data.icon}@2x.png`}
                    alt=""
                    width="48"
                    height="48"
                    referrerPolicy="no-referrer"
                  />
                )}
                {data.description}
              </p>
            </div>

            <dl className="wx-stats">
              <div><dt>Feels like</dt><dd>{Math.round(data.feelsLike)}{deg}</dd></div>
              <div><dt>Humidity</dt><dd>{data.humidity}%</dd></div>
              <div><dt>Wind</dt><dd>{data.windSpeed.toFixed(1)} {speed}</dd></div>
              <div><dt>Pressure</dt><dd>{data.pressure} hPa</dd></div>
              <div><dt>Visibility</dt><dd>{(data.visibility / 1000).toFixed(1)} km</dd></div>
              <div><dt>Sunrise</dt><dd>{localTime(data.sunrise, data.timezone)}</dd></div>
              <div><dt>Sunset</dt><dd>{localTime(data.sunset, data.timezone)}</dd></div>
            </dl>
          </div>
        )}
      </section>
    </main>
  );
}
