// Minimal proxy so the OpenWeather API key never reaches the browser.
// Run: node --env-file=.env server/server.js
import express from "express";
import helmet from "helmet";
import rateLimit from "express-rate-limit";

const KEY = process.env.OPENWEATHER_API_KEY;
if (!KEY) {
  console.error("OPENWEATHER_API_KEY is not set.");
  process.exit(1);
}

const app = express();
app.disable("x-powered-by");
app.use(helmet());
app.use("/api/", rateLimit({ windowMs: 60_000, limit: 30, standardHeaders: true, legacyHeaders: false }));

// Letters (any script), spaces, and . ' ’ , - only; max 84 chars.
const CITY_RE = /^[\p{L}\p{M}][\p{L}\p{M}\s.'’,-]{0,83}$/u;
const UNITS = new Set(["metric", "imperial"]);
const ICON_RE = /^\d{2}[dn]$/;

app.get("/api/weather", async (req, res) => {
  const city = typeof req.query.city === "string" ? req.query.city.trim() : "";
  const units = typeof req.query.units === "string" ? req.query.units : "metric";

  if (!CITY_RE.test(city) || !UNITS.has(units)) {
    return res.status(400).json({ error: "Enter a valid city name." });
  }

  // Fixed host + URLSearchParams encoding: user input can only ever be a query value.
  const url = new URL("https://api.openweathermap.org/data/2.5/weather");
  url.search = new URLSearchParams({ q: city, units, appid: KEY }).toString();

  try {
    const upstream = await fetch(url, { signal: AbortSignal.timeout(5000) });
    if (upstream.status === 404) return res.status(404).json({ error: "City not found." });
    if (!upstream.ok) return res.status(502).json({ error: "Weather service unavailable." });

    const d = await upstream.json();
    const w = d.weather?.[0] ?? {};

    // Forward only the fields the UI needs, with basic type/shape checks.
    res.set("Cache-Control", "private, max-age=60").json({
      city: String(d.name ?? ""),
      country: String(d.sys?.country ?? ""),
      temp: Number(d.main?.temp),
      feelsLike: Number(d.main?.feels_like),
      humidity: Number(d.main?.humidity),
      pressure: Number(d.main?.pressure),
      windSpeed: Number(d.wind?.speed),
      visibility: Number(d.visibility),
      description: String(w.description ?? ""),
      icon: ICON_RE.test(w.icon ?? "") ? w.icon : null,
      sunrise: Number(d.sys?.sunrise),
      sunset: Number(d.sys?.sunset),
      timezone: Number(d.timezone ?? 0),
      units,
    });
  } catch {
    // Generic message: never leak upstream URLs (which contain the key) or stack traces.
    res.status(502).json({ error: "Weather service unavailable." });
  }
});

app.listen(process.env.PORT || 3001, "127.0.0.1", () => console.log("API proxy running"));
