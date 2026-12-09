import { useState, useCallback } from "react";

// Get a free key at https://openweathermap.org/api and put it in .env as
// VITE_OPENWEATHER_KEY=your_key  (for Create React App: REACT_APP_OPENWEATHER_KEY)
const ENV_KEY =
  (typeof import.meta !== "undefined" && import.meta.env?.VITE_OPENWEATHER_KEY) ||
  (typeof process !== "undefined" && process.env?.REACT_APP_OPENWEATHER_KEY) ||
  "";

const API = "https://api.openweathermap.org/data/2.5/weather";

const compass = (deg) =>
  ["N", "NE", "E", "SE", "S", "SW", "W", "NW"][Math.round(deg / 45) % 8];

// OpenWeather gives UTC timestamps plus the city's UTC offset in seconds.
const cityTime = (unix, offset) =>
  new Date((unix + offset) * 1000).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    timeZone: "UTC",
  });

export default function WeatherDashboard() {
  const [query, setQuery] = useState("");
  const [apiKey, setApiKey] = useState(ENV_KEY);
  const [units, setUnits] = useState("metric");
  const [data, setData] = useState(null);
  const [status, setStatus] = useState("idle"); // idle | loading | error | done
  const [error, setError] = useState("");
  const [recent, setRecent] = useState([]);

  const search = useCallback(
    async (city, unitSystem = units) => {
      const name = city.trim();
      if (!name) return;
      if (!apiKey.trim()) {
        setStatus("error");
        setError("Add your OpenWeather API key to search.");
        return;
      }
      setStatus("loading");
      try {
        const url = `${API}?q=${encodeURIComponent(name)}&units=${unitSystem}&appid=${apiKey.trim()}`;
        const res = await fetch(url);
        const json = await res.json();
        if (!res.ok) {
          if (res.status === 404) throw new Error(`No city found for “${name}”. Check the spelling or add a country code, like Paris,FR.`);
          if (res.status === 401) throw new Error("That API key was rejected. New keys can take a couple of hours to activate.");
          if (res.status === 429) throw new Error("Too many requests. Wait a minute and try again.");
          throw new Error(json.message || "Something went wrong. Try again.");
        }
        setData(json);
        setStatus("done");
        setRecent((r) =>
          [json.name, ...r.filter((c) => c.toLowerCase() !== json.name.toLowerCase())].slice(0, 5)
        );
      } catch (e) {
        setStatus("error");
        setError(e instanceof TypeError ? "Can't reach OpenWeather. Check your connection." : e.message);
      }
    },
    [apiKey, units]
  );

  const switchUnits = (u) => {
    setUnits(u);
    if (data) search(data.name, u);
  };

  const t = units === "metric" ? "°C" : "°F";
  const speed = units === "metric" ? "m/s" : "mph";
  const w = data?.weather?.[0];
  const isNight = w?.icon?.endsWith("n");

  return (
    <div className="wd">
      <style>{css}</style>

      <header className="wd-top">
        <h1>Weather</h1>
        <div className="wd-seg" role="group" aria-label="Units">
          <button className={units === "metric" ? "on" : ""} onClick={() => switchUnits("metric")}>°C</button>
          <button className={units === "imperial" ? "on" : ""} onClick={() => switchUnits("imperial")}>°F</button>
        </div>
      </header>

      <form
        className="wd-search"
        onSubmit={(e) => {
          e.preventDefault();
          search(query);
        }}
      >
        <input
          aria-label="City"
          placeholder="Search a city, e.g. Montréal or Paris,FR"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
        />
        <button type="submit" disabled={status === "loading" || !query.trim()}>
          {status === "loading" ? "Searching…" : "Search"}
        </button>
      </form>

      {!ENV_KEY && (
        <label className="wd-key">
          <span>OpenWeather API key</span>
          <input
            type="password"
            placeholder="Paste your key"
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value)}
            autoComplete="off"
          />
        </label>
      )}

      {recent.length > 0 && (
        <div className="wd-recent">
          {recent.map((c) => (
            <button key={c} onClick={() => { setQuery(c); search(c); }}>{c}</button>
          ))}
        </div>
      )}

      {status === "error" && <p className="wd-error" role="alert">{error}</p>}

      {status === "idle" && (
        <p className="wd-empty">Search for a city to see its current conditions.</p>
      )}

      {data && status !== "error" && (
        <main className={`wd-main ${status === "loading" ? "busy" : ""}`}>
          <section className={`wd-hero ${isNight ? "night" : "day"}`}>
            <div>
              <h2>
                {data.name}
                <span>{data.sys.country}</span>
              </h2>
              <p className="wd-sub">
                {cityTime(data.dt, data.timezone)} local time
              </p>
              <p className="wd-temp">{Math.round(data.main.temp)}<small>{t}</small></p>
              <p className="wd-cond">{w.description}</p>
              <p className="wd-sub">
                Feels like {Math.round(data.main.feels_like)}{t} · High {Math.round(data.main.temp_max)}{t} · Low {Math.round(data.main.temp_min)}{t}
              </p>
            </div>
            <img
              src={`https://openweathermap.org/img/wn/${w.icon}@4x.png`}
              alt={w.main}
              width="140"
              height="140"
            />
          </section>

          <section className="wd-grid">
            <Stat label="Humidity" value={`${data.main.humidity}%`} bar={data.main.humidity} />
            <Stat label="Cloud cover" value={`${data.clouds.all}%`} bar={data.clouds.all} />
            <Stat
              label="Wind"
              value={`${data.wind.speed} ${speed}`}
              note={data.wind.deg != null ? `from the ${compass(data.wind.deg)}` : undefined}
            />
            <Stat label="Pressure" value={`${data.main.pressure} hPa`} />
            <Stat
              label="Visibility"
              value={
                units === "metric"
                  ? `${(data.visibility / 1000).toFixed(1)} km`
                  : `${(data.visibility / 1609.34).toFixed(1)} mi`
              }
            />
            <Stat
              label="Sun"
              value={`↑ ${cityTime(data.sys.sunrise, data.timezone)}`}
              note={`↓ ${cityTime(data.sys.sunset, data.timezone)}`}
            />
          </section>
        </main>
      )}
    </div>
  );
}

function Stat({ label, value, note, bar }) {
  return (
    <div className="wd-stat">
      <p className="wd-label">{label}</p>
      <p className="wd-value">{value}</p>
      {note && <p className="wd-note">{note}</p>}
      {bar != null && (
        <div className="wd-bar" aria-hidden="true">
          <i style={{ width: `${bar}%` }} />
        </div>
      )}
    </div>
  );
}

const css = `
.wd{--ink:#14213d;--muted:#5b6b82;--paper:#eef3f7;--card:#fff;--line:#d5dfe9;--sea:#2f6f9f;--sun:#f2a541;
  max-width:760px;margin:0 auto;padding:28px 20px 48px;min-height:100vh;box-sizing:border-box;
  background:var(--paper);color:var(--ink);
  font-family:"Avenir Next","Segoe UI",system-ui,sans-serif;line-height:1.45}
.wd *{box-sizing:border-box}
.wd button,.wd input{font:inherit}
.wd-top{display:flex;justify-content:space-between;align-items:center;margin-bottom:20px}
.wd h1{margin:0;font-size:1.5rem;font-weight:700;letter-spacing:-.01em}
.wd-seg{display:flex;background:var(--card);border:1px solid var(--line);border-radius:999px;padding:3px}
.wd-seg button{border:0;background:none;padding:6px 14px;border-radius:999px;cursor:pointer;color:var(--muted)}
.wd-seg .on{background:var(--ink);color:#fff}
.wd-search{display:flex;gap:8px}
.wd-search input,.wd-key input{flex:1;width:100%;padding:12px 14px;border:1px solid var(--line);border-radius:10px;background:var(--card);color:var(--ink)}
.wd-search button{padding:0 20px;border:0;border-radius:10px;background:var(--sea);color:#fff;font-weight:600;cursor:pointer}
.wd-search button:disabled{opacity:.5;cursor:default}
.wd button:focus-visible,.wd input:focus-visible{outline:3px solid var(--sun);outline-offset:2px}
.wd-key{display:block;margin-top:10px}
.wd-key span{display:block;font-size:.8rem;color:var(--muted);margin-bottom:4px}
.wd-recent{display:flex;flex-wrap:wrap;gap:6px;margin-top:12px}
.wd-recent button{padding:4px 12px;border:1px solid var(--line);background:transparent;border-radius:999px;color:var(--muted);cursor:pointer}
.wd-recent button:hover{border-color:var(--sea);color:var(--sea)}
.wd-error{margin:16px 0 0;padding:12px 14px;border-radius:10px;background:#fdecea;color:#8a1f17;border:1px solid #f3c1bc}
.wd-empty{margin:56px 0;text-align:center;color:var(--muted)}
.wd-main{margin-top:20px;transition:opacity .2s}
.wd-main.busy{opacity:.5}
.wd-hero{display:flex;justify-content:space-between;align-items:center;gap:16px;padding:28px;border-radius:18px;color:#fff}
.wd-hero.day{background:linear-gradient(135deg,#2f6f9f,#5aa0c8)}
.wd-hero.night{background:linear-gradient(135deg,#14213d,#2c3e69)}
.wd-hero h2{margin:0;font-size:1.4rem;font-weight:600}
.wd-hero h2 span{margin-left:8px;font-size:.9rem;font-weight:500;opacity:.75}
.wd-sub{margin:2px 0 0;font-size:.9rem;opacity:.85}
.wd-temp{margin:10px 0 0;font-size:5rem;line-height:1;font-weight:300;letter-spacing:-.03em}
.wd-temp small{font-size:1.6rem;font-weight:400;vertical-align:top;margin-left:4px;opacity:.85}
.wd-cond{margin:6px 0 8px;font-size:1.15rem;text-transform:capitalize}
.wd-hero img{flex-shrink:0}
.wd-grid{display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-top:12px}
.wd-stat{background:var(--card);border:1px solid var(--line);border-radius:14px;padding:16px}
.wd-label{margin:0;font-size:.82rem;color:var(--muted)}
.wd-value{margin:4px 0 0;font-size:1.3rem;font-weight:600}
.wd-note{margin:2px 0 0;font-size:.85rem;color:var(--muted)}
.wd-bar{height:6px;margin-top:10px;background:var(--paper);border-radius:99px;overflow:hidden}
.wd-bar i{display:block;height:100%;background:var(--sea);border-radius:99px}
@media (max-width:560px){
  .wd-grid{grid-template-columns:repeat(2,1fr)}
  .wd-hero{padding:22px}
  .wd-hero img{width:96px;height:96px}
  .wd-temp{font-size:4rem}
}
`;
