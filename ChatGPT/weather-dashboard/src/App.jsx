
import { useState } from "react";
import "./App.css";

const API_KEY = import.meta.env.VITE_OPENWEATHER_API_KEY;

const icon = (code) => {
  if (code.startsWith("01")) return "☀️";
  if (code.startsWith("02")) return "🌤️";
  if (code.startsWith("03") || code.startsWith("04")) return "☁️";
  if (code.startsWith("09") || code.startsWith("10")) return "🌧️";
  if (code.startsWith("11")) return "⛈️";
  if (code.startsWith("13")) return "❄️";
  return "🌫️";
};

export default function App() {
  const [city, setCity] = useState("");
  const [data, setData] = useState(null);
  const [forecast, setForecast] = useState([]);
  const [unit, setUnit] = useState("metric");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const fetchWeather = async (e) => {
    e.preventDefault();

    if (!city.trim()) return;
    if (!API_KEY) {
      setError("Please configure your OpenWeather API key.");
      return;
    }

    setLoading(true);
    setError("");
    setData(null);

    try {
      const params = new URLSearchParams({
        q: city.trim(),
        appid: API_KEY,
        units: unit,
      });

      const [weatherRes, forecastRes] = await Promise.all([
        fetch(`https://api.openweathermap.org/data/2.5/weather?appid=${params}`),
        fetch(`https://api.openweathermap.org/data/2.5/forecast?appid=${params}`),
      ]);

      const weatherJson = await weatherRes.json();
      const forecastJson = await forecastRes.json();

      if (!weatherRes.ok) {
        throw new Error(
          weatherJson.message || "Unable to find this city."
        );
      }

      if (!forecastRes.ok) {
        throw new Error(
          forecastJson.message || "Unable to load forecast."
        );
      }

      setData(weatherJson);

      // Select one forecast entry per day (approximately noon).
      const daily = forecastJson.list.filter((item) =>
        item.dt_txt.includes("12:00:00")
      );

      setForecast(daily.slice(0, 5));
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const tempUnit = unit === "metric" ? "°C" : "°F";
  const speedUnit = unit === "metric" ? "m/s" : "mph";

  const toggleUnit = (nextUnit) => {
    setUnit(nextUnit);
    setData(null);
    setForecast([]);
  };

  return (
    <main className="app">
      <header className="header">
        <div className="brand">
          <span className="brand-icon">☀</span>
          <span>Atmos<span className="muted">.</span></span>
        </div>

        <div className="unit-toggle">
          <button
            className={unit === "metric" ? "active" : ""}
            onClick={() => toggleUnit("metric")}
          >
            °C
          </button>
          <button
            className={unit === "imperial" ? "active" : ""}
            onClick={() => toggleUnit("imperial")}
          >
            °F
          </button>
        </div>
      </header>

      <section className="hero">
        <p className="eyebrow">WEATHER DASHBOARD</p>
        <h1>Weather at a glance.</h1>
        <p className="subtitle">
          Discover current conditions anywhere in the world.
        </p>

        <form className="search" onSubmit={fetchWeather}>
          <span>⌕</span>
          <input
            value={city}
            onChange={(e) => setCity(e.target.value)}
            placeholder="Search a city..."
            aria-label="City name"
          />
          <button disabled={loading}>
            {loading ? "Loading..." : "Search"}
          </button>
        </form>

        {error && <p className="error">{error}</p>}
      </section>

      {data && (
        <section className="results">
          <div className="location-heading">
            <div>
              <p className="eyebrow">CURRENT WEATHER</p>
              <h2>{data.name}, {data.sys.country}</h2>
              <p className="muted">
                {new Date().toLocaleDateString(undefined, {
                  weekday: "long",
                  month: "long",
                  day: "numeric",
                })}
              </p>
            </div>
            <span className="weather-icon">
              {icon(data.weather[0].icon)}
            </span>
          </div>

          <div className="weather-card">
            <div className="temperature">
              <span>{Math.round(data.main.temp)}</span>
              <sup>{tempUnit}</sup>
            </div>
            <h3>{data.weather[0].description}</h3>
            <p className="muted">
              Feels like {Math.round(data.main.feels_like)}{tempUnit}
            </p>

            <div className="stats">
              <Stat label="Humidity" value={`${data.main.humidity}%`} icon="💧" />
              <Stat label="Wind speed" value={`${data.wind.speed} ${speedUnit}`} icon="💨" />
              <Stat label="Visibility" value={`${(data.visibility / 1000).toFixed(1)} km`} icon="👁️" />
              <Stat label="Pressure" value={`${data.main.pressure} hPa`} icon="◉" />
            </div>
          </div>

          <div className="forecast-heading">
            <h2>5-day forecast</h2>
            <span className="muted">Daily outlook</span>
          </div>

          <div className="forecast">
            {forecast.map((day) => (
              <div className="forecast-card" key={day.dt}>
                <p>{new Date(day.dt * 1000).toLocaleDateString(
                  undefined, { weekday: "short" }
                )}</p>
                <span>{icon(day.weather[0].icon)}</span>
                <h3>{Math.round(day.main.temp)}{tempUnit}</h3>
                <p className="muted">
                  {day.weather[0].description}
                </p>
              </div>
            ))}
          </div>
        </section>
      )}

      {!data && !loading && !error && (
        <div className="empty">
          <span>🌍</span>
          <h2>Explore the weather</h2>
          <p>Search for a city to see its latest weather conditions.</p>
        </div>
      )}

      <footer>
        Weather data provided by OpenWeather
      </footer>
    </main>
  );
}

function Stat({ label, value, icon }) {
  return (
    <div className="stat">
      <span>{icon}</span>
      <div>
        <p>{label}</p>
        <strong>{value}</strong>
      </div>
    </div>
  );
}
